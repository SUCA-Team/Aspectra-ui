/** Mock UC01–UC04, UC06: danh mục, chi tiết, thống kê khía cạnh, đánh giá, gợi ý, phân tích tức thời. */
import { delay, http, HttpResponse } from 'msw'
import type { AnalyzeRequest, AspectStat, ProductSort, Review } from '@/api/types'
import type { AspectOutWire, RecommendationWire, ReviewOutWire } from '@/api/wire'
import {
  ANALYZE_MAX_LENGTH,
  ASPECT_DISPLAY_ORDER,
  ASPECT_LABELS,
  isAspectCode,
  type Polarity,
} from '@/constants/aspects'
import { isServiceTarget, SERVICE_TARGETS } from '@/constants/moderation'
import { fakeAnalyze, toAnalyzeWire } from '../analyzer'
import { BRANDS } from '../data/catalog'
import { db } from '../db'
import {
  api,
  fail,
  findProduct,
  num,
  pageError,
  paginate,
  publishedStats,
  readJson,
  toAspectsWire,
  toDetail,
  toSummary,
} from '../http'
import { visibleReviews } from '../moderation'

const notFound = () => fail(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm.')

/**
 * Đánh giá của sản phẩm, mới nhất trước (Bảng 5.51). Đánh giá người mua vừa viết hiện ngay trên
 * trang sản phẩm (UC10 bước 6) với nhãn "Đã mua hàng" (source = user). Phản hồi dịch vụ tách khỏi
 * đánh giá về sản phẩm (Bảng 5.8).
 */
function reviewsOf(productId: number, target: string): Review[] {
  const product = findProduct(productId)!
  return visibleReviews()
    .filter(
      (r) => r.product_id === productId || (r.product_id === null && product.review_count > 0),
    )
    .filter((r) =>
      target === 'service' ? isServiceTarget(r.feedback_target) : r.feedback_target === target,
    )
    .map(({ product_id: _p, order_item_id: _o, ...review }): Review => review)
    .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
}

/**
 * Đánh giá như backend (`ReviewOut`): ngày đăng, nhãn chỉ gồm các nhãn đạt ngưỡng τ (giống thống kê),
 * kèm `source` (BE-06) và `feedback_target` (Giai đoạn 2).
 */
function toReviewWire(r: Review): ReviewOutWire {
  return {
    id: r.id,
    content: r.content,
    star: r.star,
    posted_at: r.created_at ? r.created_at.slice(0, 10) : null,
    labels: r.aspects
      .filter((a) => !a.below_tau)
      .map((a) => ({ aspect_code: a.aspect, polarity: a.polarity })),
    source: r.source,
    feedback_target: r.feedback_target ?? null,
  }
}

/** Chỉ các hạng đầu được ghi "Được xếp cao", và không lấn xuống nửa dưới bảng (BS-37). */
const TOP_RANKS = 3

/** "khen chung" thay vì "khen đánh giá chung" cho khía cạnh GENERAL. */
const praiseText = (s: AspectStat) => {
  const what = s.aspect === 'GENERAL' ? 'chung' : ASPECT_LABELS[s.aspect].toLowerCase()
  return `${Math.round((s.n_pos / s.n_total) * 100)}% đánh giá khen ${what} trên ${s.n_total} lượt nhắc`
}

/**
 * Câu giải thích UC04 bước 6. Nhóm đầu: hai khía cạnh mạnh nhất. Các hạng sau: câu trung tính nêu
 * đủ khía cạnh (nhiều hơn ba thì nêu cao nhất và thấp nhất). Khía cạnh dưới 8 lượt nhắc luôn được
 * nêu là chưa đủ dữ liệu, không kèm tỉ lệ (luồng 6a).
 */
function explain(stats: AspectStat[], inTopGroup: boolean): string {
  const enough = stats
    .filter((s) => s.enough_data)
    .sort((a, b) => b.smoothed_score - a.smoothed_score)
  const thin = stats.filter((s) => !s.enough_data)
  const sentences: string[] = []
  if (enough.length > 0) {
    const cited = inTopGroup
      ? enough.slice(0, 2)
      : enough.length <= 3
        ? enough
        : [enough[0]!, enough.at(-1)!]
    const lead = inTopGroup ? 'Được xếp cao vì' : 'Xếp hạng như vậy vì'
    sentences.push(`${lead} ${cited.map(praiseText).join(', ')}.`)
  }
  if (thin.length > 0) {
    const list = thin
      .map((s) => `${ASPECT_LABELS[s.aspect].toLowerCase()} (${s.n_total} lượt nhắc)`)
      .join(', ')
    sentences.push(`Chưa đủ dữ liệu ở ${list}.`)
  }
  return sentences.join(' ')
}

export const catalogHandlers = [
  http.get(api('/brands'), () => HttpResponse.json(BRANDS)),

  http.get(api('/products'), async ({ request }) => {
    await delay(250)
    const url = new URL(request.url)
    const invalidPage = pageError(url)
    if (invalidPage) return invalidPage
    const q = url.searchParams.get('q')?.toLowerCase().trim()
    const brandId = num(url.searchParams.get('brand_id'))
    const min = num(url.searchParams.get('price_min'))
    const max = num(url.searchParams.get('price_max'))
    const sort = (url.searchParams.get('sort') ?? 'rating') as ProductSort

    const list = db.products
      // Sản phẩm ngừng kinh doanh bị ẩn khỏi cửa hàng (UC15 luồng 2a, TC-51).
      .filter((p) => p.status === 'active')
      .filter(
        (p) =>
          (!q || p.name.toLowerCase().includes(q)) &&
          (brandId === undefined || p.brand.id === brandId) &&
          (min === undefined || p.price >= min) &&
          (max === undefined || p.price <= max),
      )
      .sort((a, b) => {
        if (sort === 'price_asc') return a.price - b.price
        if (sort === 'price_desc') return b.price - a.price
        if (sort === 'newest') return b.id - a.id
        return b.avg_star - a.avg_star || b.review_count - a.review_count
      })
    return HttpResponse.json(paginate(list.map(toSummary), url))
  }),

  http.get(api('/products/:id'), ({ params }) => {
    const product = findProduct(Number(params.id))
    if (!product) return notFound()
    return HttpResponse.json(toDetail(product))
  }),

  http.get(api('/products/:id/aspects'), ({ params }) => {
    const product = findProduct(Number(params.id))
    if (!product) return notFound()
    return HttpResponse.json(toAspectsWire(product))
  }),

  http.get(api('/products/:id/reviews'), async ({ params, request }) => {
    await delay(200)
    const product = findProduct(Number(params.id))
    if (!product) return notFound()
    const url = new URL(request.url)
    const invalidPage = pageError(url)
    if (invalidPage) return invalidPage
    const aspect = url.searchParams.get('aspect')
    const polarity = url.searchParams.get('polarity') as Polarity | null
    if (aspect && !isAspectCode(aspect)) {
      return fail(422, 'VALIDATION_ERROR', 'Khía cạnh không hợp lệ.', { aspect: 'Không hợp lệ' })
    }
    const target = url.searchParams.get('target') ?? 'product'
    if (!['product', 'service', ...SERVICE_TARGETS].includes(target)) {
      return fail(422, 'VALIDATION_ERROR', 'Đối tượng phản hồi không hợp lệ.', {
        target: 'Không hợp lệ',
      })
    }
    const pool = reviewsOf(product.id, target)
    const filtered =
      aspect || polarity
        ? pool.filter((r) =>
            // Như backend: chỉ lọc theo nhãn đạt ngưỡng τ, cùng tập nhãn với thống kê.
            r.aspects.some(
              (t) =>
                !t.below_tau &&
                (!aspect || t.aspect === aspect) &&
                (!polarity || t.polarity === polarity),
            ),
          )
        : pool
    const page = paginate(filtered, url, 10)
    return HttpResponse.json({ ...page, items: page.items.map(toReviewWire) })
  }),

  http.get(api('/aspects'), () =>
    HttpResponse.json<AspectOutWire[]>(
      ASPECT_DISPLAY_ORDER.map((code, i) => ({
        code,
        name_vi: ASPECT_LABELS[code],
        sort_order: i + 1,
      })),
    ),
  ),

  http.get(api('/recommendations'), async ({ request }) => {
    await delay(300)
    const url = new URL(request.url)
    const aspects = url.searchParams.getAll('aspects').filter(isAspectCode)
    if (aspects.length === 0) {
      return fail(422, 'VALIDATION_ERROR', 'Hãy chọn ít nhất một khía cạnh.', {
        aspects: 'Chọn ít nhất một khía cạnh',
      })
    }
    const min = num(url.searchParams.get('price_min'))
    const max = num(url.searchParams.get('price_max'))
    const limit = Math.min(num(url.searchParams.get('limit')) ?? 10, 20)

    const items = db.products
      .filter((p) => p.status === 'active')
      .filter((p) => (min === undefined || p.price >= min) && (max === undefined || p.price <= max))
      .map((p) => {
        const stats = publishedStats(p).filter((s) => aspects.includes(s.aspect))
        const score = stats.reduce((sum, s) => sum + s.smoothed_score, 0) / stats.length
        return {
          product: toSummary(p),
          stats,
          score,
          mentions: stats.reduce((sum, s) => sum + s.n_total, 0),
          // Chưa đủ dữ liệu khi ít nhất một khía cạnh đã chọn dưới 8 lượt nhắc, như backend (Q6).
          insufficient: stats.some((s) => !s.enough_data),
        }
      })
    type Item = (typeof items)[number]
    const toRecommendation = (item: Item, inTopGroup: boolean): RecommendationWire => ({
      product: item.product,
      score: item.score,
      enough_data: !item.insufficient,
      explanation: explain(item.stats, inTopGroup),
      aspects: item.stats.map((s) => ({
        code: s.aspect,
        smoothed_score: s.smoothed_score,
        positive_rate: s.n_total > 0 ? s.n_pos / s.n_total : null,
        n_total: s.n_total,
        enough_data: s.enough_data,
      })),
    })
    /** Điểm 0–100 như người mua nhìn thấy; bằng điểm thì nhiều lượt nhắc hơn đứng trước (BS-37). */
    const shownScore = (item: Item) => Math.round(item.score * 100)
    // UC04 bước 5: xếp theo điểm, nhưng dành một tỉ lệ vị trí (mock: 20%, tối thiểu 1)
    // cho sản phẩm chưa đủ dữ liệu để máy mới không bị chìm mãi. Tỉ lệ thật do backend quyết.
    const ranked = items
      .filter((i) => !i.insufficient)
      .sort((a, b) => shownScore(b) - shownScore(a) || b.mentions - a.mentions || b.score - a.score)
    const topCount = Math.min(TOP_RANKS, Math.ceil(ranked.length / 2))
    // Sản phẩm chưa đủ dữ liệu: ưu tiên sản phẩm mới về trước.
    const fresh = items
      .filter((i) => i.insufficient)
      .sort((a, b) => Number(b.product.is_new) - Number(a.product.is_new))
    // Như backend (UC04 bước 5, RECOMMEND_EXPLORE_EVERY = 5): cứ vị trí thứ 5, 10… dành cho sản
    // phẩm chưa đủ dữ liệu; hết loại nào thì lấp bằng loại còn lại.
    const out: RecommendationWire[] = []
    let r = 0
    let f = 0
    while (out.length < limit && (r < ranked.length || f < fresh.length)) {
      const explore = f < fresh.length && (r >= ranked.length || (out.length + 1) % 5 === 0)
      if (explore) out.push(toRecommendation(fresh[f++]!, false))
      else out.push(toRecommendation(ranked[r]!, r++ < topCount))
    }
    return HttpResponse.json(out)
  }),

  http.post(api('/analyze'), async ({ request }) => {
    const { text = '' } = await readJson<AnalyzeRequest>(request)
    if (!text.trim() || text.length > ANALYZE_MAX_LENGTH) {
      return fail(
        422,
        'TEXT_INVALID',
        `Văn bản phải có từ 1 đến ${ANALYZE_MAX_LENGTH.toLocaleString('vi-VN')} ký tự.`,
        { text: 'Độ dài không hợp lệ' },
      )
    }
    // Giới hạn 10 lượt / phút (mục 5.3.3); kiểm tra trước khi gọi mô hình.
    const now = Date.now()
    while (db.analyzeHits.length && now - db.analyzeHits[0]! > 60_000) db.analyzeHits.shift()
    if (db.analyzeHits.length >= 10) {
      const retry = Math.ceil((60_000 - (now - db.analyzeHits[0]!)) / 1000)
      return fail(
        429,
        'TOO_MANY_REQUESTS',
        'Bạn đã phân tích quá 10 lần trong một phút.',
        undefined,
        {
          'Retry-After': String(retry),
        },
      )
    }
    db.analyzeHits.push(now)
    await delay(350)
    return HttpResponse.json(toAnalyzeWire(fakeAnalyze(text)))
  }),
]
