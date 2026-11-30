import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import {
  ApiError,
  useCancelMyOrder,
  useMyOrder,
  useMyOrders,
  type OrderDetail,
  type OrderSummary,
} from '@/api'
import { CancelOrderDialog } from '@/components/orders/CancelOrderDialog'
import { OrderTimeline } from '@/components/orders/OrderTimeline'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/StatusBadge'
import { PhoneArt } from '@/components/product/PhoneArt'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { Pagination } from '@/components/ui/Pagination'
import {
  BUYER_CANCELLABLE,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type OrderStatus,
} from '@/constants/orders'
import { formatDate, formatDateTime, formatVnd } from '@/lib/format'

/**
 * MH-10 · Đơn hàng của tôi — UC27 (Bảng 5.52).
 * Danh sách đơn lọc theo trạng thái (đủ 6 giá trị order_status); chi tiết đơn với dòng thời gian;
 * nút Hủy đơn có bước xác nhận và bắt buộc lý do, chỉ hiện khi đơn còn chờ thanh toán hoặc chờ xác
 * nhận (BUYER_CANCELLABLE); nút Viết đánh giá từng dòng khi đơn đã giao.
 * Trạng thái riêng: đơn không còn hủy được (409 INVALID_TRANSITION), đơn đã hủy kèm lý do, dòng đã
 * đánh giá.
 */

const PAGE_SIZE = 10
const CANCEL_REASONS = [
  'Đổi ý, không muốn mua nữa',
  'Muốn đổi địa chỉ hoặc số điện thoại nhận hàng',
  'Đặt nhầm sản phẩm hoặc số lượng',
]

export default function MyOrdersPage() {
  const params = useParams()
  const orderId = params.orderId ? Number(params.orderId) : null
  const navigate = useNavigate()
  const [search, setSearch] = useSearchParams()
  const statusParam = search.get('status')
  const status = ORDER_STATUSES.find((s) => s === statusParam)
  const page = Math.max(1, Number(search.get('page')) || 1)
  const list = useMyOrders({ status, page, size: PAGE_SIZE })
  const pending = useMyOrders({ status: 'pending_confirmation', size: 1 })

  // Chưa chọn đơn: mở đơn đầu tiên của danh sách trên màn hình rộng.
  const firstId = list.data?.items[0]?.id
  useEffect(() => {
    if (orderId === null && firstId && window.matchMedia?.('(min-width: 768px)')?.matches) {
      void navigate(`/account/orders/${firstId}${location.search}`, { replace: true })
    }
  }, [orderId, firstId, navigate])

  const setFilter = (next: OrderStatus | undefined) =>
    setSearch(() => {
      const p = new URLSearchParams()
      if (next) p.set('status', next)
      return p
    })

  const tabs: [OrderStatus | undefined, string][] = [
    [undefined, 'Tất cả'],
    ...ORDER_STATUSES.map((s) => [s, ORDER_STATUS_LABELS[s]] as [OrderStatus, string]),
  ]

  return (
    <div data-screen="MH-10" className="flex flex-col gap-6 pt-4 pb-6">
      <div>
        <h1 className="title-page">Đơn hàng của tôi</h1>
        {pending.data && pending.data.total > 0 && (
          <p className="mt-1.5 mb-0 text-ink-2">{pending.data.total} đơn đang chờ xác nhận</p>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Lọc theo trạng thái"
        className="flex flex-wrap gap-1.5 self-start rounded-3xl border border-line bg-white p-1.5"
      >
        {tabs.map(([key, label]) => {
          const on = status === key
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setFilter(key)}
              className={`h-ctl cursor-pointer rounded-full border-0 px-4 text-sm ${
                on
                  ? 'bg-sun font-bold text-on-sun'
                  : 'bg-transparent font-semibold text-ink-2 hover:bg-sun-soft'
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-start gap-8">
        <section
          aria-label="Danh sách đơn"
          className={`w-full flex-[1_1_320px] flex-col gap-3 md:flex md:max-w-[400px] ${
            orderId ? 'hidden' : 'flex'
          }`}
        >
          {list.isError ? (
            <ErrorNote error={list.error} onRetry={() => void list.refetch()} />
          ) : !list.data ? (
            <div className="h-40 animate-pulse rounded-blk bg-white" aria-busy="true" />
          ) : list.data.items.length === 0 ? (
            <p className="m-0 rounded-blk border border-dashed border-line-strong p-7 text-center text-ink-2">
              {status ? 'Không có đơn nào ở trạng thái này.' : 'Bạn chưa có đơn hàng nào.'}
              {!status && (
                <>
                  <br />
                  <Link to="/" className="link">
                    Bắt đầu mua sắm
                  </Link>
                </>
              )}
            </p>
          ) : (
            <>
              {list.data.items.map((o) => (
                <OrderCard key={o.id} order={o} selected={o.id === orderId} />
              ))}
              <div className="flex justify-center pt-1">
                <Pagination
                  label="Phân trang đơn hàng"
                  page={list.data.page}
                  size={list.data.size}
                  total={list.data.total}
                  onPage={(n) =>
                    setSearch((prev) => {
                      const p = new URLSearchParams(prev)
                      p.set('page', String(n))
                      return p
                    })
                  }
                />
              </div>
            </>
          )}
        </section>

        {orderId !== null && <OrderDetailPanel orderId={orderId} />}
      </div>
    </div>
  )
}

function OrderCard({ order, selected }: { order: OrderSummary; selected: boolean }) {
  const [search] = useSearchParams()
  const qs = search.toString()
  return (
    <Link
      to={`/account/orders/${order.id}${qs ? `?${qs}` : ''}`}
      aria-current={selected ? 'true' : undefined}
      className={`flex flex-col gap-1 rounded-blk border-2 bg-white px-5 py-4 ${
        selected ? 'border-sun-strong bg-sun-soft' : 'border-line'
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <strong>{order.code}</strong>
        <OrderStatusBadge status={order.status} />
      </span>
      <span className="text-sm text-ink-2">
        {formatDate(order.created_at)} · {order.first_item_name}
        {order.item_count && order.item_count > 1
          ? ` và ${order.item_count - 1} sản phẩm khác`
          : ''}
      </span>
      <strong className="price text-[15px]">{formatVnd(order.total)}</strong>
    </Link>
  )
}

function OrderDetailPanel({ orderId }: { orderId: number }) {
  const order = useMyOrder(orderId)
  const [search] = useSearchParams()
  const backTo = `/account/orders${search.toString() ? `?${search}` : ''}`

  return (
    <section
      aria-labelledby="h-detail"
      className="flex min-w-0 flex-[999_1_520px] flex-col gap-6 rounded-blk border border-line bg-white p-5 md:p-10"
    >
      <Link to={backTo} className="link -mb-2 text-[13px] md:hidden">
        ← Tất cả đơn hàng
      </Link>
      {order.isError ? (
        order.error instanceof ApiError && order.error.status === 404 ? (
          <p className="m-0 text-ink-2">Không tìm thấy đơn hàng này.</p>
        ) : (
          <ErrorNote error={order.error} onRetry={() => void order.refetch()} />
        )
      ) : !order.data ? (
        <div className="h-80 animate-pulse rounded-ctl bg-page" aria-busy="true" />
      ) : (
        <OrderDetailView order={order.data} />
      )}
    </section>
  )
}

function OrderDetailView({ order }: { order: OrderDetail }) {
  const cancel = useCancelMyOrder(order.id)
  const [confirming, setConfirming] = useState(false)
  const canCancel = BUYER_CANCELLABLE.includes(order.status)
  const cancelEvent = order.history.find((h) => h.to_status === 'cancelled')
  const refused = cancel.error instanceof ApiError && cancel.error.code === 'INVALID_TRANSITION'

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="h-detail" className="h1">
            Đơn {order.code}
          </h2>
          <p className="mt-1 mb-0 text-ink-2">
            Đặt ngày {formatDate(order.created_at)} · {PAYMENT_METHOD_LABELS[order.payment_method]}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      {order.status !== 'pending_payment' && <OrderTimeline order={order} />}

      {order.status === 'pending_payment' && (
        <div className="note warn flex-wrap items-center justify-between">
          <span>Đơn đang chờ thanh toán trực tuyến. Bạn có thể thanh toán tiếp hoặc hủy đơn.</span>
          <Link to={`/payment/${order.payment_id}`} className="btn btn-sun btn-sm">
            Thanh toán ngay
          </Link>
        </div>
      )}
      {order.status === 'cancelled' && (
        <p className="m-0 rounded-blk bg-neu-bg px-4.5 py-3.5 text-neu-fg">
          Đơn đã hủy
          {cancelEvent ? ` lúc ${formatDateTime(cancelEvent.created_at)}` : ''}.
          {order.cancel_reason && (
            <>
              {' '}
              Lý do: <strong>{order.cancel_reason}</strong>.
            </>
          )}{' '}
          Sản phẩm đã được trả lại kho.
          {order.payment_status === 'refund_pending' &&
            ' Khoản bạn đã thanh toán đang chờ cửa hàng hoàn lại.'}
          {order.payment_status === 'refunded' &&
            ` Cửa hàng đã hoàn tiền${order.refund ? ` ngày ${formatDate(order.refund.refunded_at)}` : ''}.`}
        </p>
      )}
      {order.status === 'shipping' && (
        <p className="m-0 rounded-blk border border-line bg-page px-4.5 py-3.5 text-ink-2">
          Đơn đang được giao nên không thể hủy. Bạn có thể viết đánh giá sau khi nhận hàng.
        </p>
      )}
      {order.status === 'confirmed' && (
        <p className="m-0 rounded-blk border border-line bg-page px-4.5 py-3.5 text-ink-2">
          Đơn đã được xác nhận và đang chuẩn bị giao nên không còn hủy được.
        </p>
      )}

      <div className="flex flex-col">
        {order.items.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line py-4"
          >
            <span className="flex h-16 w-14 items-center justify-center rounded-ctl bg-page">
              <PhoneArt
                productId={item.product_id}
                name={item.product_name}
                imageUrl={item.image_url}
                height={52}
              />
            </span>
            <div className="min-w-0 flex-[1_1_200px]">
              <Link to={`/products/${item.product_id}`} className="text-[15px] font-bold">
                {item.product_name}
              </Link>
              <p className="m-0 text-sm text-ink-2">
                {item.quantity} × {formatVnd(item.unit_price)}
              </p>
            </div>
            {item.can_review && (
              <Link
                to={`/account/order-items/${item.id}/review?order=${order.id}`}
                className="btn btn-pri"
              >
                Viết đánh giá
              </Link>
            )}
            {item.review_id !== null && (
              <span className="flex flex-col items-end gap-0.5">
                <span className="font-bold text-pos-fg">✓ Đã đánh giá</span>
                <Link to={`/products/${item.product_id}#danh-gia`} className="link text-sm">
                  Xem trên trang sản phẩm
                </Link>
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap justify-between gap-5 border-t border-line-strong pt-5">
        <div>
          <p className="mt-0 mb-1 text-[13px] font-bold tracking-[0.1em] text-muted uppercase">
            Người nhận
          </p>
          <p className="m-0">
            {order.shipping.recipient_name} · {order.shipping.phone}
            <br />
            {order.shipping.address}
            {order.shipping.note && (
              <>
                <br />
                <span className="text-muted">Ghi chú: {order.shipping.note}</span>
              </>
            )}
          </p>
        </div>
        <dl className="m-0 grid min-w-[280px] grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 text-sm">
          <dt className="text-muted">Tạm tính</dt>
          <dd className="m-0 text-right whitespace-nowrap">{formatVnd(order.subtotal)}</dd>
          <dt className="text-muted">Phí giao hàng</dt>
          <dd className="m-0 text-right whitespace-nowrap">{formatVnd(order.shipping_fee)}</dd>
          <dt className="text-muted">Thanh toán</dt>
          <dd className="m-0 text-right">
            <PaymentStatusBadge status={order.payment_status} method={order.payment_method} />
          </dd>
          <dt className="border-t border-line pt-1.5 font-bold">Tổng tiền</dt>
          <dd className="price m-0 border-t border-line pt-1.5 text-right text-[15px]">
            {formatVnd(order.total)}
          </dd>
        </dl>
      </div>

      {canCancel && !confirming && (
        <div className="flex justify-end">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              cancel.reset()
              setConfirming(true)
            }}
          >
            Hủy đơn
          </button>
        </div>
      )}
      {confirming && canCancel && (
        <CancelOrderDialog
          code={order.code}
          description={
            order.payment_status === 'succeeded'
              ? 'Đơn chưa được xác nhận nên bạn có thể hủy. Bạn đã thanh toán trực tuyến; cửa hàng sẽ hoàn tiền cho bạn.'
              : 'Đơn chưa được xác nhận nên bạn có thể hủy.'
          }
          reasons={CANCEL_REASONS}
          pending={cancel.isPending}
          onClose={() => setConfirming(false)}
          onConfirm={(reason) =>
            cancel.mutate({ reason }, { onSettled: () => setConfirming(false) })
          }
        />
      )}
      {refused && (
        <div role="alert" className="note err flex-col gap-2">
          <b>Không thể hủy đơn {order.code}</b>
          <span>
            Đơn vừa được nhân viên xác nhận nên đang được chuẩn bị giao. Trạng thái mới đã được tải
            lại.
          </span>
        </div>
      )}
      {cancel.error && !refused && <ErrorNote error={cancel.error} />}
      {cancel.isSuccess && (
        <div role="status" className="note ok">
          Đã hủy đơn {order.code}.
        </div>
      )}
    </>
  )
}
