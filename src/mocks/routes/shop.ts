/**
 * Mock khu tài khoản người mua — Bảng 5.51:
 * UC24 giỏ hàng · UC25, UC26 đặt hàng và thanh toán giả lập · UC27 đơn của tôi · UC10 viết đánh giá.
 */
import { delay, http, HttpResponse } from 'msw'
import type {
  AddCartItemRequest,
  AspectFeedbackRequest,
  CancelOrderRequest,
  CreateOrderRequest,
  MockPayRequest,
  WriteReviewRequest,
} from '@/api/types'
import type {
  CartOutWire,
  CheckoutOutWire,
  MockPayPageWire,
  WriteReviewResponseWire,
} from '@/api/wire'
import { isAspectCode, POLARITIES, REVIEW_MAX_LENGTH } from '@/constants/aspects'
import {
  BUYER_CANCELLABLE,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  type OrderStatus,
} from '@/constants/orders'
import { fakeAnalyze, toAnalyzeWire } from '../analyzer'
import { db, nextId, nowIso, SHIPPING_FEE, type MockOrder } from '../db'
import { api, authorize, fail, findProduct, pageError, paginate, readJson } from '../http'
import { allReviews, enqueue } from '../moderation'
import {
  actorName,
  changeStatus,
  moveStock,
  orderCode,
  paymentOf,
  toOrderDetail,
  toOrderSummary,
} from '../orders'

const BUYER = ['buyer'] as const

function cartOf(userId: number) {
  let cart = db.carts.get(userId)
  if (!cart) {
    cart = new Map()
    db.carts.set(userId, cart)
  }
  return cart
}

/** Giỏ hàng như `GET /cart` của backend: dòng phẳng; `brand` là đề xuất thêm. */
function cartView(userId: number): CartOutWire {
  const lines = [...cartOf(userId)].map(([productId, quantity]) => {
    const p = findProduct(productId)!
    // Dòng hết hàng / ngừng bán: đánh dấu, không tính tạm tính, không cho đặt (UC24 luồng 5a).
    const available = p.status === 'active' && p.stock >= quantity
    return {
      product_id: p.id,
      name: p.name,
      brand: p.brand.name,
      image_url: p.image_url,
      unit_price: p.price,
      quantity,
      line_total: p.price * quantity,
      stock: p.stock,
      available,
    }
  })
  return {
    lines,
    item_count: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotal: lines.filter((l) => l.available).reduce((sum, l) => sum + l.line_total, 0),
  }
}

const stockError = (stock: number) =>
  fail(409, 'OUT_OF_STOCK', `Chỉ còn ${stock} sản phẩm.`, { quantity: `Chỉ còn ${stock} sản phẩm` })

function myOrder(userId: number, id: number): MockOrder | undefined {
  // Đơn của người khác trả 404 thay vì 403 để không lộ mã đơn có tồn tại (mục 5.3.7).
  return db.orders.find((o) => o.id === id && o.user_id === userId)
}

export const shopHandlers = [
  // ───────── UC24 ─────────
  http.get(api('/cart'), ({ request }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    return HttpResponse.json(cartView(user.id))
  }),

  http.post(api('/cart/items'), async ({ request }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    const { product_id, quantity } = await readJson<AddCartItemRequest>(request)
    if (!Number.isInteger(quantity) || quantity! < 1) {
      return fail(422, 'VALIDATION_ERROR', 'Số lượng phải từ 1.', { quantity: 'Tối thiểu 1' })
    }
    const product = findProduct(Number(product_id))
    if (!product) return fail(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm.')
    if (product.status !== 'active') {
      return fail(409, 'PRODUCT_UNAVAILABLE', `${product.name} đã ngừng kinh doanh.`)
    }
    const cart = cartOf(user.id)
    const next = (cart.get(product.id) ?? 0) + quantity!
    // Số lượng trong giỏ cộng thêm không vượt tồn kho (UC24 bước 2, TC-29).
    if (next > product.stock) return stockError(product.stock)
    cart.set(product.id, next)
    return HttpResponse.json(cartView(user.id))
  }),

  http.patch(api('/cart/items/:productId'), async ({ request, params }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    const productId = Number(params.productId)
    const cart = cartOf(user.id)
    if (!cart.has(productId)) return fail(404, 'NOT_FOUND', 'Sản phẩm không có trong giỏ.')
    const { quantity } = await readJson<{ quantity: number }>(request)
    if (!Number.isInteger(quantity) || quantity! < 1) {
      return fail(422, 'VALIDATION_ERROR', 'Số lượng phải từ 1.', { quantity: 'Tối thiểu 1' })
    }
    const product = findProduct(productId)!
    if (quantity! > product.stock) return stockError(product.stock)
    cart.set(productId, quantity!)
    return HttpResponse.json(cartView(user.id))
  }),

  http.delete(api('/cart/items/:productId'), ({ request, params }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    const cart = cartOf(user.id)
    if (!cart.delete(Number(params.productId))) {
      return fail(404, 'NOT_FOUND', 'Sản phẩm không có trong giỏ.')
    }
    return new HttpResponse(null, { status: 204 })
  }),

  // ───────── UC25, UC26 ─────────
  http.post(api('/orders'), async ({ request }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    await delay(300)

    // Gửi lặp cùng khóa chống trùng → trả về đơn đã tạo (UC25 luồng 3c, TC-34).
    const key = request.headers.get('Idempotency-Key')
    const existingId = key ? db.idempotency.get(`${user.id}:${key}`) : undefined
    if (existingId) {
      const order = db.orders.find((o) => o.id === existingId)!
      return HttpResponse.json(createdBody(order), { status: 201 })
    }

    const body = await readJson<CreateOrderRequest>(request)
    const details: Record<string, string> = {}
    if (!body.recipient_name?.trim()) details.recipient_name = 'Vui lòng nhập họ tên người nhận'
    if (!/^0\d{9,10}$/.test(body.phone ?? '')) details.phone = 'Số điện thoại không hợp lệ'
    if (!body.address?.trim()) details.address = 'Vui lòng nhập địa chỉ nhận hàng'
    if (!PAYMENT_METHODS.includes(body.payment_method!))
      details.payment_method = 'Chọn phương thức thanh toán'
    if (Object.keys(details).length) {
      return fail(422, 'VALIDATION_ERROR', 'Thông tin nhận hàng chưa hợp lệ.', details)
    }

    // Có items thì đặt thẳng các dòng đó và giữ nguyên giỏ (mua ngay, BS-45); không thì đặt cả giỏ.
    const direct = body.items
    if (
      direct &&
      (direct.length === 0 ||
        new Set(direct.map((i) => i.product_id)).size !== direct.length ||
        direct.some(
          (i) => !findProduct(i.product_id) || !Number.isInteger(i.quantity) || i.quantity < 1,
        ))
    ) {
      return fail(422, 'VALIDATION_ERROR', 'Sản phẩm cần đặt chưa hợp lệ.', {
        items: 'Không hợp lệ',
      })
    }
    const cart = cartOf(user.id)
    const wanted = direct
      ? direct.map((i): [number, number] => [i.product_id, i.quantity])
      : [...cart]
    if (wanted.length === 0) return fail(409, 'CART_EMPTY', 'Giỏ hàng đang trống.')

    // Kiểm tra lại tồn kho của mọi dòng; thiếu một dòng là hủy cả giao dịch (luồng 3b, TC-33).
    const shortages: Record<string, string> = {}
    for (const [productId, qty] of wanted) {
      const p = findProduct(productId)!
      if (p.status !== 'active') shortages[String(productId)] = `${p.name} đã ngừng kinh doanh`
      else if (p.stock < qty) shortages[String(productId)] = `${p.name} chỉ còn ${p.stock} sản phẩm`
    }
    if (Object.keys(shortages).length) {
      return fail(409, 'OUT_OF_STOCK', 'Một số sản phẩm không còn đủ hàng.', shortages)
    }

    const id = nextId('order')
    const code = orderCode(id)
    const items = wanted.map(([productId, quantity]) => {
      const p = findProduct(productId)!
      return {
        id: nextId('item'),
        product_id: p.id,
        product_name: p.name, // bản chụp tại thời điểm mua
        unit_price: p.price,
        quantity,
        review_id: null,
      }
    })
    const subtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0)
    const initial: OrderStatus =
      body.payment_method === 'cod' ? 'pending_confirmation' : 'pending_payment'
    const order: MockOrder = {
      id,
      code,
      user_id: user.id,
      created_at: nowIso(),
      status: initial,
      payment_method: body.payment_method!,
      shipping: {
        recipient_name: body.recipient_name!.trim(),
        phone: body.phone!,
        address: body.address!.trim(),
        note: body.note?.trim() || null,
      },
      items,
      subtotal,
      shipping_fee: SHIPPING_FEE,
      total: subtotal + SHIPPING_FEE,
      cancel_reason: null,
      refund: null,
      history: [
        {
          from_status: null,
          to_status: initial,
          actor: actorName(user),
          note: null,
          created_at: nowIso(),
        },
      ],
    }
    db.orders.push(order)
    db.payments.push({
      id: nextId('payment'),
      order_id: id,
      amount: order.total,
      status: 'pending',
    })
    for (const item of items) {
      moveStock(item.product_id, -item.quantity, 'order', actorName(user), { order_code: code })
    }
    if (!direct) cart.clear()
    if (key) db.idempotency.set(`${user.id}:${key}`, id)
    return HttpResponse.json(createdBody(order), { status: 201 })
  }),

  http.get(api('/mock-pay/:paymentId'), ({ request, params }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    const payment = db.payments.find((p) => p.id === Number(params.paymentId))
    const order = payment && myOrder(user.id, payment.order_id)
    if (!payment || !order) return fail(404, 'NOT_FOUND', 'Không tìm thấy giao dịch.')
    return HttpResponse.json<MockPayPageWire>({
      payment_id: payment.id,
      order_id: order.id,
      order_code: order.code,
      amount: payment.amount,
      payment_status: payment.status === 'refunded' ? 'refund_pending' : payment.status,
      order_status: order.status,
      qr_content: `ASPECTRA|${order.code}|${payment.amount}`,
    })
  }),

  http.post(api('/mock-pay/:paymentId'), async ({ request, params }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    const payment = db.payments.find((p) => p.id === Number(params.paymentId))
    const order = payment && myOrder(user.id, payment.order_id)
    if (!payment || !order) return fail(404, 'NOT_FOUND', 'Không tìm thấy giao dịch.')
    // Mỗi đơn tối đa một lần thanh toán thành công (NF-07, TC-37).
    if (payment.status !== 'pending' || order.status !== 'pending_payment') {
      return fail(409, 'PAYMENT_ALREADY_PROCESSED', 'Giao dịch này đã được xử lý.')
    }
    const { success } = await readJson<MockPayRequest>(request)
    if (success) {
      payment.status = 'succeeded'
      changeStatus(order, 'pending_confirmation', actorName(user))
    } else {
      // Thanh toán thất bại: hủy đơn, hoàn tồn kho (UC26 luồng 7a, TC-36).
      changeStatus(order, 'cancelled', 'Hệ thống', 'Thanh toán không thành công')
      payment.status = 'failed'
    }
    return HttpResponse.json({
      order_id: order.id,
      order_code: order.code,
      order_status: order.status,
      payment_status: payment.status,
    })
  }),

  // ───────── UC27 ─────────
  http.get(api('/me/orders'), ({ request }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    const url = new URL(request.url)
    const invalidPage = pageError(url)
    if (invalidPage) return invalidPage
    const status = url.searchParams.get('status') as OrderStatus | null
    if (status && !ORDER_STATUSES.includes(status)) {
      return fail(422, 'VALIDATION_ERROR', 'Trạng thái không hợp lệ.', { status: 'Không hợp lệ' })
    }
    const list = db.orders
      .filter((o) => o.user_id === user.id && (!status || o.status === status))
      .sort((a, b) => b.id - a.id)
      .map(toOrderSummary)
    return HttpResponse.json(paginate(list, url))
  }),

  http.get(api('/me/orders/:id'), ({ request, params }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    const order = myOrder(user.id, Number(params.id))
    if (!order) return fail(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.')
    return HttpResponse.json(toOrderDetail(order))
  }),

  http.post(api('/me/orders/:id/cancel'), async ({ request, params }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    const order = myOrder(user.id, Number(params.id))
    if (!order) return fail(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.')
    // Đã xác nhận trở đi thì người mua không hủy được nữa (UC27 luồng 5a, TC-39).
    if (!BUYER_CANCELLABLE.includes(order.status)) {
      return fail(409, 'INVALID_TRANSITION', 'Đơn đã được xác nhận nên không thể hủy.')
    }
    const { reason } = await readJson<CancelOrderRequest>(request)
    if (!reason?.trim())
      return fail(422, 'VALIDATION_ERROR', 'Vui lòng nhập lý do hủy.', { reason: 'Bắt buộc' })
    changeStatus(order, 'cancelled', actorName(user), reason.trim())
    return HttpResponse.json(toOrderDetail(order))
  }),

  // ───────── UC10 ─────────
  http.post(api('/order-items/:id/review'), async ({ request, params }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    const itemId = Number(params.id)
    const order = db.orders.find((o) => o.items.some((i) => i.id === itemId))
    if (!order) return fail(404, 'NOT_FOUND', 'Không tìm thấy dòng đơn.')
    if (order.user_id !== user.id)
      return fail(403, 'FORBIDDEN', 'Dòng đơn không thuộc tài khoản của bạn.')
    const item = order.items.find((i) => i.id === itemId)!
    if (order.status !== 'delivered') {
      return fail(409, 'ORDER_NOT_DELIVERED', 'Bạn chỉ có thể đánh giá sau khi đã nhận hàng.')
    }
    if (item.review_id !== null)
      return fail(409, 'ALREADY_REVIEWED', 'Bạn đã đánh giá sản phẩm này.')
    const { star, content } = await readJson<WriteReviewRequest>(request)
    const details: Record<string, string> = {}
    if (!Number.isInteger(star) || star! < 1 || star! > 5) details.star = 'Chọn từ 1 đến 5 sao'
    if (!content?.trim() || content.length > REVIEW_MAX_LENGTH)
      details.content = 'Nội dung từ 1 đến 1.000 ký tự'
    if (Object.keys(details).length)
      return fail(422, 'VALIDATION_ERROR', 'Đánh giá chưa hợp lệ.', details)

    await delay(350)
    const analysis = fakeAnalyze(content!)
    const review = {
      id: nextId('review'),
      order_item_id: item.id,
      product_id: item.product_id,
      user_id: user.id,
      star: star!,
      content: content!.trim(),
      created_at: nowIso(),
      aspects: analysis.aspects,
      feedback: null,
    }
    db.userReviews.push(review)
    item.review_id = review.id
    // Nhãn dưới ngưỡng vào hàng đợi; bình luận vẫn hiển thị (Bảng 5.9 bước 7).
    const doubtful = review.aspects.filter((a) => a.below_tau)
    if (doubtful.length > 0) {
      enqueue(
        allReviews().find((r) => r.id === review.id)!,
        review.product_id,
        'label',
        doubtful.map((a) => ({ code: 'below_tau', aspect: a.aspect })),
        null,
      )
    }
    // Đề xuất BE-17: đánh giá như danh sách đánh giá, kết quả phân tích như POST /analyze.
    return HttpResponse.json<WriteReviewResponseWire>(
      {
        review: {
          id: review.id,
          star: review.star,
          content: review.content,
          posted_at: review.created_at.slice(0, 10),
          labels: review.aspects
            .filter((a) => !a.below_tau)
            .map((a) => ({ aspect_code: a.aspect, polarity: a.polarity })),
          source: 'user',
        },
        analysis: toAnalyzeWire(analysis),
      },
      { status: 201 },
    )
  }),

  http.put(api('/reviews/:id/aspect-feedback'), async ({ request, params }) => {
    const [user, denied] = authorize(request, BUYER)
    if (denied) return denied
    const review = db.userReviews.find((r) => r.id === Number(params.id))
    if (!review) return fail(404, 'NOT_FOUND', 'Không tìm thấy đánh giá.')
    if (review.user_id !== user.id)
      return fail(403, 'FORBIDDEN', 'Bạn không phải người viết đánh giá này.')
    // Bước xác nhận chỉ làm được một lần (UC10 luồng 5c, TC-49).
    if (review.feedback)
      return fail(409, 'FEEDBACK_EXISTS', 'Bạn đã xác nhận khía cạnh cho đánh giá này.')
    const { items = [] } = await readJson<AspectFeedbackRequest>(request)
    const details: Record<string, string> = {}
    for (const it of items) {
      if (!isAspectCode(it.aspect_code)) details[it.aspect_code] = 'Khía cạnh không hợp lệ'
      else if (it.polarity !== null && !POLARITIES.includes(it.polarity))
        details[it.aspect_code] = 'Cực không hợp lệ'
      // Không bỏ được khía cạnh mà mô hình không nhận ra (CHECK trên review_aspect_feedback).
      else if (it.polarity === null && !review.aspects.some((a) => a.aspect === it.aspect_code)) {
        details[it.aspect_code] = 'Không thể bỏ khía cạnh hệ thống không nhận ra'
      }
    }
    if (Object.keys(details).length)
      return fail(422, 'VALIDATION_ERROR', 'Phần xác nhận chưa hợp lệ.', details)
    review.feedback = items.map((it) => {
      const model = review.aspects.find((a) => a.aspect === it.aspect_code)
      return {
        ...it,
        model_polarity: model?.polarity ?? null,
        model_confidence: model?.confidence ?? null,
        differs_from_model: (model?.polarity ?? null) !== it.polarity,
      }
    })
    const edited = review.feedback.filter((f) => f.differs_from_model)
    if (edited.length > 0) {
      enqueue(
        allReviews().find((r) => r.id === review.id)!,
        review.product_id,
        'label',
        edited.map((f) => ({ code: 'author_correction', aspect: f.aspect_code })),
        null,
      )
    }
    return HttpResponse.json({ review_id: review.id, items: review.feedback })
  }),
]

/** Phản hồi 201 như `POST /orders` của backend (`CheckoutOut`). */
function createdBody(order: MockOrder): CheckoutOutWire {
  const payment = paymentOf(order)
  return {
    id: order.id,
    code: order.code,
    status: order.status,
    payment_method: order.payment_method,
    subtotal: order.subtotal,
    shipping_fee: order.shipping_fee,
    total: order.total,
    payment_id: payment.id,
    redirect_url: order.payment_method === 'mock_online' ? `/payment/${payment.id}` : null,
  }
}
