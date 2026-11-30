/** Mock UC01–UC04, UC06: danh mục, chi tiết, thống kê khía cạnh, đánh giá, gợi ý, phân tích tức thời. */
import { delay, http, HttpResponse } from 'msw'
import type { AnalyzeRequest, AspectStat, ProductSort, Recommendation, Review } from '@/api/types'
import {
  ANALYZE_MAX_LENGTH,
  ASPECT_CODES,
  ASPECT_LABELS,
  isAspectCode,
  type Polarity,
} from '@/constants/aspects'
import { isServiceTarget, SERVICE_TARGETS } from '@/constants/moderation'
import { fakeAnalyze } from '../analyzer'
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
    return HttpResponse.json(publishedStats(product))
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
            r.aspects.some(
              (t) => (!aspect || t.aspect === aspect) && (!polarity || t.polarity === polarity),
            ),
          )
        : pool
    return HttpResponse.json(paginate(filtered, url, 10))
  }),

  http.get(api('/aspects'), () =>
    HttpResponse.json(
      ASPECT_CODES.map((code, i) => ({ code, name: ASPECT_LABELS[code], display_order: i + 1 })),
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
          insufficient: stats.every((s) => !s.enough_data),
        }
      })
    type Item = (typeof items)[number]
    const toRecommendation = (item: Item, inTopGroup: boolean): Recommendation => ({
      product: item.product,
      score: item.score,
      insufficient_data: item.insufficient,
      explanation: explain(item.stats, inTopGroup),
      aspect_scores: item.stats.map((s) => ({
        aspect: s.aspect,
        smoothed_score: s.smoothed_score,
        n_pos: s.n_pos,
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
    // Vị trí dành cho sản phẩm mới (Bảng 5.52): ưu tiên sản phẩm mới về trước.
    const fresh = items
      .filter((i) => i.insufficient)
      .sort((a, b) => Number(b.product.is_new) - Number(a.product.is_new))
    const reserved = Math.min(fresh.length, Math.max(1, Math.floor(limit * 0.2)))
    return HttpResponse.json({
      items: [
        ...ranked.slice(0, limit - reserved).map((i, idx) => toRecommendation(i, idx < topCount)),
        ...fresh.slice(0, reserved).map((i) => toRecommendation(i, false)),
      ],
    })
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
      return fail(429, 'RATE_LIMITED', 'Bạn đã phân tích quá 10 lần trong một phút.', undefined, {
        'Retry-After': String(retry),
      })
    }
    db.analyzeHits.push(now)
    await delay(350)
    return HttpResponse.json(fakeAnalyze(text))
  }),
]
