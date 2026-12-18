/**
 * Logic đơn hàng và tồn kho dùng chung của mock — tương ứng OrderService / InventoryService trong
 * báo cáo (mục 5.3.4: chỉ OrderService đổi trạng thái đơn, chỉ InventoryService đổi tồn kho).
 */
import type { OrderDetailWire, OrderSummaryWire } from '@/api/wire'
import type { OrderStatus, StockReason } from '@/constants/orders'
import { db, nextId, nowIso, type MockOrder, type MockPayment } from './db'
import type { MockUser } from './data/users'

export function paymentOf(order: MockOrder): MockPayment {
  return db.payments.find((p) => p.order_id === order.id)!
}

/** Ghi một dòng biến động tồn kho có lý do và người thực hiện (inventory_movements). */
export function moveStock(
  productId: number,
  delta: number,
  reason: StockReason,
  actor: string | null,
  extra: { note?: string; order_code?: string } = {},
) {
  const product = db.products.find((p) => p.id === productId)!
  product.stock += delta
  const list = db.stockMovements.get(productId) ?? []
  list.unshift({
    id: nextId('movement'),
    reason,
    quantity: delta,
    note: extra.note ?? null,
    actor,
    order_code: extra.order_code ?? null,
    created_at: nowIso(),
  })
  db.stockMovements.set(productId, list)
}

/** Mọi nhánh đi vào trạng thái đã hủy đều hoàn tồn kho (Hình 5.23). */
function restoreStock(order: MockOrder, actor: string) {
  for (const item of order.items) {
    moveStock(item.product_id, item.quantity, 'order_cancel', actor, { order_code: order.code })
  }
}

/**
 * Đổi trạng thái đơn và ghi lịch sử kèm người thực hiện. Không kiểm tra bước chuyển — nơi gọi
 * kiểm tra theo vai trò (người mua: BUYER_CANCELLABLE; nhân viên: STAFF_NEXT_STATUS).
 */
export function changeStatus(order: MockOrder, to: OrderStatus, actor: string, note?: string) {
  const from = order.status
  order.status = to
  order.history.push({
    from_status: from,
    to_status: to,
    actor,
    note: note ?? null,
    created_at: nowIso(),
  })

  const payment = paymentOf(order)
  if (to === 'cancelled') {
    order.cancel_reason = note ?? null
    restoreStock(order, actor)
    // Đã thanh toán trực tuyến rồi bị hủy → chỉ đánh dấu cần hoàn tiền (thanh toán là giả lập).
    if (payment.status === 'succeeded') payment.status = 'refund_pending'
    else if (payment.status === 'pending') payment.status = 'failed'
  }
  // COD: khi đơn sang đã giao, ghi nhận đã thu tiền (UC28 bước 5).
  if (to === 'delivered' && order.payment_method === 'cod') payment.status = 'succeeded'
}

/**
 * Nhân viên đánh dấu đã hoàn tiền sau khi hoàn cho khách (UC28 luồng 3b): thanh toán sang
 * refunded, ghi người thực hiện và ghi chú; trạng thái đơn giữ nguyên nên không thêm dòng vào
 * order_status_history (CHECK trước ≠ sau, Bảng 5.45).
 * Thanh toán là giả lập nên không có lệnh hoàn tiền nào được gửi đi (QT-06).
 */
export function markRefunded(order: MockOrder, actor: string, note?: string) {
  paymentOf(order).status = 'refunded'
  order.refund = { actor, note: note ?? null, refunded_at: nowIso() }
}

export function orderCode(id: number) {
  const d = new Date()
  const yymmdd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `AS-${yymmdd}-${String(id).padStart(4, '0')}`
}

/**
 * Đơn tóm tắt như `GET /me/orders` của backend: `item_count` là tổng số máy. Thêm
 * `first_item_name`, `line_count` (đề xuất BE-08).
 */
export function toOrderSummary(order: MockOrder): OrderSummaryWire {
  return {
    id: order.id,
    code: order.code,
    created_at: order.created_at,
    total: order.total,
    status: order.status,
    payment_method: order.payment_method,
    payment_status: paymentOf(order).status,
    item_count: order.items.reduce((sum, i) => sum + i.quantity, 0),
    first_item_name: order.items[0]?.product_name ?? '',
    line_count: order.items.length,
  }
}

/**
 * Chi tiết đơn như `GET /me/orders/{id}` của backend (thông tin nhận hàng nằm phẳng trên đơn). Thêm
 * ảnh và mã đánh giá của dòng, người thực hiện ở lịch sử (BE-07), thông tin hoàn tiền (BE-29).
 */
export function toOrderDetail(order: MockOrder): OrderDetailWire {
  return {
    ...toOrderSummary(order),
    subtotal: order.subtotal,
    shipping_fee: order.shipping_fee,
    recipient_name: order.shipping.recipient_name,
    phone: order.shipping.phone,
    address: order.shipping.address,
    note: order.shipping.note ?? null,
    cancel_reason: order.cancel_reason,
    payment_id: paymentOf(order).id,
    items: order.items.map((i) => ({
      id: i.id,
      product_id: i.product_id,
      product_name: i.product_name,
      unit_price: i.unit_price,
      quantity: i.quantity,
      line_total: i.unit_price * i.quantity,
      reviewed: i.review_id !== null,
      // Chỉ đơn đã giao mới mở quyền viết đánh giá, mỗi dòng một lần.
      can_review: order.status === 'delivered' && i.review_id === null,
      image_url: db.products.find((p) => p.id === i.product_id)?.image_url ?? null,
      review_id: i.review_id,
    })),
    history: order.history.map((h) => ({
      from_status: h.from_status,
      to_status: h.to_status,
      note: h.note ?? null,
      created_at: h.created_at,
      // Backend: người mua xem thấy "Cửa hàng" thay cho tên nhân viên; tự hủy thì là chính họ.
      actor_name: h.actor ?? 'Cửa hàng',
    })),
    refund: order.refund
      ? {
          actor_name: order.refund.actor,
          note: order.refund.note,
          refunded_at: order.refund.refunded_at,
        }
      : null,
  }
}

export const actorName = (user: MockUser) => user.full_name
