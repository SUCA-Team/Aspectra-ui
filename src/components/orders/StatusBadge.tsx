import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from '@/constants/orders'

const ORDER_TONE: Record<OrderStatus, string> = {
  pending_payment: 'bg-warn-bg text-warn-fg',
  pending_confirmation: 'bg-primary-soft text-primary-strong',
  confirmed: 'bg-primary-tint text-primary-strong',
  shipping: 'bg-primary-soft text-primary-strong',
  delivered: 'bg-pos-bg text-pos-fg',
  cancelled: 'bg-neu-bg text-neu-fg',
}

const PAYMENT_TONE: Record<PaymentStatus, string> = {
  pending: 'bg-neu-bg text-neu-fg',
  succeeded: 'bg-pos-bg text-pos-fg',
  failed: 'bg-neg-bg text-neg-fg',
  refund_pending: 'bg-warn-bg text-warn-fg',
  refunded: 'bg-neu-bg text-neu-fg',
}

const PAYMENT_SYMBOL: Partial<Record<PaymentStatus, string>> = {
  succeeded: '✓ ',
  failed: '! ',
  refund_pending: '! ',
}

const base =
  'inline-flex items-center rounded-full px-3 py-0.5 text-[13px] font-bold whitespace-nowrap'

/** Nhãn trạng thái đơn (order_status). */
export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`${base} ${ORDER_TONE[status]}`}>{ORDER_STATUS_LABELS[status]}</span>
}

/**
 * Nhãn trạng thái thanh toán. Đơn COD chưa thu tiền ghi "Thanh toán khi nhận hàng" thay vì
 * "Chưa thanh toán" cho đúng nghĩa với người mua. Có ký hiệu, không chỉ dựa vào màu.
 */
export function PaymentStatusBadge({
  status,
  method,
}: {
  status: PaymentStatus
  method?: PaymentMethod
}) {
  const label =
    status === 'pending' && method === 'cod'
      ? 'Thanh toán khi nhận hàng'
      : PAYMENT_STATUS_LABELS[status]
  return (
    <span className={`${base} ${PAYMENT_TONE[status]}`}>
      {PAYMENT_SYMBOL[status] ?? ''}
      {label}
    </span>
  )
}
