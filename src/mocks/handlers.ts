/**
 * Mock API Giai đoạn 1 theo đúng đặc tả báo cáo Bảng 5.42 (đường dẫn, tham số, mã lỗi),
 * để frontend dev song song khi backend chưa xong. Logic ở đây chỉ mô phỏng hình dạng dữ liệu,
 * KHÔNG phải công thức / mô hình thật — đừng dùng để kiểm chứng số liệu.
 */
import { delay, http, HttpResponse } from 'msw'
import type {
  AnalyzeAspect,
  AnalyzeRequest,
  ApiErrorBody,
  LoginRequest,
  ProductSort,
  Recommendation,
  RegisterRequest,
} from '@/api/types'
import { env } from '@/config/env'
import {
  ANALYZE_MAX_LENGTH,
  ASPECT_CODES,
  ASPECT_LABELS,
  isAspectCode,
  type AspectCode,
  type Polarity,
} from '@/constants/aspects'
import { aspectStatsFor, BRANDS, PRODUCTS, REVIEWS } from './data/catalog'
import { MOCK_USERS } from './data/users'

const api = (path: string) => `${env.apiBaseUrl}${path}`

const error = (status: number, body: ApiErrorBody, headers?: HeadersInit) =>
  HttpResponse.json(body, { status, headers })

const num = (v: string | null) => (v === null || v === '' ? undefined : Number(v))

function paginate<T>(items: T[], url: URL, defaultSize = 20) {
  const page = Math.max(1, num(url.searchParams.get('page')) ?? 1)
  const size = num(url.searchParams.get('size')) ?? defaultSize
  return { items: items.slice((page - 1) * size, page * size), page, size, total: items.length }
}

function currentUser(request: Request) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '')
  const id = token?.startsWith('mock-token-') ? Number(token.slice('mock-token-'.length)) : NaN
  return MOCK_USERS.find((u) => u.id === id && !revokedTokens.has(token!))
}

const revokedTokens = new Set<string>()
const analyzeHits: number[] = []

export const handlers = [
  // ───────── UC01 ─────────
  http.get(api('/brands'), () => HttpResponse.json(BRANDS)),

  http.get(api('/products'), async ({ request }) => {
    await delay(250)
    const url = new URL(request.url)
    const size = num(url.searchParams.get('size')) ?? 20
    if (size > 50) {
      return error(422, {
        code: 'VALIDATION_ERROR',
        message: 'size tối đa 50',
        details: { size: 'Tối đa 50' },
      })
    }
    const q = url.searchParams.get('q')?.toLowerCase().trim()
    const brandId = num(url.searchParams.get('brand_id'))
    const min = num(url.searchParams.get('price_min'))
    const max = num(url.searchParams.get('price_max'))
    const sort = (url.searchParams.get('sort') ?? 'rating') as ProductSort

    const list = PRODUCTS.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q)) &&
        (brandId === undefined || p.brand.id === brandId) &&
        (min === undefined || p.price >= min) &&
        (max === undefined || p.price <= max),
    ).sort((a, b) => {
      if (sort === 'price_asc') return a.price - b.price
      if (sort === 'price_desc') return b.price - a.price
      if (sort === 'newest') return b.id - a.id
      return b.avg_star - a.avg_star || b.review_count - a.review_count
    })

    // Danh sách rút gọn: bỏ specs (chỉ có ở chi tiết).
    const summaries = list.map(({ specs: _specs, status: _status, ...rest }) => rest)
    return HttpResponse.json(paginate(summaries, url))
  }),

  // ───────── UC02 ─────────
  http.get(api('/products/:id'), ({ params }) => {
    const product = PRODUCTS.find((p) => p.id === Number(params.id))
    if (!product)
      return error(404, { code: 'PRODUCT_NOT_FOUND', message: 'Không tìm thấy sản phẩm.' })
    return HttpResponse.json(product)
  }),

  http.get(api('/products/:id/aspects'), ({ params }) => {
    const product = PRODUCTS.find((p) => p.id === Number(params.id))
    if (!product)
      return error(404, { code: 'PRODUCT_NOT_FOUND', message: 'Không tìm thấy sản phẩm.' })
    return HttpResponse.json(aspectStatsFor(product))
  }),

  // ───────── UC03 ─────────
  http.get(api('/products/:id/reviews'), async ({ params, request }) => {
    await delay(200)
    const product = PRODUCTS.find((p) => p.id === Number(params.id))
    if (!product)
      return error(404, { code: 'PRODUCT_NOT_FOUND', message: 'Không tìm thấy sản phẩm.' })
    const url = new URL(request.url)
    const aspect = url.searchParams.get('aspect')
    const polarity = url.searchParams.get('polarity') as Polarity | null
    if (aspect && !isAspectCode(aspect)) {
      return error(422, {
        code: 'VALIDATION_ERROR',
        message: 'Khía cạnh không hợp lệ.',
        details: { aspect: 'Không hợp lệ' },
      })
    }
    const pool = product.review_count === 0 ? [] : REVIEWS
    const filtered = pool.filter((r) =>
      r.aspects.some(
        (t) => (!aspect || t.aspect === aspect) && (!polarity || t.polarity === polarity),
      ),
    )
    return HttpResponse.json(paginate(aspect || polarity ? filtered : pool, url, 10))
  }),

  // ───────── UC04 ─────────
  http.get(api('/aspects'), () =>
    HttpResponse.json(ASPECT_CODES.map((code) => ({ code, name: ASPECT_LABELS[code] }))),
  ),

  http.get(api('/recommendations'), async ({ request }) => {
    await delay(300)
    const url = new URL(request.url)
    const aspects = url.searchParams.getAll('aspects').filter(isAspectCode)
    if (aspects.length === 0) {
      return error(422, {
        code: 'ASPECTS_REQUIRED',
        message: 'Hãy chọn ít nhất một khía cạnh.',
        details: { aspects: 'Chọn ít nhất một khía cạnh' },
      })
    }
    const min = num(url.searchParams.get('price_min'))
    const max = num(url.searchParams.get('price_max'))
    const limit = Math.min(num(url.searchParams.get('limit')) ?? 10, 20)

    const items: Recommendation[] = PRODUCTS.filter(
      (p) => (min === undefined || p.price >= min) && (max === undefined || p.price <= max),
    ).map((p) => {
      const stats = aspectStatsFor(p).filter((s) => aspects.includes(s.aspect))
      const score = stats.reduce((sum, s) => sum + s.smoothed_score, 0) / stats.length
      const best = [...stats].sort((a, b) => b.smoothed_score - a.smoothed_score)[0]!
      const insufficient = stats.every((s) => !s.enough_data)
      const { specs: _specs, status: _status, ...summary } = p
      return {
        product: summary,
        score,
        insufficient_data: insufficient,
        explanation: best.enough_data
          ? `Được xếp cao vì ${Math.round((best.n_pos / best.n_total) * 100)}% đánh giá khen ${ASPECT_LABELS[best.aspect].toLowerCase()} trên ${best.n_total} lượt nhắc.`
          : `Chưa đủ dữ liệu ở ${ASPECT_LABELS[best.aspect].toLowerCase()} (${best.n_total} lượt nhắc).`,
        aspect_scores: stats.map((s) => ({
          aspect: s.aspect,
          smoothed_score: s.smoothed_score,
          n_total: s.n_total,
          enough_data: s.enough_data,
        })),
      }
    })
    // UC04 bước 5: xếp theo điểm, nhưng dành một tỉ lệ vị trí (mock: 20%, tối thiểu 1)
    // cho sản phẩm chưa đủ dữ liệu để máy mới không bị chìm mãi. Tỉ lệ thật do backend quyết.
    const ranked = items.filter((i) => !i.insufficient_data).sort((a, b) => b.score - a.score)
    const fresh = items.filter((i) => i.insufficient_data)
    const reserved = Math.min(fresh.length, Math.max(1, Math.floor(limit * 0.2)))
    return HttpResponse.json({
      items: [...ranked.slice(0, limit - reserved), ...fresh.slice(0, reserved)],
    })
  }),

  // ───────── UC06 ─────────
  http.post(api('/analyze'), async ({ request }) => {
    const { text = '' } = (await request.json()) as Partial<AnalyzeRequest>
    if (!text.trim() || text.length > ANALYZE_MAX_LENGTH) {
      return error(422, {
        code: 'TEXT_INVALID',
        message: `Văn bản phải có từ 1 đến ${ANALYZE_MAX_LENGTH.toLocaleString('vi-VN')} ký tự.`,
        details: { text: 'Độ dài không hợp lệ' },
      })
    }
    // Giới hạn 10 lượt / phút (mục 5.3.3).
    const now = Date.now()
    while (analyzeHits.length && now - analyzeHits[0]! > 60_000) analyzeHits.shift()
    if (analyzeHits.length >= 10) {
      const retry = Math.ceil((60_000 - (now - analyzeHits[0]!)) / 1000)
      return error(
        429,
        { code: 'RATE_LIMITED', message: 'Bạn đã phân tích quá 10 lần trong một phút.' },
        { 'Retry-After': String(retry) },
      )
    }
    analyzeHits.push(now)
    await delay(350)
    return HttpResponse.json({
      aspects: fakeAnalyze(text),
      truncated: text.length > 600,
      other_review: false,
    })
  }),

  // ───────── UC07, UC08 ─────────
  http.post(api('/auth/register'), async ({ request }) => {
    const body = (await request.json()) as Partial<RegisterRequest>
    const details: Record<string, string> = {}
    if (!body.email?.includes('@')) details.email = 'Email không hợp lệ'
    if (!body.password || body.password.length < 8) details.password = 'Mật khẩu tối thiểu 8 ký tự'
    if (!body.full_name?.trim()) details.full_name = 'Vui lòng nhập họ tên'
    if (Object.keys(details).length) {
      return error(422, { code: 'VALIDATION_ERROR', message: 'Thông tin chưa hợp lệ.', details })
    }
    if (MOCK_USERS.some((u) => u.email === body.email)) {
      return error(409, {
        code: 'EMAIL_TAKEN',
        message: 'Email đã được sử dụng.',
        details: { email: 'Email đã được sử dụng' },
      })
    }
    const user = {
      id: MOCK_USERS.length + 1,
      email: body.email!,
      full_name: body.full_name!,
      role: 'buyer' as const,
      password: body.password!,
    }
    MOCK_USERS.push(user)
    return HttpResponse.json({ id: user.id, email: user.email, role: user.role }, { status: 201 })
  }),

  http.post(api('/auth/login'), async ({ request }) => {
    await delay(300)
    const body = (await request.json()) as Partial<LoginRequest>
    const user = MOCK_USERS.find((u) => u.email === body.email && u.password === body.password)
    // Không nêu trường nào sai (UC08 luồng 5a).
    if (!user)
      return error(401, { code: 'INVALID_CREDENTIALS', message: 'Email hoặc mật khẩu không đúng.' })
    return HttpResponse.json({
      access_token: `mock-token-${user.id}`,
      expires_in: 8 * 3600,
      role: user.role,
    })
  }),

  http.post(api('/auth/logout'), ({ request }) => {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token || !currentUser(request))
      return error(401, { code: 'UNAUTHORIZED', message: 'Chưa đăng nhập.' })
    revokedTokens.add(token)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(api('/auth/me'), ({ request }) => {
    const user = currentUser(request)
    if (!user) return error(401, { code: 'UNAUTHORIZED', message: 'Chưa đăng nhập.' })
    const { password: _password, ...publicUser } = user
    return HttpResponse.json(publicUser)
  }),
]

// ───────── Bộ "phân tích" giả bằng từ khóa — chỉ để có dữ liệu hiển thị ─────────

const KEYWORDS: [AspectCode, RegExp][] = [
  ['BATTERY', /pin|sạc/i],
  ['CAMERA', /camera|chụp|ảnh|quay/i],
  ['SCREEN', /màn hình|amoled/i],
  ['PERFORMANCE', /lag|giật|mượt|game|cấu hình|đơ|khựng/i],
  ['PRICE', /(?<!đánh )giá|tiền/i],
  ['DESIGN', /thiết kế|mỏng|nhẹ|mặt lưng/i],
  ['FEATURES', /vân tay|loa|face ?id|nfc/i],
  // Không bắt chữ "shop" đơn lẻ: TC-20 yêu cầu "xin chào shop" → không có khía cạnh nào.
  ['SER&ACC', /giao hàng|đóng gói|nhân viên|tư vấn|bảo hành|ốp lưng|tai nghe/i],
  ['STORAGE', /bộ nhớ|\d+ ?gb/i],
  ['GENERAL', /hài lòng|tuyệt vời|thất vọng|đáng mua/i],
]
const NEG = /mờ|tệ|chậm|lag|giật|nóng|tụt|kém|yếu|đơ|móp|thiếu|thất vọng|nhiễu|khựng/i
const NEU = /tạm|chấp nhận|bình thường|cũng được/i

function fakeAnalyze(text: string): AnalyzeAspect[] {
  const sentences = text.split(/[.!?\n,;]+/)
  const out = new Map<AspectCode, AnalyzeAspect>()
  for (const sentence of sentences) {
    for (const [aspect, re] of KEYWORDS) {
      if (!re.test(sentence) || out.has(aspect)) continue
      const polarity: Polarity = NEG.test(sentence)
        ? 'negative'
        : NEU.test(sentence)
          ? 'neutral'
          : 'positive'
      const confidence = polarity === 'neutral' ? 0.61 : 0.88 + (sentence.length % 10) / 100
      out.set(aspect, { aspect, polarity, confidence, below_tau: confidence < 0.7 })
    }
  }
  return [...out.values()]
}
