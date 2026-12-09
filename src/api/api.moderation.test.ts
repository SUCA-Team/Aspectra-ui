/**
 * UC17 — hàng đợi sàng lọc (Bảng B.7, C.1) và vòng đời ba trạng thái (BS-43), qua tầng client + mock.
 * Các ca này là điều kiện nghiệm thu cho backend.
 */
import { describe, expect, it } from 'vitest'
import {
  adminApi,
  cartApi,
  catalogApi,
  createIdempotencyKey,
  moderationApi,
  ordersApi,
  reviewsApi,
  salesApi,
} from '@/api'
import { db } from '@/mocks/db'
import { ACCOUNTS, expectApiError, loginAs, PRODUCTS, SHIPPING } from '@/test/helpers'

const BELOW_TAU = 1 // Pin chê 58%, Galaxy A51
const SPAM = 2 // bị giữ, đối tượng không liên quan
const RUDE = 3 // bị giữ, đối tượng người bán
const EMPTY = 4 // bị giữ, đối tượng sản phẩm
const MINE = 6 // Phạm Thu Trang đang giữ, người viết sửa Hiệu năng
const OTHERS = 7 // Võ Quốc An đang giữ
const DONE = 8
/** Kestra K8: máy của bình luận bị giữ 504 trong hàng đợi mẫu. */
const KESTRA_K8 = 13

const cs = () => loginAs(ACCOUNTS.cs)
const cs2 = () => loginAs(ACCOUNTS.cs2)

describe('Danh sách hàng đợi', () => {
  it('chỉ CSKH; lọc theo trạng thái, nhóm, của tôi; bộ đếm không đổi theo trạng thái và "của tôi"', async () => {
    await loginAs(ACCOUNTS.category)
    await expectApiError(moderationApi.list({}), 403, 'FORBIDDEN')
    await cs()
    const pending = await moderationApi.list({ status: 'pending' })
    expect(pending.items.every((i) => i.status === 'pending' && i.can_claim)).toBe(true)
    expect(pending.counts).toEqual({ pending: 5, in_progress: 2, resolved: 3 })
    const mine = await moderationApi.list({ status: 'in_progress', mine: true })
    expect(mine.items.map((i) => i.id)).toEqual([MINE])
    expect(mine.counts).toEqual(pending.counts)
    const flagged = await moderationApi.list({ status: 'pending', kind: 'flagged' })
    expect(flagged.total).toBe(3)
    expect(flagged.counts.pending).toBe(3)
    const found = await moderationApi.list({ q: 'shipper' })
    expect(found.items.map((i) => i.review.product.name)).toEqual(['Xiaomi Redmi Note 9S'])
    await expectApiError(moderationApi.list({ status: 'x' as 'pending' }), 422, 'VALIDATION_ERROR')
  })

  it('mặc định rủi ro cao trước, cùng mức thì chờ lâu trước; đang xử lý thì của mình trước; sắp xếp theo cột', async () => {
    await cs()
    const pending = await moderationApi.list({ status: 'pending' })
    expect(pending.items.map((i) => i.risk)).toEqual(['high', 'high', 'high', 'medium', 'low'])
    const high = pending.items.filter((i) => i.risk === 'high').map((i) => i.created_at)
    expect(high).toEqual([...high].sort())
    await cs2()
    const doing = await moderationApi.list({ status: 'in_progress' })
    expect(doing.items.map((i) => i.is_mine)).toEqual([true, false])
    const byRisk = await moderationApi.list({ status: 'pending', sort_by: 'risk', order: 'asc' })
    expect(byRisk.items[0]!.risk).toBe('low')
  })
})

describe('Vòng đời: cần xử lý → đang xử lý → đã xử lý', () => {
  it('phải nhận rồi mới xử lý được; nhận hai lần không lỗi; trả lại thì về hàng đợi', async () => {
    await cs()
    await expectApiError(
      moderationApi.resolve(BELOW_TAU, { action: 'approve' }),
      409,
      'INVALID_TRANSITION',
    )
    const claimed = await moderationApi.claim(BELOW_TAU)
    expect(claimed).toMatchObject({ status: 'in_progress', is_mine: true, can_claim: false })
    expect((await moderationApi.claim(BELOW_TAU)).history).toHaveLength(claimed.history.length)
    const back = await moderationApi.release(BELOW_TAU)
    expect(back).toMatchObject({ status: 'pending', assignee: null, can_claim: true })
    expect(back.history.map((h) => h.type)).toEqual(['created', 'claimed', 'released'])
    await expectApiError(moderationApi.release(BELOW_TAU), 409, 'INVALID_TRANSITION')
  })

  it('hai chuyên viên: người sau không nhận, trả lại hay xử lý được mục người khác đang giữ; quá 1 tiếng thì nhận thay', async () => {
    await cs()
    for (const call of [
      () => moderationApi.claim(OTHERS),
      () => moderationApi.release(OTHERS),
      () => moderationApi.resolve(OTHERS, { action: 'reject', reason: 'Trùng lặp' }),
    ]) {
      await expectApiError(call(), 409, 'INVALID_TRANSITION')
    }
    const heldFor = (minutes: number) => {
      db.queue.find((i) => i.id === OTHERS)!.claimed_at = new Date(
        Date.now() - minutes * 60_000,
      ).toISOString()
    }
    heldFor(59)
    expect((await moderationApi.get(OTHERS)).can_claim).toBe(false)
    heldFor(61)
    expect((await moderationApi.get(OTHERS)).can_claim).toBe(true)
    expect((await moderationApi.claim(OTHERS)).is_mine).toBe(true)
    // Người cũ không còn quyền trên mục này.
    await cs2()
    await expectApiError(
      moderationApi.resolve(OTHERS, { action: 'reject', reason: 'Trùng lặp' }),
      409,
      'INVALID_TRANSITION',
    )
  })

  it('đã xử lý là trạng thái cuối → 409 ALREADY_REVIEWED; mục không có → 404', async () => {
    await cs()
    for (const call of [
      () => moderationApi.claim(DONE),
      () => moderationApi.release(DONE),
      () => moderationApi.resolve(DONE, { action: 'approve' }),
    ]) {
      await expectApiError(call(), 409, 'ALREADY_REVIEWED')
    }
    await expectApiError(moderationApi.get(9999), 404, 'NOT_FOUND')
  })
})

describe('Bốn thao tác (UC17 bước 3, 4)', () => {
  it('duyệt: nhãn dưới ngưỡng thành đã xác nhận, hết "chưa chắc chắn"; ghi nhật ký; tính vào số đã xử lý hôm nay', async () => {
    await cs()
    await moderationApi.claim(BELOW_TAU)
    await expectApiError(
      moderationApi.resolve(BELOW_TAU, { action: 'correct', labels: [] }),
      422,
      'VALIDATION_ERROR',
    )
    const done = await moderationApi.resolve(BELOW_TAU, { action: 'approve' })
    expect(done.status).toBe('resolved')
    expect(done.labels.find((l) => l.aspect === 'BATTERY')!.review_status).toBe('confirmed')
    expect((await moderationApi.list({})).my_resolved_today).toBe(1)
    const found = await reviewsApi.search({ aspect: 'BATTERY', below_tau: true })
    expect(found.items.some((r) => r.id === done.review.id)).toBe(false)
    await loginAs(ACCOUNTS.admin)
    const logs = await adminApi.listAuditLogs({})
    expect(logs.items[0]).toMatchObject({ actor: 'Phạm Thu Trang', action: 'review.approve' })
  })

  it('sửa rồi duyệt: nhãn công khai đổi theo, số nhãn hiệu chỉnh tăng (QT-04); duyệt mà có sửa nhãn → 422', async () => {
    await cs()
    const before = db.correctedLabels
    const labels = [{ aspect_code: 'PERFORMANCE' as const, polarity: 'neutral' as const }]
    await expectApiError(
      moderationApi.resolve(MINE, { action: 'approve', labels }),
      422,
      'VALIDATION_ERROR',
    )
    const done = await moderationApi.resolve(MINE, { action: 'correct', labels })
    expect(done.labels[0]).toMatchObject({
      model_polarity: 'negative',
      polarity: 'neutral',
      review_status: 'corrected',
    })
    expect(done.resolution!.changed_labels).toBe(1)
    expect(db.correctedLabels).toBe(before + 1)
    const reviews = await catalogApi.listProductReviews(PRODUCTS.A51, { size: 50 })
    expect(reviews.items.find((r) => r.id === done.review.id)!.aspects[0]!.polarity).toBe('neutral')
  })

  it('từ chối: bắt buộc lý do; bình luận không hiện trên cửa hàng', async () => {
    await cs()
    await moderationApi.claim(BELOW_TAU)
    await expectApiError(
      moderationApi.resolve(BELOW_TAU, { action: 'reject', reason: ' ' }),
      422,
      'VALIDATION_ERROR',
    )
    const done = await moderationApi.resolve(BELOW_TAU, { action: 'reject', reason: 'Trùng lặp' })
    expect(done.review.moderation_status).toBe('rejected')
    const reviews = await catalogApi.listProductReviews(PRODUCTS.A51, { size: 50 })
    expect(reviews.items.some((r) => r.id === done.review.id)).toBe(false)
  })

  it('bình luận bị giữ: duyệt đăng thì hiện trên trang sản phẩm; đang xếp không liên quan thì phải đổi đối tượng trước', async () => {
    await cs()
    const shown = async (product: number, review: number) =>
      (await catalogApi.listProductReviews(product, { size: 50 })).items.some(
        (r) => r.id === review,
      )
    expect(await shown(KESTRA_K8, 504)).toBe(false)
    await moderationApi.claim(EMPTY)
    await moderationApi.resolve(EMPTY, { action: 'approve' })
    expect(await shown(KESTRA_K8, 504)).toBe(true)

    await moderationApi.claim(SPAM)
    await expectApiError(moderationApi.resolve(SPAM, { action: 'approve' }), 422)
    await expectApiError(
      moderationApi.resolve(SPAM, { action: 'retarget', target: 'irrelevant' }),
      422,
    )
    const done = await moderationApi.resolve(SPAM, { action: 'retarget', target: 'product' })
    expect(done.review).toMatchObject({ moderation_status: 'visible', feedback_target: 'product' })
  })

  it('chuyển bộ phận: đổi đối tượng kèm ghi chú; phản hồi dịch vụ vẫn hiển thị (Bảng 5.8)', async () => {
    await cs()
    await moderationApi.claim(RUDE)
    await expectApiError(
      moderationApi.resolve(RUDE, { action: 'retarget', target: 'seller' }),
      422,
      'VALIDATION_ERROR',
    )
    const done = await moderationApi.resolve(RUDE, {
      action: 'retarget',
      target: 'shipping',
      reason: 'Nhờ xem lại',
    })
    expect(done.review).toMatchObject({ moderation_status: 'visible', feedback_target: 'shipping' })
    expect(done.resolution).toMatchObject({ target: 'shipping', reason: 'Nhờ xem lại' })
    const ids = async (target?: 'service' | 'shipping' | 'seller') =>
      (await catalogApi.listProductReviews(PRODUCTS.A70, { target, size: 50 })).items.map(
        (r) => r.id,
      )
    expect(await ids()).not.toContain(502)
    expect(await ids('service')).toEqual([502])
    expect(await ids('shipping')).toEqual([502])
    expect(await ids('seller')).toEqual([])
    await expectApiError(
      catalogApi.listProductReviews(PRODUCTS.A70, { target: 'x' as 'service' }),
      422,
      'VALIDATION_ERROR',
    )
  })
})

describe('Nguồn vào hàng đợi', () => {
  it('người viết sửa nhãn khác mô hình → tự vào hàng đợi, gộp vào một mục', async () => {
    await loginAs(ACCOUNTS.buyer)
    await cartApi.add({ product_id: PRODUCTS.A51, quantity: 1 })
    const order = await ordersApi.create(
      { ...SHIPPING, payment_method: 'cod' },
      createIdempotencyKey(),
    )
    await loginAs(ACCOUNTS.sales)
    for (const to of ['confirmed', 'shipping', 'delivered'] as const)
      await salesApi.updateStatus(order.id, { to_status: to })
    await loginAs(ACCOUNTS.buyer)
    const detail = await ordersApi.getMine(order.id)
    const { review } = await reviewsApi.write(detail.items[0]!.id, {
      star: 3,
      content: 'Chơi game hay bị giật lag.',
    })
    await reviewsApi.submitAspectFeedback(review.id, {
      items: [{ aspect_code: 'PERFORMANCE', polarity: 'neutral' }],
    })
    await cs()
    const { items } = await moderationApi.list({ status: 'pending', size: 50 })
    const mine = items.filter((i) => i.review.id === review.id)
    expect(mine).toHaveLength(1)
    expect(mine[0]!.review.has_order).toBe(true)
    expect(mine[0]!.labels.find((l) => l.aspect === 'PERFORMANCE')).toMatchObject({
      model_polarity: 'negative',
      author_polarity: 'neutral',
      review_status: 'pending',
    })
  })

  it('chuyển tay từ MH-18: tạo mục mới; đã có mục chưa xong thì trả về mục đó; đã xử lý → 409', async () => {
    await cs()
    const item = await moderationApi.enqueue({ review_id: 1, kind: 'label', note: 'Nhãn ngược' })
    expect(item.status).toBe('pending')
    expect(item.reasons).toEqual([{ code: 'manual', detail: 'Nhãn ngược' }])
    expect((await moderationApi.enqueue({ review_id: 1, kind: 'flagged' })).id).toBe(item.id)
    const found = await reviewsApi.search({ q: 'giật lag khi chơi game' })
    expect(found.items[0]!.queue).toEqual({ id: item.id, status: 'pending' })
    await expectApiError(
      moderationApi.enqueue({ review_id: 8, kind: 'label' }),
      409,
      'ALREADY_REVIEWED',
    )
  })
})
