/**
 * Kiểm thử hợp đồng API nhóm quản trị — báo cáo Bảng 5.57 (TC-48 → TC-59), qua tầng client + mock.
 */
import { describe, expect, it } from 'vitest'
import {
  adminApi,
  authApi,
  cartApi,
  catalogApi,
  createIdempotencyKey,
  ordersApi,
  reviewsApi,
  salesApi,
} from '@/api'
import { MOCK_PASSWORD } from '@/mocks/data/users'
import { useAuthStore } from '@/stores/auth-store'
import { ACCOUNTS, expectApiError, loginAs, SHIPPING } from '@/test/helpers'

const A51 = 12
const A21S = 17 // tồn 3

/** Luồng chính tới khi có một đánh giá mới: mô hình nhận Hiệu năng chê. */
async function writeReviewForA51() {
  await loginAs(ACCOUNTS.buyer)
  await cartApi.add({ product_id: A51, quantity: 1 })
  const created = await ordersApi.create(
    { ...SHIPPING, payment_method: 'cod' },
    createIdempotencyKey(),
  )
  await loginAs(ACCOUNTS.sales)
  for (const to of ['confirmed', 'shipping', 'delivered'] as const) {
    await salesApi.updateStatus(created.id!, { to_status: to })
  }
  await loginAs(ACCOUNTS.buyer)
  const order = await ordersApi.getMine(created.id!)
  return reviewsApi.write(order.items[0]!.id, { star: 3, content: 'Chơi game hay bị giật lag.' })
}

describe('Xác nhận khía cạnh sau khi viết (C6)', () => {
  it('TC-48: sửa Hiệu năng thành trung tính, thêm Pin khen → 200, hai dòng; nhãn mô hình không đổi', async () => {
    const { review } = await writeReviewForA51()
    expect(review.aspects.find((a) => a.aspect === 'PERFORMANCE')?.polarity).toBe('negative')
    const res = await reviewsApi.submitAspectFeedback(review.id, {
      items: [
        { aspect_code: 'PERFORMANCE', polarity: 'neutral' },
        { aspect_code: 'BATTERY', polarity: 'positive' },
      ],
    })
    expect(res.items).toHaveLength(2)
    expect(res.items.find((i) => i.aspect_code === 'PERFORMANCE')?.differs_from_model).toBe(true)
    const onPage = await catalogApi.listProductReviews(A51, {})
    expect(onPage.items[0]?.aspects.find((a) => a.aspect === 'PERFORMANCE')?.polarity).toBe(
      'negative',
    )
  })

  it('TC-49: gửi phần xác nhận lần thứ hai → 409 FEEDBACK_EXISTS', async () => {
    const { review } = await writeReviewForA51()
    await reviewsApi.submitAspectFeedback(review.id, { items: [] })
    await expectApiError(
      reviewsApi.submitAspectFeedback(review.id, { items: [] }),
      409,
      'FEEDBACK_EXISTS',
    )
  })
})

describe('Bảng điều khiển, danh mục và tồn kho (B1, B6, B8, B2)', () => {
  it('TC-50: ma trận điểm chê đọc lượt đã công bố; ô dưới 8 lượt nhắc có enough_data = false', async () => {
    await loginAs(ACCOUNTS.category)
    const res = await adminApi.dashboard({})
    expect(res.run_id).toBe(14)
    const a51 = res.rows.find((r) => r.product.id === A51)!
    const storage = a51.cells.find((c) => c.aspect === 'STORAGE')!
    expect(storage.n_total).toBeLessThan(8)
    expect(storage.enough_data).toBe(false)
    for (const c of a51.cells) {
      expect(c.smoothed_negative).toBeGreaterThanOrEqual(0)
      expect(c.smoothed_negative).toBeLessThanOrEqual(1)
    }
  })

  it('TC-51: ngừng kinh doanh → biến khỏi GET /products; dòng giỏ đánh dấu; đơn cũ không đổi', async () => {
    await loginAs(ACCOUNTS.buyer)
    await cartApi.add({ product_id: A51, quantity: 1 })
    const old = await ordersApi.create(
      { ...SHIPPING, payment_method: 'cod' },
      createIdempotencyKey(),
    )
    await cartApi.add({ product_id: A51, quantity: 1 })

    await loginAs(ACCOUNTS.category)
    await adminApi.setProductStatus(A51, 'discontinued')

    expect((await catalogApi.listProducts({ q: 'A51' })).items).toEqual([])
    await loginAs(ACCOUNTS.buyer)
    const cart = await cartApi.get()
    expect(cart.lines[0]?.available).toBe(false)
    expect(cart.subtotal).toBe(0)
    const oldOrder = await ordersApi.getMine(old.id!)
    expect(oldOrder.items[0]?.product_name).toContain('A51')
    expect(oldOrder.status).toBe('pending_confirmation')
  })

  it('TC-52: tồn 3, ghi nhận hư hỏng 5 → 409 NEGATIVE_STOCK; tồn giữ 3; không có lịch sử mới', async () => {
    await loginAs(ACCOUNTS.category)
    const history = await adminApi.listStockMovements(A21S)
    await expectApiError(
      adminApi.createStockMovement(A21S, { reason: 'damage', quantity: 5 }),
      409,
      'NEGATIVE_STOCK',
    )
    expect((await adminApi.getProduct(A21S)).stock).toBe(3)
    expect(await adminApi.listStockMovements(A21S)).toHaveLength(history.length)
  })

  it('TC-53: tồn 12, nhập hàng 10 → tồn 22; lịch sử có dòng +10 kèm người thực hiện', async () => {
    await loginAs(ACCOUNTS.category)
    const res = await adminApi.createStockMovement(A51, {
      reason: 'restock',
      quantity: 10,
      note: 'Lô mới',
    })
    expect(res.stock).toBe(22)
    expect(res.movement).toMatchObject({ reason: 'restock', quantity: 10, actor: 'Đỗ Minh Quân' })
    expect((await adminApi.listStockMovements(A51))[0]?.quantity).toBe(10)
  })

  it('UC15 luồng 3a: mã sản phẩm trùng → 409 SKU_EXISTS; giá ≤ 0 → 422', async () => {
    await loginAs(ACCOUNTS.category)
    const base = { name: 'Máy mới', brand_id: 1, price: 5_000_000, specs: {} }
    await expectApiError(adminApi.createProduct({ ...base, sku: 'SP-0012' }), 409, 'SKU_EXISTS')
    await expectApiError(adminApi.createProduct({ ...base, sku: 'SP-9999', price: 0 }), 422)
    const created = await adminApi.createProduct({ ...base, sku: 'SP-9999' })
    expect(created).toMatchObject({ is_new: true, stock: 0, status: 'active' })
  })

  it('TC-54: tra cứu Pin chê dưới ngưỡng → chỉ đánh giá có nhãn Pin tiêu cực below_tau', async () => {
    await loginAs(ACCOUNTS.cs)
    const res = await reviewsApi.search({
      aspect: 'BATTERY',
      polarity: 'negative',
      below_tau: true,
    })
    expect(res.items.length).toBeGreaterThan(0)
    for (const r of res.items) {
      expect(
        r.aspects.some((a) => a.aspect === 'BATTERY' && a.polarity === 'negative' && a.below_tau),
      ).toBe(true)
    }
  })
})

describe('Tài khoản và chu kỳ cập nhật mô hình (S2, S5)', () => {
  it('TC-55: khóa tài khoản nhân viên đang đăng nhập → token cũ 401, đăng nhập lại 401', async () => {
    const staff = await loginAs(ACCOUNTS.sales)
    await loginAs(ACCOUNTS.admin)
    const users = await adminApi.listUsers({ role: 'sales_staff' })
    await adminApi.updateUser(users.items[0]!.id, { is_locked: true })

    useAuthStore
      .getState()
      .setSession({ accessToken: staff.access_token, expiresIn: 3600, role: staff.role })
    await expectApiError(authApi.me(), 401)
    await expectApiError(authApi.login({ email: ACCOUNTS.sales, password: MOCK_PASSWORD }), 401)
  })

  it('TC-56: tài khoản CSKH gọi GET /admin/users → 403', async () => {
    await loginAs(ACCOUNTS.cs)
    await expectApiError(adminApi.listUsers({}), 403)
  })

  it('UC19 luồng 3a: quản trị viên tự khóa chính mình → 422 SELF_CHANGE', async () => {
    await loginAs(ACCOUNTS.admin)
    const me = await authApi.me()
    await expectApiError(adminApi.updateUser(me.id, { is_locked: true }), 422, 'SELF_CHANGE')
  })

  it('TC-57: duyệt mô hình ứng viên → thành đang hoạt động, mô hình cũ ngừng dùng, tạo lượt chạy lại; số liệu công khai vẫn là lượt cũ', async () => {
    const before = await catalogApi.getProductAspects(A51)
    await loginAs(ACCOUNTS.admin)
    const res = await adminApi.approveModel(3, { note: 'F1 tăng' })
    expect(res.models.find((m) => m.id === 3)?.status).toBe('active')
    expect(res.models.find((m) => m.id === 2)?.status).toBe('retired')
    expect(res.run.full_rerun).toBe(true)
    expect(await catalogApi.getProductAspects(A51)).toEqual(before)
  })

  it('TC-58: lượt chờ công bố có tỉ lệ đảo cực vượt ngưỡng, chưa kiểm mẫu → 409 SAMPLE_CHECK_REQUIRED', async () => {
    await loginAs(ACCOUNTS.admin)
    const { run } = await adminApi.approveModel(3, {})
    const runs = await adminApi.listRuns()
    expect(runs.find((r) => r.id === run.id)?.status).toBe('pending_publish')
    expect((await adminApi.getRunDiff(run.id)).sample_check_required).toBe(true)
    await expectApiError(
      adminApi.publishRun(run.id, { sample_checked: false }),
      409,
      'SAMPLE_CHECK_REQUIRED',
    )
    expect((await adminApi.listRuns()).find((r) => r.id === run.id)?.status).toBe('pending_publish')
  })

  it('TC-59: đã xác nhận kiểm mẫu → lượt mới công bố, lượt cũ thay thế; GET aspects trả số liệu mới', async () => {
    const before = await catalogApi.getProductAspects(A51)
    await loginAs(ACCOUNTS.admin)
    const { run } = await adminApi.approveModel(3, {})
    await adminApi.listRuns()
    const published = await adminApi.publishRun(run.id, { sample_checked: true })
    expect(published.status).toBe('published')
    expect((await adminApi.listRuns()).find((r) => r.id === 14)?.status).toBe('superseded')
    expect(await catalogApi.getProductAspects(A51)).not.toEqual(before)
  })

  it('UC21 luồng 1a: đang có lượt chạy → 409 RUN_IN_PROGRESS', async () => {
    const { resetMockDb } = await import('@/mocks/db')
    resetMockDb({ runDurationMs: 60_000 })
    await loginAs(ACCOUNTS.admin)
    await adminApi.createRun({ scope: 'all' })
    await expectApiError(adminApi.createRun({ scope: 'new' }), 409, 'RUN_IN_PROGRESS')
  })
})
