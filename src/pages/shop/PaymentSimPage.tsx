import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ApiError, useMockPayment, useMyOrder, useSubmitMockPayment } from '@/api'
import { CheckoutSteps } from '@/components/shop/CheckoutSteps'
import { MockQr } from '@/components/shop/MockQr'
import { OrderTotals } from '@/components/shop/OrderTotals'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { formatVnd } from '@/lib/format'
import { NotFoundPage } from '@/pages/StatusPages'

/**
 * MH-08 · Thanh toán giả lập — UC26 (Bảng 5.52).
 * Trang quét mã thông thường nhưng mang nhãn môi trường giả lập (ngoại lệ duy nhất ở mục 5.3.8),
 * mã QR minh họa, số tiền, nội dung chuyển khoản, tóm tắt đơn; hai nút Thanh toán thành công
 * (success = true) và Thanh toán thất bại (false). Giao dịch đã xử lý (409
 * PAYMENT_ALREADY_PROCESSED) → chuyển tới kết quả đặt hàng với trạng thái hiện tại.
 */
export default function PaymentSimPage() {
  const paymentId = Number(useParams().paymentId)
  // Trang đặt hàng báo đơn không đi qua giỏ; tải lại trang vẫn còn trong lịch sử trình duyệt.
  const direct = Boolean((useLocation().state as { direct?: boolean } | null)?.direct)
  const navigate = useNavigate()
  const payment = useMockPayment(paymentId)
  const order = useMyOrder(payment.data?.order_id ?? 0, Boolean(payment.data))
  const submit = useSubmitMockPayment(paymentId)

  if (payment.isError) {
    if (payment.error instanceof ApiError && payment.error.status === 404) return <NotFoundPage />
    return (
      <div data-screen="MH-08" className="mt-4">
        <ErrorNote error={payment.error} onRetry={() => void payment.refetch()} />
      </div>
    )
  }
  if (!payment.data) {
    return <div data-screen="MH-08" className="blk mt-4 h-96 animate-pulse" aria-busy="true" />
  }

  const p = payment.data
  const resultUrl = `/checkout/result/${p.order_id}`
  const pay = (success: boolean) =>
    submit.mutate(success, {
      onSuccess: () => void navigate(resultUrl, { replace: true }),
      onError: (e) => {
        if (e instanceof ApiError && e.code === 'PAYMENT_ALREADY_PROCESSED') {
          void navigate(resultUrl, { replace: true })
        }
      },
    })

  return (
    <div data-screen="MH-08" className="flex flex-col pb-4">
      <CheckoutSteps current={3} direct={direct} />
      <div className="mt-3 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="blk flex flex-col gap-4 p-5">
          <div className="note warn items-center">
            <span>
              <b>MÔI TRƯỜNG GIẢ LẬP.</b> Đây là cổng thanh toán mô phỏng: không có giao dịch thật và
              không trừ tiền.
            </span>
          </div>

          {p.status === 'pending' ? (
            <>
              <h1 className="h1">Thanh toán trực tuyến (giả lập)</h1>
              <div className="grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
                <div className="flex flex-col items-center gap-1.5 justify-self-start rounded-blk border border-line p-2.5">
                  <MockQr value={p.transfer_content} />
                  <span className="text-xs text-muted">Mã QR minh họa</span>
                </div>
                <dl className="m-0 grid grid-cols-[120px_minmax(0,1fr)] gap-x-3 gap-y-2 text-[13px]">
                  <dt className="text-muted">Mã đơn</dt>
                  <dd className="m-0 font-bold whitespace-nowrap">{p.order_code}</dd>
                  <dt className="text-muted">Số tiền</dt>
                  <dd className="price m-0 text-lg">{formatVnd(p.amount)}</dd>
                  <dt className="text-muted">Nội dung</dt>
                  <dd className="m-0 whitespace-nowrap">{p.transfer_content}</dd>
                </dl>
              </div>
              <hr className="m-0 h-px border-0 bg-line" />
              <div className="flex flex-col gap-2">
                <b className="text-[13px]">Chọn kết quả giao dịch giả lập</b>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    className="btn btn-pri btn-lg"
                    disabled={submit.isPending}
                    onClick={() => pay(true)}
                  >
                    ✓ Thanh toán thành công
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-lg"
                    disabled={submit.isPending}
                    onClick={() => pay(false)}
                  >
                    ✕ Thanh toán thất bại
                  </button>
                </div>
                <span className="text-xs text-muted">
                  Thành công: đơn chuyển sang Chờ xác nhận. Thất bại: đơn bị hủy, máy được trả lại
                  kho và bạn có thể đặt lại.
                </span>
                {submit.isError && <ErrorNote error={submit.error} />}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-start gap-3 py-3">
              <span
                aria-hidden="true"
                className={`flex size-11 items-center justify-center rounded-full text-[22px] font-bold ${
                  p.status === 'failed' ? 'bg-neg-bg text-neg-fg' : 'bg-pos-bg text-pos-fg'
                }`}
              >
                {p.status === 'failed' ? '!' : '✓'}
              </span>
              <h1 className="h1">
                {p.status === 'failed' ? (
                  <>Giao dịch cho đơn {p.order_code} không thành công</>
                ) : (
                  <>
                    Đơn <span className="whitespace-nowrap">{p.order_code}</span> đã được thanh toán
                  </>
                )}
              </h1>
              <p className="m-0 text-muted">
                {p.status === 'failed'
                  ? 'Đơn đã được hủy và bạn chưa bị trừ tiền.'
                  : 'Giao dịch giả lập cho đơn này đã hoàn tất. Bạn không cần thanh toán lại.'}
              </p>
              <Link to={`/account/orders/${p.order_id}`} className="btn btn-pri">
                Xem chi tiết đơn
              </Link>
            </div>
          )}
        </section>

        {order.data ? (
          <OrderTotals
            title={`Đơn ${order.data.code}`}
            lines={order.data.items.map((i) => ({
              key: i.id,
              productId: i.product_id,
              name: i.product_name,
              imageUrl: i.image_url,
              quantity: i.quantity,
              amount: i.line_total,
            }))}
            subtotal={order.data.subtotal}
            shippingFee={order.data.shipping_fee}
          />
        ) : (
          <div className="blk h-64 animate-pulse" aria-busy="true" />
        )}
      </div>
    </div>
  )
}
