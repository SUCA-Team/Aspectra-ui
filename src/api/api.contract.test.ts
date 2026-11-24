/**
 * Kiểm thử hợp đồng API Giai đoạn 1 qua tầng client (axios) + mock (MSW).
 * Mã TC-xx khớp báo cáo Bảng 5.43–5.45. Mục đích: bảo đảm client gửi đúng tham số,
 * đọc đúng cấu trúc phản hồi và chuẩn hóa đúng mã lỗi. Các TC phụ thuộc mô hình thật
 * (độ chính xác, batch) không nằm ở đây.
 */
import { describe, expect, it } from 'vitest'
import { analyzeApi, ApiError, authApi, catalogApi, recommendationApi } from '@/api'
import { smoothed } from '@/mocks/data/catalog'
import { MOCK_PASSWORD } from '@/mocks/data/users'
import { useAuthStore } from '@/stores/auth-store'

async function expectApiError(promise: Promise<unknown>, status: number, code?: string) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(ApiError)
  expect((error as ApiError).status).toBe(status)
  if (code) expect((error as ApiError).code).toBe(code)
  return error as ApiError
}

const A51_ID = 12
const NEW_PRODUCT_ID = 23

describe('Mua sắm — duyệt sản phẩm và xem đánh giá (Bảng 5.43)', () => {
  it('TC-01: tìm theo tên chỉ trả sản phẩm chứa "A51"', async () => {
    const res = await catalogApi.listProducts({ q: 'A51' })
    expect(res.total).toBeGreaterThan(0)
    expect(res.items.every((p) => p.name.includes('A51'))).toBe(true)
  })

  it('TC-02: lọc Samsung, giá ≤ 8 triệu, sắp xếp giá tăng dần', async () => {
    const res = await catalogApi.listProducts({
      brand_id: 1,
      price_max: 8_000_000,
      sort: 'price_asc',
    })
    expect(res.items.length).toBeGreaterThan(1)
    expect(res.items.every((p) => p.brand.name === 'Samsung' && p.price <= 8_000_000)).toBe(true)
    const prices = res.items.map((p) => p.price)
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
  })

  it('TC-03: không sản phẩm nào thỏa → 200 với danh sách rỗng', async () => {
    const res = await catalogApi.listProducts({ price_max: 1_000 })
    expect(res.items).toEqual([])
    expect(res.total).toBe(0)
  })

  it('TC-04: size > 50 → 422', async () => {
    await expectApiError(catalogApi.listProducts({ size: 51 }), 422)
  })

  it('TC-05: trang chi tiết có đủ mười khía cạnh', async () => {
    const stats = await catalogApi.getProductAspects(A51_ID)
    expect(stats).toHaveLength(10)
    for (const s of stats) expect(s.n_total).toBe(s.n_pos + s.n_neg + s.n_neu)
  })

  it('TC-06: khía cạnh dưới 8 lượt nhắc → enough_data = false', async () => {
    const stats = await catalogApi.getProductAspects(A51_ID)
    const storage = stats.find((s) => s.aspect === 'STORAGE')!
    expect(storage.n_total).toBeLessThan(8)
    expect(storage.enough_data).toBe(false)
  })

  it('TC-07: sản phẩm chưa có đánh giá → không lỗi, mọi khía cạnh 0 lượt', async () => {
    const stats = await catalogApi.getProductAspects(NEW_PRODUCT_ID)
    expect(stats.every((s) => s.n_total === 0 && !s.enough_data)).toBe(true)
    const reviews = await catalogApi.listProductReviews(NEW_PRODUCT_ID, {})
    expect(reviews.items).toEqual([])
  })

  it('TC-08: mã sản phẩm không tồn tại → 404', async () => {
    await expectApiError(catalogApi.getProduct(999_999), 404)
  })

  it('TC-09: lọc Pin + chê chỉ trả đánh giá có nhãn Pin tiêu cực, kèm toàn bộ nhãn', async () => {
    const res = await catalogApi.listProductReviews(A51_ID, {
      aspect: 'BATTERY',
      polarity: 'negative',
    })
    for (const r of res.items) {
      expect(r.aspects.some((a) => a.aspect === 'BATTERY' && a.polarity === 'negative')).toBe(true)
    }
  })

  it('TC-10: không có đánh giá khen Lưu trữ... thì trả rỗng, không lỗi', async () => {
    const res = await catalogApi.listProductReviews(A51_ID, {
      aspect: 'STORAGE',
      polarity: 'negative',
    })
    expect(res.items).toEqual([])
  })
})

describe('Gợi ý theo khía cạnh (Bảng 5.44)', () => {
  it('TC-11: công thức làm mịn của mock khớp số liệu báo cáo (Pin, C = 8)', () => {
    const cases: [number, number, number][] = [
      [0, 0, 56.2],
      [1, 1, 61.1],
      [19, 20, 83.9],
      [95, 100, 92.1],
      [282, 500, 56.4],
    ]
    for (const [pos, total, expected] of cases) {
      expect(Math.abs(smoothed('BATTERY', pos, total) * 100 - expected)).toBeLessThanOrEqual(0.1)
    }
  })

  it('gửi nhiều khía cạnh dạng lặp khóa (aspects=A&aspects=B) để FastAPI đọc được', async () => {
    const res = await recommendationApi.list({ aspects: ['BATTERY', 'CAMERA'], limit: 5 })
    expect(res.items.length).toBeGreaterThan(0)
    expect(res.items[0]!.aspect_scores?.map((a) => a.aspect).sort()).toEqual(['BATTERY', 'CAMERA'])
  })

  it('UC04 bước 5: xếp theo điểm giảm dần, vẫn dành chỗ cho sản phẩm chưa đủ dữ liệu', async () => {
    const { items } = await recommendationApi.list({ aspects: ['BATTERY'], limit: 20 })
    const ranked = items.filter((i) => !i.insufficient_data).map((i) => i.score)
    expect(ranked).toEqual([...ranked].sort((a, b) => b - a))
    expect(items.at(-1)!.insufficient_data).toBe(true)
  })

  it('TC-15: không chọn khía cạnh nào → 422', async () => {
    await expectApiError(recommendationApi.list({ aspects: [] }), 422)
  })

  it('TC-16: khoảng giá không có sản phẩm → danh sách rỗng', async () => {
    const res = await recommendationApi.list({ aspects: ['BATTERY'], price_max: 1_000 })
    expect(res.items).toEqual([])
  })
})

describe('Phân tích tức thời và tài khoản (Bảng 5.45)', () => {
  it('TC-17: "pin trâu, camera chụp mờ" → Pin khen, Camera chê, độ tin cậy 0..1', async () => {
    const res = await analyzeApi.analyze({ text: 'pin trâu, camera chụp mờ' })
    const byAspect = Object.fromEntries(res.aspects.map((a) => [a.aspect, a]))
    expect(byAspect.BATTERY?.polarity).toBe('positive')
    expect(byAspect.CAMERA?.polarity).toBe('negative')
    for (const a of res.aspects) expect(a.confidence).toBeGreaterThanOrEqual(0)
    for (const a of res.aspects) expect(a.confidence).toBeLessThanOrEqual(1)
  })

  it('TC-18: văn bản rỗng hoặc 1.001 ký tự → 422 TEXT_INVALID', async () => {
    await expectApiError(analyzeApi.analyze({ text: '' }), 422, 'TEXT_INVALID')
    await expectApiError(analyzeApi.analyze({ text: 'a'.repeat(1001) }), 422, 'TEXT_INVALID')
  })

  it('TC-20: "xin chào shop" → danh sách khía cạnh rỗng', async () => {
    const res = await analyzeApi.analyze({ text: 'xin chào shop' })
    expect(res.aspects).toEqual([])
  })

  it('TC-19: vượt 10 lượt / phút → 429 kèm Retry-After', async () => {
    let limited: ApiError | null = null
    for (let i = 0; i < 11 && !limited; i++) {
      limited = await analyzeApi.analyze({ text: 'pin trâu' }).then(
        () => null,
        (e: ApiError) => e,
      )
    }
    expect(limited?.status).toBe(429)
    expect(limited?.retryAfter).toBeGreaterThan(0)
  })

  it('TC-24: đăng ký email mới → 201, vai trò buyer', async () => {
    const res = await authApi.register({
      email: 'moi@aspectra.test',
      password: '12345678',
      full_name: 'Người Mới',
    })
    expect(res.role).toBe('buyer')
  })

  it('TC-25: đăng ký lại cùng email → 409', async () => {
    await expectApiError(
      authApi.register({ email: 'buyer@aspectra.test', password: '12345678', full_name: 'Trùng' }),
      409,
    )
  })

  it('TC-26: sai mật khẩu và sai email → cùng 401, cùng thông điệp', async () => {
    const wrongPass = await expectApiError(
      authApi.login({ email: 'buyer@aspectra.test', password: 'sai-mat-khau' }),
      401,
    )
    const wrongEmail = await expectApiError(
      authApi.login({ email: 'khong-co@aspectra.test', password: MOCK_PASSWORD }),
      401,
    )
    expect(wrongPass.message).toBe(wrongEmail.message)
  })

  it('TC-27: đăng xuất rồi dùng lại token cũ → 401 và phiên phía client bị xóa', async () => {
    const login = await authApi.login({ email: 'cskh@aspectra.test', password: MOCK_PASSWORD })
    useAuthStore.getState().setSession({
      accessToken: login.access_token,
      expiresIn: login.expires_in,
      role: login.role,
    })
    expect((await authApi.me()).role).toBe('cs_agent')

    await authApi.logout()
    await expectApiError(authApi.me(), 401)
    expect(useAuthStore.getState().accessToken).toBeNull()
  })

  it('TC-28: không gửi token → 401', async () => {
    await expectApiError(authApi.me(), 401)
  })
})
