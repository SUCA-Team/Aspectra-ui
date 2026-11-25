/** Mock UC01–UC04, UC06: danh mục, chi tiết, thống kê khía cạnh, đánh giá, gợi ý, phân tích tức thời. */
import { delay, http, HttpResponse } from 'msw'
import type { AnalyzeRequest, ProductSort, Recommendation, Review } from '@/api/types'
import {
  ANALYZE_MAX_LENGTH,
  ASPECT_CODES,
  ASPECT_LABELS,
  isAspectCode,
  type Polarity,
} from '@/constants/aspects'
import { fakeAnalyze } from '../analyzer'
import { BRANDS, REVIEWS } from '../data/catalog'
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

const notFound = () => fail(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm.')

/**
 * Đánh giá của sản phẩm, mới nhất trước (Bảng 5.51). Đánh giá người mua vừa viết hiện ngay trên
 * trang sản phẩm (UC10 bước 6) với nhãn "Đã mua hàng" (source = user).
 */
function reviewsOf(productId: number): Review[] {
  const product = findProduct(productId)!
  const userReviews: Review[] = db.userReviews
    .filter((r) => r.product_id === productId)
    .map((r) => ({
      id: r.id,
      star: r.star,
      content: r.content,
      source: 'user',
      created_at: r.created_at,
      aspects: r.aspects,
    }))
  return [...userReviews, ...(product.review_count > 0 ? REVIEWS : [])].sort((a, b) =>
    (b.created_at ?? '').localeCompare(a.created_at ?? ''),
  )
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
    const pool = reviewsOf(product.id)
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

    const items: Recommendation[] = db.products
      .filter((p) => p.status === 'active')
      .filter((p) => (min === undefined || p.price >= min) && (max === undefined || p.price <= max))
      .map((p) => {
        const stats = publishedStats(p).filter((s) => aspects.includes(s.aspect))
        const score = stats.reduce((sum, s) => sum + s.smoothed_score, 0) / stats.length
        const best = [...stats].sort((a, b) => b.smoothed_score - a.smoothed_score)[0]!
        return {
          product: toSummary(p),
          score,
          insufficient_data: stats.every((s) => !s.enough_data),
          explanation: best.enough_data
            ? `Được xếp cao vì ${Math.round((best.n_pos / best.n_total) * 100)}% đánh giá khen ${ASPECT_LABELS[best.aspect].toLowerCase()} trên ${best.n_total} lượt nhắc.`
            : `Chưa đủ dữ liệu ở ${ASPECT_LABELS[best.aspect].toLowerCase()} (${best.n_total} lượt nhắc).`,
          aspect_scores: stats.map((s) => ({
            aspect: s.aspect,
            smoothed_score: s.smoothed_score,
            n_pos: s.n_pos,
            n_total: s.n_total,
            enough_data: s.enough_data,
          })),
        }
      })
    // UC04 bước 5: xếp theo điểm, nhưng dành một tỉ lệ vị trí (mock: 20%, tối thiểu 1)
    // cho sản phẩm chưa đủ dữ liệu để máy mới không bị chìm mãi. Tỉ lệ thật do backend quyết.
    const ranked = items.filter((i) => !i.insufficient_data).sort((a, b) => b.score - a.score)
    // Vị trí dành cho sản phẩm mới (Bảng 5.52): ưu tiên sản phẩm mới về trước.
    const fresh = items
      .filter((i) => i.insufficient_data)
      .sort((a, b) => Number(b.product.is_new) - Number(a.product.is_new))
    const reserved = Math.min(fresh.length, Math.max(1, Math.floor(limit * 0.2)))
    return HttpResponse.json({
      items: [...ranked.slice(0, limit - reserved), ...fresh.slice(0, reserved)],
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
