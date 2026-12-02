import { BACKEND } from '@/config/backend'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  ApiError,
  describeError,
  useMarkRefunded,
  useStaffOrder,
  useUpdateOrderStatus,
  type OrderDetail,
} from '@/api'
import { CancelOrderDialog } from '@/components/orders/CancelOrderDialog'
import { OrderTimeline } from '@/components/orders/OrderTimeline'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/StatusBadge'
import { ErrorNote } from '@/components/ui/ErrorNote'
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  STAFF_CANCELLABLE,
  STAFF_NEXT_STATUS,
  type OrderStatus,
} from '@/constants/orders'
import { formatDate, formatDateTime, formatDayTime, formatVnd } from '@/lib/format'
import { NotFoundPage } from '@/pages/StatusPages'

/**
 * MH-13 · Bán hàng: chi tiết đơn — UC28 (Bảng 5.52).
 * Thông tin nhận hàng, dòng đơn, thanh toán, lịch sử; chỉ hiện nút bước tiếp theo hợp lệ
 * (STAFF_NEXT_STATUS, không nhảy cóc); hủy đơn bắt buộc nhập lý do; đơn COD ghi nhận đã thu tiền
 * khi giao; hủy đơn đã thanh toán → cần hoàn tiền; đánh dấu đã hoàn tiền kèm ghi chú (luồng 3b).
 * Trạng thái riêng: đơn COD; đơn vừa được người khác cập nhật (409 INVALID_TRANSITION).
 */

const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  confirmed: 'Xác nhận đơn',
  shipping: 'Chuyển sang đang giao',
  delivered: 'Cập nhật đã giao',
}

export default function OrderDetailPage() {
  const orderId = Number(useParams().orderId)
  const order = useStaffOrder(orderId)

  if (order.isError) {
    if (order.error instanceof ApiError && order.error.status === 404) return <NotFoundPage />
    return (
      <div data-screen="MH-13">
        <ErrorNote error={order.error} onRetry={() => void order.refetch()} />
      </div>
    )
  }
  if (!order.data) {
    return <div data-screen="MH-13" className="blk h-96 animate-pulse" aria-busy="true" />
  }
  return <StaffOrderView order={order.data} onReload={() => void order.refetch()} />
}

function StaffOrderView({ order, onReload }: { order: OrderDetail; onReload: () => void }) {
  const update = useUpdateOrderStatus(order.id)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [conflict, setConflict] = useState(false)
  const next = STAFF_NEXT_STATUS[order.status]
  const canCancel = STAFF_CANCELLABLE.includes(order.status)
  const cod = order.payment_method === 'cod'

  const hint: Partial<Record<OrderStatus, string>> = {
    confirmed: 'Kiểm tra thông tin nhận hàng và thanh toán trước khi xác nhận',
    shipping: 'Sau khi bàn giao cho đơn vị vận chuyển',
    delivered: cod
      ? 'Hệ thống sẽ ghi nhận đã thu tiền COD'
      : 'Người mua sẽ được mở quyền viết đánh giá',
  }

  const onError = (e: unknown) => {
    if (e instanceof ApiError && e.code === 'INVALID_TRANSITION') setConflict(true)
  }
  const advance = () => {
    if (!next) return
    setConflict(false)
    update.mutate({ to_status: next }, { onError })
  }
  const cancel = (reason: string) => {
    setConflict(false)
    update.mutate(
      { to_status: 'cancelled', note: reason },
      { onSuccess: () => setCancelOpen(false), onError },
    )
  }

  const otherError =
    update.error &&
    !(update.error instanceof ApiError && update.error.code === 'INVALID_TRANSITION')

  return (
    <div data-screen="MH-13" className="flex flex-col gap-5.5">
      <Link to="/sales/orders" className="link self-start text-sm">
        ← Danh sách đơn
      </Link>
      {conflict && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-blk border border-warn bg-warn-bg px-5 py-4 text-warn-fg"
        >
          <span>
            <strong>Đơn này vừa được cập nhật bởi người khác.</strong> Hiện đơn ở trạng thái{' '}
            {ORDER_STATUS_LABELS[order.status]}. Thao tác của bạn chưa được áp dụng.
          </span>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              setConflict(false)
              onReload()
            }}
          >
            Tải lại đơn
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="title-page">Đơn {order.code}</h1>
          <p className="m-0 text-ink-2">
            Đặt lúc {formatDateTime(order.created_at)} ·{' '}
            {PAYMENT_METHOD_LABELS[order.payment_method]}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="flex flex-wrap items-start gap-5.5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5.5">
          <section aria-labelledby="h-next" className="blk flex flex-col gap-4.5 p-6">
            <h2 id="h-next" className="h2">
              Xử lý đơn
            </h2>
            <OrderTimeline order={order} />
            {next && !cancelOpen && (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  className="btn btn-pri btn-lg"
                  disabled={update.isPending}
                  onClick={advance}
                >
                  {NEXT_LABEL[next]}
                </button>
                {canCancel && (
                  <button
                    type="button"
                    className="btn btn-danger btn-lg"
                    onClick={() => {
                      update.reset()
                      setCancelOpen(true)
                    }}
                  >
                    Hủy đơn
                  </button>
                )}
                <span className="text-sm text-muted">{hint[next]}</span>
              </div>
            )}
            {cancelOpen && canCancel && (
              <CancelOrderDialog
                code={order.code}
                reasons={[]}
                reasonHint="người mua sẽ thấy lý do này"
                placeholder="Ví dụ: người mua yêu cầu hủy qua điện thoại"
                description={
                  order.payment_status === 'succeeded'
                    ? 'Đơn đã thanh toán trực tuyến: hệ thống sẽ đánh dấu cần hoàn tiền, hoàn tồn kho và thông báo cho người mua.'
                    : 'Tồn kho sẽ được hoàn lại và người mua nhận thông báo.'
                }
                confirmLabel="Xác nhận hủy đơn"
                cancelLabel="Không hủy"
                pending={update.isPending}
                onConfirm={cancel}
                onClose={() => setCancelOpen(false)}
              />
            )}
            {order.status === 'delivered' && (
              <p className="m-0 rounded-ctl bg-pos-bg px-4 py-3.5 font-bold text-pos-fg">
                ✓ Đơn đã giao{cod ? ' và đã thu tiền' : ''}. Người mua đã được mở quyền viết đánh
                giá cho {order.items.length} sản phẩm.
              </p>
            )}
            {order.status === 'cancelled' && (
              <p className="m-0 rounded-ctl bg-neu-bg px-4 py-3.5 font-bold text-neu-fg">
                Đơn đã hủy.{order.cancel_reason && ` Lý do: “${order.cancel_reason}”.`} Tồn kho đã
                được hoàn lại.
              </p>
            )}
            {otherError && <ErrorNote error={update.error} />}
          </section>

          <section aria-labelledby="h-lines" className="blk p-6">
            <h2 id="h-lines" className="h2 mb-2">
              Sản phẩm
            </h2>
            {order.items.map((i) => (
              <div key={i.id} className="flex justify-between gap-3 border-t border-line py-3">
                <span>
                  {i.product_name} × {i.quantity}
                </span>
                <strong className="whitespace-nowrap">{formatVnd(i.line_total)}</strong>
              </div>
            ))}
            <div className="flex justify-between gap-3 border-t border-line py-3 text-ink-2">
              <span>Phí giao hàng</span>
              <span>{formatVnd(order.shipping_fee)}</span>
            </div>
            <div className="flex justify-between gap-3 border-t border-line-strong pt-3 text-lg">
              <strong>Thành tiền</strong>
              <strong className="price">{formatVnd(order.total)}</strong>
            </div>
          </section>
        </div>

        <div className="flex w-full flex-[1_1_300px] flex-col gap-5.5 md:max-w-[400px]">
          <section aria-labelledby="h-ship" className="blk flex flex-col gap-1 p-6">
            <h2 id="h-ship" className="h2 mb-2">
              Thông tin nhận hàng
            </h2>
            <strong>{order.shipping.recipient_name}</strong>
            <span>{order.shipping.phone}</span>
            <span className="text-ink-2">{order.shipping.address}</span>
            {order.shipping.note && (
              <span className="text-sm text-muted">Ghi chú: {order.shipping.note}</span>
            )}
          </section>

          <PaymentPanel order={order} />

          <section aria-labelledby="h-hist" className="blk p-6">
            <h2 id="h-hist" className="h2 mb-3">
              Lịch sử
            </h2>
            <ol className="m-0 flex list-none flex-col gap-3 p-0">
              {order.history.map((h, i) => (
                <li key={`${h.created_at}-${i}`} className="flex gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-2.5 flex-none rounded-full bg-primary"
                  />
                  <span className="flex flex-col">
                    <strong className="text-[15px]">
                      {h.from_status === null
                        ? 'Đặt hàng'
                        : h.from_status === 'pending_payment' &&
                            h.to_status === 'pending_confirmation'
                          ? 'Thanh toán thành công'
                          : ORDER_STATUS_LABELS[h.to_status]}
                    </strong>
                    <span className="text-sm text-muted">
                      {formatDayTime(h.created_at)}
                      {h.actor ? ` · ${h.actor}` : ''}
                      {h.note ? ` · ${h.note}` : ''}
                    </span>
                  </span>
                </li>
              ))}
              {order.refund && (
                <li className="flex gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-2.5 flex-none rounded-full bg-pos"
                  />
                  <span className="flex flex-col">
                    <strong className="text-[15px]">Đã hoàn tiền</strong>
                    <span className="text-sm text-muted">
                      {formatDayTime(order.refund.refunded_at)} · {order.refund.actor}
                      {order.refund.note ? ` · ${order.refund.note}` : ''}
                    </span>
                  </span>
                </li>
              )}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}

/** Thanh toán; đơn cần hoàn tiền có thao tác đánh dấu đã hoàn tiền kèm ghi chú (UC28 luồng 3b). */
function PaymentPanel({ order }: { order: OrderDetail }) {
  const mark = useMarkRefunded(order.id)
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [touched, setTouched] = useState(false)
  const needsRefund = order.payment_status === 'refund_pending'

  return (
    <section aria-labelledby="h-pay" className="blk flex flex-col gap-2 p-6">
      <h2 id="h-pay" className="h2 mb-1">
        Thanh toán
      </h2>
      <span>{PAYMENT_METHOD_LABELS[order.payment_method]}</span>
      <span className="self-start">
        <PaymentStatusBadge status={order.payment_status} method={order.payment_method} />
      </span>
      {needsRefund && (
        <span className="self-start rounded-md bg-neg-bg px-2.5 py-0.5 text-[13px] font-bold text-neg-fg">
          Cần hoàn tiền {formatVnd(order.total)}
        </span>
      )}
      {order.refund && (
        <p className="m-0 text-sm text-ink-2">
          Đã hoàn tiền ngày {formatDate(order.refund.refunded_at)} bởi {order.refund.actor}.
        </p>
      )}
      {needsRefund && !open && BACKEND.refund && (
        <button type="button" className="btn btn-out mt-1 self-start" onClick={() => setOpen(true)}>
          Đánh dấu đã hoàn tiền
        </button>
      )}
      {needsRefund && open && (
        <div className="mt-1 flex flex-col gap-2 rounded-ctl border border-line bg-page p-3">
          <label htmlFor="refund-note" className="text-[13px] font-bold">
            Ghi chú hoàn tiền (bắt buộc)
          </label>
          <textarea
            id="refund-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: đã chuyển khoản trả khách, mã giao dịch…"
            className={`inp min-h-16 ${touched && !note.trim() ? 'err' : ''}`}
          />
          {touched && !note.trim() && <span className="ferr">Nhập ghi chú về lần hoàn tiền.</span>}
          <p className="m-0 text-xs text-muted">
            Thanh toán là giả lập nên không có lệnh hoàn tiền nào được gửi đi; thao tác này chỉ khép
            lại khoản cần hoàn sau khi bạn đã hoàn cho khách.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-pri"
              disabled={mark.isPending}
              onClick={() => {
                setTouched(true)
                if (note.trim()) mark.mutate(note.trim(), { onSuccess: () => setOpen(false) })
              }}
            >
              Xác nhận đã hoàn tiền
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
              Hủy
            </button>
          </div>
          {mark.error && <p className="ferr m-0">{describeError(mark.error).message}</p>}
        </div>
      )}
    </section>
  )
}
