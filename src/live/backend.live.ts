/**
 * Lớp API của giao diện (axios + adapter) chạy với backend thật, đủ năm vai trò và các luồng Giai
 * đoạn 1. Không dùng MSW: kiểm được dữ liệu thật đi qua adapter mà không lỗi và có đủ trường giao
 * diện cần. Chạy bằng `npm run test:live` (xem vitest.live.config.ts).
 */
import { beforeAll, describe, expect, it } from 'vitest'
import {
  adminApi,
  analyzeApi,
  authApi,
  cartApi,
  catalogApi,
  ordersApi,
  recommendationApi,
  reviewsApi,
  salesApi,
} from '@/api'
import type { UserRole } from '@/constants/roles'
import { useAuthStore } from '@/stores/auth-store'

const PASSWORD: string = import.meta.env.VITE_LIVE_PASSWORD ?? ''
const EMAIL: Record<UserRole, string> = {
  buyer: 'nguoimua@aspectra.vn',
  sales_staff: 'banhang@aspectra.vn',
  category_manager: 'nganhhang@aspectra.vn',
  cs_agent: 'cskh@aspectra.vn',
  admin: 'admin@aspectra.vn',
}
const ADDRESS = {
  recipient_name: 'Khách kiểm thử',
  phone: '0901234567',
  address: '268 Lý Thường Kiệt, Quận 10, TP.HCM',
}

async function as(role: UserRole) {
  useAuthStore.getState().clear()
  const r = await authApi.login({ email: EMAIL[role], password: PASSWORD })
  useAuthStore.getState().setSession({ accessToken: r.access_token, expiresIn: r.expires_in, role })
}

const key = () => crypto.randomUUID()
let productId = 0

beforeAll(async () => {
  expect(PASSWORD, 'đặt LIVE_PASSWORD').not.toBe('')
  const list = await catalogApi.listProducts({ size: 50 })
  // Máy còn hàng, có thống kê khía cạnh: dùng cho các luồng mua bán bên dưới.
  productId = list.items.find((p) => (p.stock ?? 0) > 20)!.id
})

describe('Mua sắm, gợi ý, phân tích (khách)', () => {
  it('danh mục, chi tiết, khía cạnh, đánh giá, gợi ý, phân tích tức thời', async () => {
    const list = await catalogApi.listProducts({ size: 20, sort: 'price_asc' })
    expect(list.total).toBeGreaterThan(0)
    expect(list.items[0]!.brand.name).toBeTruthy()
    const p = await catalogApi.getProduct(productId)
    expect(p.status).toBe('active')
    expect((await catalogApi.getProductAspects(productId)).length).toBe(10)
    const reviews = await catalogApi.listProductReviews(productId, { page: 1 })
    expect(reviews.items.length).toBeGreaterThan(0)
    const rec = await recommendationApi.list({ aspects: ['BATTERY', 'CAMERA'] })
    expect(rec.items.length).toBeGreaterThan(0)
    expect(rec.items[0]!.explanation).toBeTruthy()
    const a = await analyzeApi.analyze({ text: 'pin trâu, camera chụp mờ' })
    expect(a.aspects.length).toBeGreaterThan(0)
  })
})

describe('Mua bán và đánh giá sau mua', () => {
  let codOrder = 0
  let paidOrder = 0

  it('người mua: giỏ hàng, đặt COD, Mua ngay, thanh toán trực tuyến', async () => {
    await as('buyer')
    await cartApi.add({ product_id: productId, quantity: 1 })
    const cod = await ordersApi.create({ ...ADDRESS, payment_method: 'cod' }, key())
    codOrder = cod.id
    expect((await cartApi.get()).lines).toEqual([])
    // Mua ngay (BE-01): chỉ dòng được chọn, không đụng giỏ.
    const online = await ordersApi.create(
      {
        ...ADDRESS,
        payment_method: 'mock_online',
        items: [{ product_id: productId, quantity: 1 }],
      },
      key(),
    )
    // Backend trả đường dẫn trang thanh toán /thanh-toan/{payment_id}.
    const paymentId = Number(online.redirect_url!.split('/').at(-1))
    const page = await ordersApi.getMockPayment(paymentId)
    expect(page.qr_content).toContain('ASPECTRA')
    await ordersApi.submitMockPayment(paymentId, true)
    paidOrder = online.id
    const mine = await ordersApi.listMine({ page: 1 })
    expect(mine.items.some((o) => o.id === codOrder)).toBe(true)
    const detail = await ordersApi.getMine(paidOrder)
    expect(detail.status).toBe('pending_confirmation')
  })

  it('bán hàng: sắp xếp danh sách, giao đơn COD, hủy đơn đã trả rồi hoàn tiền', async () => {
    await as('sales_staff')
    const list = await salesApi.list({ page: 1, sort_by: 'created_at', order: 'desc' })
    expect(list.items[0]!.customer_name).toBeTruthy()
    for (const to of ['confirmed', 'shipping', 'delivered'] as const) {
      await salesApi.updateStatus(codOrder, { to_status: to })
    }
    const delivered = await salesApi.get(codOrder)
    expect(delivered.payment_status).toBe('succeeded')
    expect(delivered.history.at(-1)!.actor).toBeTruthy()
    const cancelled = await salesApi.updateStatus(paidOrder, {
      to_status: 'cancelled',
      note: 'Hết hàng màu khách chọn',
    })
    expect(cancelled.payment_status).toBe('refund_pending')
    const refunded = await salesApi.updatePayment(paidOrder, { status: 'refunded', note: 'CK' })
    expect(refunded.refund?.actor).toBeTruthy()
  })

  it('người mua: viết đánh giá cho dòng đã giao, xác nhận khía cạnh một lần', async () => {
    await as('buyer')
    const order = await ordersApi.getMine(codOrder)
    const line = order.items[0]!
    expect(line.can_review).toBe(true)
    const written = await reviewsApi.write(line.id, { star: 4, content: 'Pin trâu, camera hơi mờ' })
    expect(written.review.source).toBe('user')
    const feedback = await reviewsApi.submitAspectFeedback(written.review.id, {
      items: [{ aspect_code: 'BATTERY', polarity: 'positive' }],
    })
    expect(feedback.items[0]!.aspect_code).toBe('BATTERY')
  })
})

describe('Ngành hàng, CSKH', () => {
  it('bảng điều khiển: số liệu lượt công bố; lọc 30 ngày có mốc as_of', async () => {
    await as('category_manager')
    const all = await adminApi.dashboard({ period: 'all' })
    expect(all.run_id).not.toBeNull()
    expect(all.rows.length).toBeGreaterThan(0)
    expect(all.rows[0]!.cells.length).toBe(10)
    const month = await adminApi.dashboard({ period: '30d' })
    expect(month.as_of).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('sản phẩm: lưu lại hồ sơ không đổi thông số; nhập hàng có lịch sử', async () => {
    await as('category_manager')
    const page = await adminApi.listProducts({ page: 1, sort_by: 'stock', order: 'desc' })
    expect(page.items[0]!.sku).toBeTruthy()
    const before = await adminApi.getProduct(productId)
    const saved = await adminApi.updateProduct(productId, {
      name: before.name,
      brand_id: before.brand.id,
      sku: before.sku,
      price: before.price,
      description: before.description ?? undefined,
      specs: before.specs,
      images: before.images,
    })
    expect(saved.specs).toEqual(before.specs)
    const moved = await adminApi.createStockMovement(productId, {
      reason: 'restock',
      quantity: 3,
      note: 'Kiểm thử',
    })
    expect(moved.stock).toBe(saved.stock! + 3)
    const history = await adminApi.listStockMovements(productId)
    expect(history[0]!.reason).toBe('restock')
  })

  it('tra cứu đánh giá: CSKH thấy nhãn kèm độ tin cậy; đơn liên quan không có thông tin nhận hàng', async () => {
    await as('cs_agent')
    const res = await reviewsApi.search({ page: 1, size: 20, source: 'user' })
    expect(res.total).toBeGreaterThan(0)
    const visfd = await reviewsApi.search({ page: 1, aspect: 'BATTERY', polarity: 'negative' })
    expect(visfd.items[0]!.aspects.some((a) => a.confidence !== undefined)).toBe(true)
    const mine = res.items.find((r) => r.has_order)!
    const order = await reviewsApi.getOrderSummary(mine.id)
    expect(order.order_code).toMatch(/^DH/)
    expect(JSON.stringify(order)).not.toContain(ADDRESS.phone)
  })
})

describe('Quản trị hệ thống', () => {
  it('tài khoản (sắp xếp), nhật ký, mô hình, lượt chạy, lịch chạy', async () => {
    await as('admin')
    const users = await adminApi.listUsers({ page: 1, sort_by: 'last_login_at', order: 'desc' })
    expect(users.items[0]!.last_login_at).not.toBeNull()
    const logs = await adminApi.listAuditLogs({ page: 1 })
    expect(logs.items[0]!.actor).toBeTruthy()
    const models = await adminApi.listModels()
    const active = models.items.find((m) => m.status === 'active')!
    expect(active.params.tau).toBeGreaterThan(0)
    expect(models.aspect_priors.length).toBe(10)
    expect(models.label_target).toBe(780)
    expect((await adminApi.getModel(active.id)).name).toBe(active.name)
    expect(Array.isArray(await adminApi.listRuns())).toBe(true)
    expect(typeof (await adminApi.getSchedule()).enabled).toBe('boolean')
  })
})
