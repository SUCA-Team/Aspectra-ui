/**
 * Kiểm thử hợp đồng API nhóm quản trị — báo cáo Bảng 5.57 (TC-48 → TC-59), qua tầng client + mock.
 */
import { describe, expect, it } from 'vitest'
import { BASE_RUN_ID } from '@/mocks/db'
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
import { ACCOUNTS, expectApiError, loginAs, PRODUCTS, SHIPPING } from '@/test/helpers'

const A51 = PRODUCTS.A51 // tồn 12
const LITE_2 = PRODUCTS.LITE_2 // tồn 3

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
    expect(res.run_id).toBe(BASE_RUN_ID)
    const a51 = res.rows.find((r) => r.product.id === A51)!
    const storage = a51.cells.find((c) => c.aspect === 'STORAGE')!
    expect(storage.n_total).toBeLessThan(8)
    expect(storage.enough_data).toBe(false)
    for (const c of a51.cells) {
      expect(c.smoothed_negative).toBeGreaterThanOrEqual(0)
      expect(c.smoothed_negative).toBeLessThanOrEqual(1)
    }
  })

  it('điểm chê làm mịn bằng tỉ lệ chê riêng của từng khía cạnh (mục 5.3.6, Bảng 5.48)', async () => {
    await loginAs(ACCOUNTS.category)
    const res = await adminApi.dashboard({})
    const cell = (id: number, aspect: string) =>
      res.rows.find((r) => r.product.id === id)!.cells.find((c) => c.aspect === aspect)!
    // iPhone 7 Plus · Hiệu năng: 0 chê / 34 lượt → (0 + 8 · 0,3614) / 42 = 6,9%.
    const perf = cell(PRODUCTS.IPHONE_7_PLUS, 'PERFORMANCE')
    expect([perf.n_neg, perf.n_total]).toEqual([0, 34])
    expect(perf.smoothed_negative).toBeCloseTo(0.0688, 4)
    expect(Math.round(perf.smoothed_negative * 100)).toBe(7)
    // Galaxy A50 · Hiệu năng chưa có lượt nhắc → đúng bằng P_global_neg 36,1%.
    expect(cell(PRODUCTS.A50, 'PERFORMANCE').smoothed_negative).toBeCloseTo(0.3614, 4)
    expect(Math.round(cell(PRODUCTS.IPHONE_7_PLUS, 'BATTERY').smoothed_negative * 100)).toBe(39)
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
    const history = await adminApi.listStockMovements(LITE_2)
    await expectApiError(
      adminApi.createStockMovement(LITE_2, { reason: 'damage', quantity: 5 }),
      409,
      'NEGATIVE_STOCK',
    )
    expect((await adminApi.getProduct(LITE_2)).stock).toBe(3)
    expect(await adminApi.listStockMovements(LITE_2)).toHaveLength(history.length)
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

describe('Bổ sung của Bảng C.1: CSKH xem đơn, mật khẩu ban đầu, nhật ký, khôi phục, lịch chạy', () => {
  it('UC16 bước 4: tóm tắt đơn liên quan không gồm thông tin nhận hàng; đánh giá UIT-ViSFD → 404', async () => {
    const { review } = await writeReviewForA51()
    await loginAs(ACCOUNTS.cs)
    const found = await reviewsApi.search({ source: 'user' })
    expect(found.items[0]).toMatchObject({ id: review.id, has_order: true })
    const summary = await reviewsApi.getOrderSummary(review.id)
    expect(summary).toMatchObject({
      order_status: 'delivered',
      payment_status: 'succeeded',
      product: { id: A51, quantity: 1 },
    })
    expect(summary.delivered_at).toBeTruthy()
    expect(JSON.stringify(summary)).not.toMatch(/recipient_name|phone|address/)
    const visfd = (await reviewsApi.search({ source: 'visfd' })).items[0]!
    expect(visfd.has_order).toBe(false)
    await expectApiError(reviewsApi.getOrderSummary(visfd.id), 404, 'NOT_FOUND')
    // Quản lý ngành hàng cũng là tác nhân của UC16; nhân viên bán hàng thì không.
    await loginAs(ACCOUNTS.category)
    await reviewsApi.getOrderSummary(review.id)
    await loginAs(ACCOUNTS.sales)
    await expectApiError(reviewsApi.getOrderSummary(review.id), 403, 'FORBIDDEN')
  })

  it('UC19: tạo nhân viên với mật khẩu ban đầu; dưới 8 ký tự → 422; nhân viên đăng nhập được bằng mật khẩu đó', async () => {
    await loginAs(ACCOUNTS.admin)
    const body = {
      full_name: 'Võ Thị Mai',
      email: 'mai@aspectra.test',
      role: 'cs_agent' as const,
    }
    await expectApiError(adminApi.createStaff({ ...body, password: '1234567' }), 422)
    await adminApi.createStaff({ ...body, password: 'batdau2026' })
    const login = await authApi.login({ email: body.email, password: 'batdau2026' })
    expect(login.role).toBe('cs_agent')
  })

  it('UC19: nhật ký thao tác ghi người thực hiện, thao tác, đối tượng; mới nhất trước', async () => {
    await loginAs(ACCOUNTS.admin)
    const sales = (await adminApi.listUsers({ role: 'sales_staff' })).items[0]!
    await adminApi.updateUser(sales.id, { is_locked: true })
    const logs = await adminApi.listAuditLogs({})
    expect(logs.items[0]).toMatchObject({
      actor: 'Lê Hoàng Nam',
      action: 'user.lock',
      target: `Tài khoản ${sales.email}`,
    })
    const times = logs.items.map((l) => l.created_at)
    expect(times).toEqual([...times].sort().reverse())
    await loginAs(ACCOUNTS.cs)
    await expectApiError(adminApi.listAuditLogs({}), 403)
  })

  it('UC20: GET /admin/models trả C của từng khía cạnh và số đánh giá có phần sửa so với mốc 780', async () => {
    await loginAs(ACCOUNTS.admin)
    const overview = await adminApi.listModels()
    expect(overview.items.map((m) => m.status)).toEqual(['active', 'candidate'])
    expect(overview.aspect_priors).toHaveLength(10)
    expect(overview.aspect_priors.every((p) => p.c === 8)).toBe(true)
    expect(overview.label_target).toBe(780)
    expect(overview.corrected_labels).toBeLessThan(overview.label_target)
  })

  it('UC20: khôi phục phiên bản ngừng dùng → ứng viên; phiên bản không ngừng dùng → 409', async () => {
    await loginAs(ACCOUNTS.admin)
    await adminApi.rejectModel(3, { note: 'Lưu trữ giảm' })
    const res = await adminApi.restoreModel(3, { note: 'Xem lại v1.1' })
    expect(res.models.find((m) => m.id === 3)?.status).toBe('candidate')
    await expectApiError(adminApi.restoreModel(2, {}), 409, 'INVALID_TRANSITION')
  })

  it('UC21: lịch chạy — đọc, đổi chu kỳ và giờ, tắt; TC-63 chu kỳ 0 ngày → 422', async () => {
    await loginAs(ACCOUNTS.admin)
    expect(await adminApi.getSchedule()).toMatchObject({
      enabled: true,
      interval_days: 1,
      run_time: '02:00',
    })
    const updated = await adminApi.updateSchedule({
      enabled: true,
      interval_days: 7,
      run_time: '03:30',
    })
    expect(updated).toMatchObject({ enabled: true, interval_days: 7, run_time: '03:30' })
    expect(updated.next_run_at).toBeTruthy()
    const off = await adminApi.updateSchedule({
      enabled: false,
      interval_days: 7,
      run_time: '03:30',
    })
    expect(off.enabled).toBe(false)
    expect(off.next_run_at).toBeNull()
    await expectApiError(
      adminApi.updateSchedule({ enabled: true, interval_days: 0, run_time: '03:30' }),
      422,
      'VALIDATION_ERROR',
    )
    await expectApiError(
      adminApi.updateSchedule({ enabled: true, interval_days: 1, run_time: '25:00' }),
      422,
    )
  })

  it('UC21 luồng 1b, TC-62: còn lượt chờ công bố → chạy đánh giá mới bị 409 PUBLISH_PENDING', async () => {
    await loginAs(ACCOUNTS.admin)
    await adminApi.createRun({ scope: 'all' })
    await adminApi.listRuns()
    await expectApiError(adminApi.createRun({ scope: 'new' }), 409, 'PUBLISH_PENDING')
  })

  it('UC12: thẻ chỉ số, phân bố khen/chê/trung tính từng ô và trung vị điểm chê; period sai → 422', async () => {
    await loginAs(ACCOUNTS.category)
    const res = await adminApi.dashboard({ period: '30d' })
    expect(res.summary.product_count).toBe(res.rows.length)
    expect(res.summary.negative_rate).toBeGreaterThan(0)
    expect(res.summary.negative_rate).toBeLessThan(1)
    const cell = res.rows[0]!.cells[0]!
    expect(cell.n_pos + cell.n_neg + cell.n_neu).toBe(cell.n_total)
    expect(res.aspect_medians).toHaveLength(10)
    await expectApiError(
      adminApi.dashboard({ period: '1y' as unknown as '7d' }),
      422,
      'VALIDATION_ERROR',
    )
  })

  it('BS-42: sort_by, order sắp trước khi chia trang; cột hoặc chiều sai → 422', async () => {
    await loginAs(ACCOUNTS.category)
    const [a, b] = await Promise.all(
      [1, 2].map((page) =>
        adminApi.listProducts({ sort_by: 'price', order: 'desc', page, size: 10 }),
      ),
    )
    const prices = [...a!.items, ...b!.items].map((p) => p.price)
    expect(prices).toEqual([...prices].sort((x, y) => y - x))
    await expectApiError(
      adminApi.listProducts({ sort_by: 'sku' as 'name' }),
      422,
      'VALIDATION_ERROR',
    )
    await expectApiError(
      adminApi.listProducts({ sort_by: 'name', order: 'up' as 'asc' }),
      422,
      'VALIDATION_ERROR',
    )
  })

  it('UC15: lọc sắp hết (tồn 1–5) và hết hàng (tồn 0)', async () => {
    await loginAs(ACCOUNTS.category)
    const low = await adminApi.listProducts({ stock_state: 'low', size: 50 })
    expect(low.items.length).toBeGreaterThan(0)
    expect(low.items.every((p) => p.stock >= 1 && p.stock <= 5)).toBe(true)
    const out = await adminApi.listProducts({ stock_state: 'out', size: 50 })
    expect(out.items.map((p) => p.stock)).toEqual(out.items.map(() => 0))
  })

  it('UC15: kiểm kê nhập số đếm thực tế; lịch sử ghi phần chênh lệch có dấu', async () => {
    await loginAs(ACCOUNTS.category)
    const res = await adminApi.createStockMovement(A51, { reason: 'stocktake', quantity: 9 })
    expect(res.stock).toBe(9)
    expect(res.movement).toMatchObject({ reason: 'stocktake', quantity: -3 })
  })
})
