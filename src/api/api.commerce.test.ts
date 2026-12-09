/**
 * Kiểm thử hợp đồng API nhóm mua bán và đánh giá sau mua — báo cáo Bảng 5.56 (TC-29 → TC-46),
 * qua tầng client + mock. TC-47 (lượt batch) thuộc backend nên không nằm ở đây.
 */
import { describe, expect, it } from 'vitest'
import {
  cartApi,
  catalogApi,
  createIdempotencyKey,
  ordersApi,
  reviewsApi,
  salesApi,
  type CreateOrderRequest,
} from '@/api'
import { ACCOUNTS, expectApiError, loginAs, PRODUCTS, SHIPPING } from '@/test/helpers'

const NOTE_9S = PRODUCTS.NOTE_9S // tồn 5
const A51 = PRODUCTS.A51 // tồn 12
const NEO_3 = PRODUCTS.NEO_3 // tồn 1

const cod: CreateOrderRequest = { ...SHIPPING, payment_method: 'cod' }
const online: CreateOrderRequest = { ...SHIPPING, payment_method: 'mock_online' }

async function stockOf(id: number) {
  const stock = (await catalogApi.getProduct(id)).stock
  if (stock === undefined) throw new Error('Mock phải trả stock')
  return stock
}

/** Người mua đặt một đơn với các dòng cho trước; trả về đơn vừa tạo. */
async function placeOrder(lines: [number, number][], body = cod) {
  await loginAs(ACCOUNTS.buyer)
  for (const [productId, quantity] of lines) await cartApi.add({ product_id: productId, quantity })
  return ordersApi.create(body, createIdempotencyKey())
}

/** Nhân viên bán hàng đưa đơn tới trạng thái đích theo đúng từng bước. */
async function advance(orderId: number, steps: ('confirmed' | 'shipping' | 'delivered')[]) {
  await loginAs(ACCOUNTS.sales)
  let order = await salesApi.get(orderId)
  for (const to of steps) order = await salesApi.updateStatus(orderId, { to_status: to })
  return order
}

describe('Giỏ hàng và đặt hàng (C8, C9)', () => {
  it('TC-29: thêm 2 rồi thêm tiếp 4 khi còn 5 chiếc → lần sau 409 vì vượt tồn kho', async () => {
    await loginAs(ACCOUNTS.buyer)
    const cart = await cartApi.add({ product_id: NOTE_9S, quantity: 2 })
    expect(cart.lines.find((l) => l.product.id === NOTE_9S)?.quantity).toBe(2)
    await expectApiError(cartApi.add({ product_id: NOTE_9S, quantity: 4 }), 409, 'OUT_OF_STOCK')
    expect((await cartApi.get()).lines[0]?.quantity).toBe(2)
  })

  it('TC-30: chưa đăng nhập gọi POST /cart/items → 401', async () => {
    await expectApiError(cartApi.add({ product_id: A51, quantity: 1 }), 401)
  })

  it('TC-31: đặt COD → 201 chờ xác nhận; tồn kho giảm đúng; giỏ rỗng; đơn lưu đơn giá lúc đặt', async () => {
    const before = [await stockOf(A51), await stockOf(NOTE_9S)]
    const created = await placeOrder([
      [A51, 2],
      [NOTE_9S, 1],
    ])
    expect(created.status).toBe('pending_confirmation')
    expect(created.redirect_url).toBeFalsy()
    expect([await stockOf(A51), await stockOf(NOTE_9S)]).toEqual([before[0]! - 2, before[1]! - 1])
    expect((await cartApi.get()).lines).toEqual([])
    const detail = await ordersApi.getMine(created.id!)
    expect(detail.items.find((i) => i.product_id === A51)?.unit_price).toBe(7_990_000)
    expect(detail.total).toBe(detail.subtotal + detail.shipping_fee)
  })

  it('TC-32: giỏ rỗng → 409 CART_EMPTY', async () => {
    await loginAs(ACCOUNTS.buyer)
    await expectApiError(ordersApi.create(cod, createIdempotencyKey()), 409, 'CART_EMPTY')
  })

  it('BS-45: có items thì chỉ đặt các dòng đó, giỏ giữ nguyên (kể cả khi trùng sản phẩm), không cần có giỏ', async () => {
    await loginAs(ACCOUNTS.buyer)
    const direct = (items: { product_id: number; quantity: number }[]) =>
      ordersApi.create({ ...SHIPPING, payment_method: 'cod', items }, createIdempotencyKey())
    const empty = await direct([{ product_id: A51, quantity: 1 }])
    expect(empty.total).toBe(7_990_000 + 30_000)

    await cartApi.add({ product_id: A51, quantity: 2 })
    await cartApi.add({ product_id: NOTE_9S, quantity: 1 })
    const order = await direct([{ product_id: A51, quantity: 1 }])
    const detail = await ordersApi.getMine(order.id)
    expect(detail.items.map((i) => [i.product_id, i.quantity])).toEqual([[A51, 1]])
    expect((await cartApi.get()).lines.map((l) => [l.product.id, l.quantity])).toEqual([
      [A51, 2],
      [7, 1],
    ])
    await expectApiError(direct([{ product_id: A51, quantity: 999 }]), 409, 'OUT_OF_STOCK')
    for (const bad of [
      [],
      [{ product_id: 9999, quantity: 1 }],
      [{ product_id: A51, quantity: 0 }],
      [
        { product_id: A51, quantity: 1 },
        { product_id: A51, quantity: 1 },
      ],
    ]) {
      await expectApiError(direct(bad), 422, 'VALIDATION_ERROR')
    }
  })

  it('TC-33: còn 1 chiếc trong giỏ của hai người, đặt đồng thời → đúng một đơn thành công', async () => {
    await loginAs(ACCOUNTS.buyer)
    await cartApi.add({ product_id: NEO_3, quantity: 1 })
    const tokenA = (await loginAs(ACCOUNTS.buyer)).access_token
    await loginAs(ACCOUNTS.buyer2)
    await cartApi.add({ product_id: NEO_3, quantity: 1 })
    const tokenB = (await loginAs(ACCOUNTS.buyer2)).access_token

    const asUser = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } })
    const { http } = await import('@/api/client')
    const results = await Promise.allSettled([
      http.post('/orders', cod, { headers: { ...asUser(tokenA).headers, 'Idempotency-Key': 'a' } }),
      http.post('/orders', cod, { headers: { ...asUser(tokenB).headers, 'Idempotency-Key': 'b' } }),
    ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.find((r) => r.status === 'rejected') as PromiseRejectedResult
    expect(rejected.reason).toMatchObject({ status: 409, code: 'OUT_OF_STOCK' })
    expect(await stockOf(NEO_3)).toBe(0)
  })

  it('TC-34: gửi hai lần cùng Idempotency-Key → chỉ một đơn, tồn kho chỉ trừ một lần', async () => {
    const before = await stockOf(A51)
    await loginAs(ACCOUNTS.buyer)
    await cartApi.add({ product_id: A51, quantity: 1 })
    const key = createIdempotencyKey()
    const first = await ordersApi.create(cod, key)
    const second = await ordersApi.create(cod, key)
    expect(second.code).toBe(first.code)
    expect((await ordersApi.listMine({})).total).toBe(1)
    expect(await stockOf(A51)).toBe(before - 1)
  })
})

describe('Thanh toán trực tuyến giả lập (C10)', () => {
  async function onlineOrder() {
    const created = await placeOrder([[A51, 1]], online)
    expect(created.status).toBe('pending_payment')
    expect(created.redirect_url).toMatch(/^\/payment\/\d+$/)
    return { created, paymentId: Number(created.redirect_url!.split('/').at(-1)) }
  }

  it('TC-35: Xác nhận đã thanh toán → đơn chờ xác nhận, thanh toán succeeded', async () => {
    const { paymentId } = await onlineOrder()
    const page = await ordersApi.getMockPayment(paymentId)
    expect(page.amount).toBe(7_990_000 + 30_000)
    const res = await ordersApi.submitMockPayment(paymentId, true)
    expect(res).toMatchObject({ order_status: 'pending_confirmation', payment_status: 'succeeded' })
  })

  it('TC-36: Hủy giao dịch → đơn đã hủy, thanh toán failed, tồn kho hoàn lại', async () => {
    const before = await stockOf(A51)
    const { paymentId } = await onlineOrder()
    expect(await stockOf(A51)).toBe(before - 1)
    const res = await ordersApi.submitMockPayment(paymentId, false)
    expect(res).toMatchObject({ order_status: 'cancelled', payment_status: 'failed' })
    expect(await stockOf(A51)).toBe(before)
  })

  it('TC-37: gọi lại sau khi đã thanh toán thành công → 409, vẫn một lần succeeded', async () => {
    const { paymentId } = await onlineOrder()
    await ordersApi.submitMockPayment(paymentId, true)
    await expectApiError(ordersApi.submitMockPayment(paymentId, true), 409)
    expect((await ordersApi.getMockPayment(paymentId)).status).toBe('succeeded')
  })
})

describe('Đơn hàng của tôi (C11)', () => {
  it('TC-38: hủy đơn chờ xác nhận → đã hủy, hoàn kho, lịch sử thêm một dòng', async () => {
    const before = await stockOf(A51)
    const created = await placeOrder([[A51, 1]])
    const historyBefore = (await ordersApi.getMine(created.id!)).history.length
    const cancelled = await ordersApi.cancelMine(created.id!, { reason: 'Đổi ý' })
    expect(cancelled.status).toBe('cancelled')
    expect(cancelled.cancel_reason).toBe('Đổi ý')
    expect(cancelled.history).toHaveLength(historyBefore + 1)
    expect(await stockOf(A51)).toBe(before)
  })

  it('TC-39: người mua hủy đơn đã xác nhận → 409 INVALID_TRANSITION, trạng thái giữ nguyên', async () => {
    const created = await placeOrder([[A51, 1]])
    await advance(created.id!, ['confirmed'])
    await loginAs(ACCOUNTS.buyer)
    await expectApiError(
      ordersApi.cancelMine(created.id!, { reason: 'x' }),
      409,
      'INVALID_TRANSITION',
    )
    expect((await ordersApi.getMine(created.id!)).status).toBe('confirmed')
  })

  it('TC-40: xem đơn của người mua khác → 404', async () => {
    const created = await placeOrder([[A51, 1]])
    await loginAs(ACCOUNTS.buyer2)
    await expectApiError(ordersApi.getMine(created.id!), 404)
  })
})

describe('Xử lý đơn hàng (B7)', () => {
  it('TC-41: nhân viên chuyển thẳng chờ xác nhận → đã giao → 409 INVALID_TRANSITION', async () => {
    const created = await placeOrder([[A51, 1]])
    await loginAs(ACCOUNTS.sales)
    await expectApiError(
      salesApi.updateStatus(created.id!, { to_status: 'delivered' }),
      409,
      'INVALID_TRANSITION',
    )
  })

  it('TC-42: đơn COD đang giao → đã giao: thanh toán succeeded, các dòng mở quyền viết đánh giá', async () => {
    const created = await placeOrder([[A51, 1]])
    const order = await advance(created.id!, ['confirmed', 'shipping', 'delivered'])
    expect(order.status).toBe('delivered')
    expect(order.payment_status).toBe('succeeded')
    expect(order.items.every((i) => i.can_review)).toBe(true)
  })

  it('TC-43: tài khoản người mua gọi PATCH /admin/orders/{id}/status → 403', async () => {
    const created = await placeOrder([[A51, 1]])
    await expectApiError(salesApi.updateStatus(created.id!, { to_status: 'confirmed' }), 403)
  })

  it('UC28 luồng 3a: nhân viên hủy đơn đã thanh toán trực tuyến → bắt buộc lý do, đánh dấu cần hoàn tiền', async () => {
    const created = await placeOrder([[A51, 1]], online)
    const paymentId = Number(created.redirect_url!.split('/').at(-1))
    await ordersApi.submitMockPayment(paymentId, true)
    await loginAs(ACCOUNTS.sales)
    await expectApiError(salesApi.updateStatus(created.id!, { to_status: 'cancelled' }), 422)
    const order = await salesApi.updateStatus(created.id!, {
      to_status: 'cancelled',
      note: 'Sai địa chỉ',
    })
    expect(order.payment_status).toBe('refund_pending')
    expect((await salesApi.list({})).counts?.refund_pending).toBe(1)
  })

  it('UC28: đơn chờ thanh toán không có trong danh sách cần xử lý', async () => {
    await placeOrder([[A51, 1]], online)
    await loginAs(ACCOUNTS.sales)
    expect((await salesApi.list({})).items).toEqual([])
  })
})

describe('Viết đánh giá sau khi nhận hàng (C6, A1)', () => {
  async function deliveredItem() {
    const created = await placeOrder([[A51, 1]])
    const order = await advance(created.id!, ['confirmed', 'shipping', 'delivered'])
    await loginAs(ACCOUNTS.buyer)
    return order.items[0]!.id
  }

  it('TC-44: dòng đơn đã giao → 201, source = user, phản hồi có kết quả phân tích; hiện trên trang sản phẩm', async () => {
    const itemId = await deliveredItem()
    const res = await reviewsApi.write(itemId, {
      star: 3,
      content: 'Chơi game hay bị giật lag, nóng máy.',
    })
    expect(res.review.source).toBe('user')
    expect(res.analysis.aspects.find((a) => a.aspect === 'PERFORMANCE')?.polarity).toBe('negative')
    const onPage = await catalogApi.listProductReviews(A51, {})
    expect(onPage.items[0]?.id).toBe(res.review.id)
    expect((await ordersApi.listMine({})).items[0]).toBeDefined()
  })

  it('TC-45: đơn đang giao → 409 ORDER_NOT_DELIVERED', async () => {
    const created = await placeOrder([[A51, 1]])
    const order = await advance(created.id!, ['confirmed', 'shipping'])
    await loginAs(ACCOUNTS.buyer)
    await expectApiError(
      reviewsApi.write(order.items[0]!.id, { star: 5, content: 'Tốt' }),
      409,
      'ORDER_NOT_DELIVERED',
    )
  })

  it('TC-46: dòng đơn đã được đánh giá → 409 ALREADY_REVIEWED', async () => {
    const itemId = await deliveredItem()
    await reviewsApi.write(itemId, { star: 5, content: 'Pin trâu' })
    await expectApiError(
      reviewsApi.write(itemId, { star: 4, content: 'Lần hai' }),
      409,
      'ALREADY_REVIEWED',
    )
  })
})

describe('Hoàn tiền và danh sách đơn của nhân viên (UC28, Bảng 5.51)', () => {
  /** Đơn thanh toán trực tuyến thành công rồi bị nhân viên hủy → cần hoàn tiền. */
  async function cancelledPaidOrder() {
    const created = await placeOrder([[A51, 1]], online)
    await ordersApi.submitMockPayment(Number(created.redirect_url!.split('/').at(-1)), true)
    await loginAs(ACCOUNTS.sales)
    await salesApi.updateStatus(created.id, { to_status: 'cancelled', note: 'Khách đổi ý' })
    return created
  }

  it('luồng 3b: đánh dấu đã hoàn tiền → refunded, lịch sử ghi người thực hiện; lần hai 409', async () => {
    const created = await cancelledPaidOrder()
    expect((await salesApi.list({})).items[0]?.refund_pending).toBe(true)
    const order = await salesApi.updatePayment(created.id, {
      status: 'refunded',
      note: 'Đã chuyển khoản trả khách',
    })
    expect(order.payment_status).toBe('refunded')
    expect(order.status).toBe('cancelled')
    expect(order.refund).toMatchObject({
      actor: 'Trần Thị Lan',
      note: 'Đã chuyển khoản trả khách',
    })
    // Trạng thái đơn không đổi nên lịch sử đơn không thêm dòng (CHECK trước ≠ sau, Bảng 5.45).
    expect(order.history.every((h) => h.from_status !== h.to_status)).toBe(true)
    expect((await salesApi.list({})).counts.refund_pending).toBe(0)
    await expectApiError(
      salesApi.updatePayment(created.id, { status: 'refunded' }),
      409,
      'INVALID_TRANSITION',
    )
  })

  it('đơn không có khoản cần hoàn → 409 INVALID_TRANSITION', async () => {
    const created = await placeOrder([[A51, 1]])
    await loginAs(ACCOUNTS.sales)
    await expectApiError(
      salesApi.updatePayment(created.id, { status: 'refunded' }),
      409,
      'INVALID_TRANSITION',
    )
  })

  it('sort: chờ lâu nhất trước (mặc định) hoặc mới nhất trước; phản hồi có size', async () => {
    const first = await placeOrder([[A51, 1]])
    const second = await placeOrder([[NOTE_9S, 1]])
    await loginAs(ACCOUNTS.sales)
    const oldest = await salesApi.list({})
    expect(oldest.items.map((o) => o.id)).toEqual([first.id, second.id])
    expect(oldest.size).toBe(20)
    const newest = await salesApi.list({ sort: 'newest' })
    expect(newest.items.map((o) => o.id)).toEqual([second.id, first.id])
    expect(newest.counts.pending_confirmation).toBe(2)
  })

  it('người mua hủy đơn không nhập lý do → 422', async () => {
    const created = await placeOrder([[A51, 1]])
    await expectApiError(ordersApi.cancelMine(created.id, { reason: ' ' }), 422, 'VALIDATION_ERROR')
  })

  it('GET /mock-pay trả id đơn, mã đơn, số tiền, nội dung chuyển khoản, trạng thái thanh toán', async () => {
    const created = await placeOrder([[A51, 1]], online)
    const paymentId = Number(created.redirect_url!.split('/').at(-1))
    expect(created.redirect_url).toBe(`/payment/${paymentId}`)
    const payment = await ordersApi.getMockPayment(paymentId)
    expect(payment).toMatchObject({
      payment_id: paymentId,
      order_id: created.id,
      order_code: created.code,
      amount: created.total,
      status: 'pending',
    })
    expect(payment.transfer_content).toBeTruthy()
  })
})
