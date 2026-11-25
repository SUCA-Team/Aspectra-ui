import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, cartApi, cartKeys, useMyOrder, type OrderDetail } from '@/api'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/StatusBadge'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { formatVnd } from '@/lib/format'
import { NotFoundPage } from '@/pages/StatusPages'

/**
 * MH-09 · Kết quả đặt hàng — UC25, UC26 (Bảng 5.52).
 * Mã đơn, trạng thái đơn và thanh toán, tổng tiền, liên kết tới đơn hàng.
 * Trạng thái riêng: thanh toán thất bại, đơn đã hủy (UC26 luồng 7a) — cho đặt lại đơn.
 * Đơn còn chờ thanh toán (người mua rời trang thanh toán, luồng 7b) → nút thanh toán tiếp.
 */
export default function OrderResultPage() {
  const orderId = Number(useParams().orderId)
  const order = useMyOrder(orderId)

  if (order.isError) {
    if (order.error instanceof ApiError && order.error.status === 404) return <NotFoundPage />
    return (
      <div data-screen="MH-09" className="mt-4">
        <ErrorNote error={order.error} onRetry={() => void order.refetch()} />
      </div>
    )
  }
  if (!order.data) {
    return <div data-screen="MH-09" className="blk mx-auto mt-6 h-96 max-w-[720px] animate-pulse" />
  }
  return <Result order={order.data} />
}

function Result({ order }: { order: OrderDetail }) {
  const failed = order.status === 'cancelled' && order.payment_status === 'failed'
  const waiting = order.status === 'pending_payment'

  const icon = failed ? '!' : waiting ? '…' : '✓'
  const iconTone = failed
    ? 'bg-neg-bg text-neg-fg'
    : waiting
      ? 'bg-warn-bg text-warn'
      : 'bg-pos-bg text-pos'
  const title = failed
    ? 'Thanh toán không thành công'
    : waiting
      ? 'Đơn đang chờ thanh toán'
      : order.status === 'cancelled'
        ? 'Đơn hàng đã hủy'
        : 'Đặt hàng thành công'
  const text = failed
    ? 'Giao dịch không hoàn tất nên đơn đã được hủy và bạn chưa bị trừ tiền. Bạn có thể đặt lại và chọn thanh toán khi nhận hàng.'
    : waiting
      ? 'Đơn đã được tạo nhưng chưa thanh toán. Bạn có thể thanh toán tiếp hoặc hủy đơn trong Đơn hàng của tôi.'
      : order.status === 'cancelled'
        ? 'Đơn này đã được hủy.'
        : 'Cảm ơn bạn đã mua sắm tại Aspectra. Chúng tôi sẽ xác nhận đơn trong thời gian sớm nhất; bạn theo dõi trạng thái ở Đơn hàng của tôi.'

  return (
    <div
      data-screen="MH-09"
      className="mx-auto flex max-w-[720px] flex-col items-center gap-4 pt-4 pb-10 text-center"
    >
      <span
        aria-hidden="true"
        className={`flex size-20 items-center justify-center rounded-full text-2xl font-bold ${iconTone}`}
      >
        {icon}
      </span>
      <h1 className="title-page">{title}</h1>
      <p className="m-0 max-w-[540px] text-[15px] text-ink-2">{text}</p>

      <dl className="mt-2.5 w-full rounded-blk border border-line bg-white px-7 py-2 text-left">
        <Row label="Mã đơn hàng">
          <strong>{order.code}</strong>
        </Row>
        <Row label="Trạng thái đơn">
          <OrderStatusBadge status={order.status} />
        </Row>
        <Row label="Thanh toán">
          <PaymentStatusBadge status={order.payment_status} method={order.payment_method} />
        </Row>
        <Row label="Tổng tiền" last>
          <strong className="price text-base">{formatVnd(order.total)}</strong>
        </Row>
      </dl>

      <div className="mt-2 flex flex-wrap justify-center gap-3">
        {failed ? (
          <>
            <ReorderButton order={order} />
            <Link to={`/account/orders/${order.id}`} className="btn btn-out btn-lg">
              Xem đơn đã hủy
            </Link>
          </>
        ) : waiting ? (
          <>
            <Link to={`/payment/${order.payment_id}`} className="btn btn-pri btn-lg">
              Thanh toán ngay
            </Link>
            <Link to={`/account/orders/${order.id}`} className="btn btn-out btn-lg">
              Xem đơn hàng
            </Link>
          </>
        ) : (
          <>
            <Link to={`/account/orders/${order.id}`} className="btn btn-pri btn-lg">
              Xem đơn hàng của tôi
            </Link>
            <Link to="/" className="btn btn-out btn-lg">
              Tiếp tục mua sắm
            </Link>
          </>
        )}
      </div>
    </div>
  )
}

function Row(props: { label: string; children: ReactNode; last?: boolean }) {
  return (
    <div
      className={`flex items-center justify-between gap-3 py-3.5 ${props.last ? 'text-base' : 'border-b border-line'}`}
    >
      <dt className="text-ink-2">{props.label}</dt>
      <dd className="m-0">{props.children}</dd>
    </div>
  )
}

/** Thêm lại các sản phẩm của đơn đã hủy vào giỏ rồi sang đặt hàng; thiếu hàng thì về giỏ. */
function ReorderButton({ order }: { order: OrderDetail }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)

  const reorder = async () => {
    setBusy(true)
    let ok = true
    for (const item of order.items) {
      try {
        await cartApi.add({ product_id: item.product_id, quantity: item.quantity })
      } catch {
        ok = false
      }
    }
    await queryClient.invalidateQueries({ queryKey: cartKeys.cart })
    void navigate(ok ? '/checkout' : '/cart')
  }

  return (
    <button
      type="button"
      className="btn btn-pri btn-lg"
      disabled={busy}
      onClick={() => void reorder()}
    >
      {busy ? 'Đang thêm lại vào giỏ…' : 'Đặt lại đơn hàng'}
    </button>
  )
}
