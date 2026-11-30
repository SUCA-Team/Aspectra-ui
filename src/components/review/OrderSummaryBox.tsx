import { ApiError, useReviewOrderSummary } from '@/api'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/StatusBadge'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { formatDate, formatVnd } from '@/lib/format'

/** Tóm tắt đơn: mã đơn, trạng thái, ngày giao, thanh toán, sản phẩm — không có thông tin nhận hàng. */
export function OrderSummaryBox({ reviewId }: { reviewId: number }) {
  const summary = useReviewOrderSummary(reviewId)
  if (summary.isError) {
    return summary.error instanceof ApiError && summary.error.status === 404 ? (
      <p className="m-0 text-sm text-muted">Đánh giá này không gắn với đơn hàng.</p>
    ) : (
      <ErrorNote error={summary.error} />
    )
  }
  if (!summary.data) return <div className="h-16 animate-pulse rounded-ctl bg-page" />
  const s = summary.data
  return (
    <dl className="m-0 grid gap-x-4 gap-y-1.5 rounded-ctl bg-page-staff px-4 py-3 text-sm sm:grid-cols-[max-content_1fr]">
      <dt className="text-muted">Mã đơn</dt>
      <dd className="m-0 font-bold">{s.order_code}</dd>
      <dt className="text-muted">Trạng thái</dt>
      <dd className="m-0">
        <OrderStatusBadge status={s.order_status} />
      </dd>
      <dt className="text-muted">Ngày giao</dt>
      <dd className="m-0">{s.delivered_at ? formatDate(s.delivered_at) : 'Chưa giao'}</dd>
      <dt className="text-muted">Thanh toán</dt>
      <dd className="m-0">
        <PaymentStatusBadge status={s.payment_status} />
      </dd>
      <dt className="text-muted">Sản phẩm</dt>
      <dd className="m-0">
        {s.product.name} · {s.product.quantity} × {formatVnd(s.product.unit_price)}
      </dd>
    </dl>
  )
}
