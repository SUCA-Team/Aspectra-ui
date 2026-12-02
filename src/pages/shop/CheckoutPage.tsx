import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { ApiError, createIdempotencyKey, useCartCount, useCreateOrder, useCurrentUser } from '@/api'
import { CheckoutSteps } from '@/components/shop/CheckoutSteps'
import { OrderTotals } from '@/components/shop/OrderTotals'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { Field } from '@/components/ui/Field'
import { PROVINCES } from '@/constants/address'
import { SHIPPING_FEE, type PaymentMethod } from '@/constants/orders'
import { parseDirectItems, useCheckoutLines } from '@/lib/checkout'

/**
 * MH-07 · Đặt hàng — UC25 (Bảng 5.52).
 * Thông tin người nhận, chọn COD hoặc thanh toán trực tuyến, tóm tắt đơn và phí giao.
 * - /checkout đặt cả giỏ; /checkout?buy=12:2 (mua ngay, đặt lại đơn) chỉ đặt các dòng đó và giữ nguyên
 *   giỏ hàng (BS-45).
 * - Khóa chống trùng (Idempotency-Key) tạo một lần khi vào trang, giữ nguyên khi bấm lại (NF-07).
 * - 409 OUT_OF_STOCK: đơn chưa được tạo; đưa về giỏ, đánh dấu dòng thiếu hàng (luồng 3b).
 * - 422: báo lỗi dưới từng trường, giữ nguyên dữ liệu đã nhập (luồng 3a).
 */

const schema = z.object({
  recipient_name: z.string().trim().min(1, 'Vui lòng nhập họ tên người nhận'),
  phone: z
    .string()
    .transform((v) => v.replace(/[\s.]/g, ''))
    .pipe(z.string().regex(/^0\d{9}$/, 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.')),
  province: z.string().min(1, 'Chọn tỉnh, thành phố'),
  ward: z.string().trim().min(1, 'Vui lòng nhập phường, xã'),
  street: z.string().trim().min(1, 'Vui lòng nhập số nhà và tên đường.'),
  note: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
  payment_method: z.enum(['cod', 'mock_online']),
})
type FormInput = z.input<typeof schema>
type FormValues = z.output<typeof schema>

const METHODS: { value: PaymentMethod; title: string; desc: string }[] = [
  {
    value: 'cod',
    title: 'Thanh toán khi nhận hàng (COD)',
    desc: 'Trả tiền mặt cho người giao hàng khi nhận máy.',
  },
  {
    value: 'mock_online',
    title: 'Thanh toán trực tuyến',
    desc: 'Quét mã QR để thanh toán ngay sau khi đặt.',
  },
]

export default function CheckoutPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const buy = params.get('buy')
  const direct = useMemo(() => (buy === null ? null : parseDirectItems(buy)), [buy])
  const checkout = useCheckoutLines(direct)
  const cartCount = useCartCount()
  const { data: user } = useCurrentUser()
  const createOrder = useCreateOrder()
  const [idempotencyKey] = useState(createIdempotencyKey)
  const [shortage, setShortage] = useState<Record<string, string> | null>(null)

  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      recipient_name: '',
      phone: '',
      province: PROVINCES[0],
      ward: '',
      street: '',
      note: '',
      payment_method: 'cod',
    },
  })
  // Điền sẵn họ tên người nhận bằng tên tài khoản, nếu người mua chưa gõ gì.
  useEffect(() => {
    if (user && !form.getValues('recipient_name')) form.setValue('recipient_name', user.full_name)
  }, [user, form])
  const { errors } = form.formState
  const method = useWatch({ control: form.control, name: 'payment_method' })
  const errorCount = Object.keys(errors).length

  const onSubmit = form.handleSubmit((v) => {
    setShortage(null)
    createOrder.mutate(
      {
        idempotencyKey,
        body: {
          recipient_name: v.recipient_name,
          phone: v.phone,
          address: `${v.street}, ${v.ward}, ${v.province}`,
          note: v.note?.trim() || undefined,
          payment_method: v.payment_method,
          items: direct ?? undefined,
        },
      },
      {
        onSuccess: (order) => {
          // Thanh toán trực tuyến → trang thanh toán giả lập; COD → kết quả đặt hàng.
          if (order.redirect_url)
            void navigate(order.redirect_url, { replace: true, state: { direct: direct !== null } })
          else void navigate(`/checkout/result/${order.id}`, { replace: true })
        },
        onError: (error) => {
          if (!(error instanceof ApiError)) return
          if (error.code === 'OUT_OF_STOCK') setShortage(error.fieldErrors)
          else if (error.code === 'CART_EMPTY') void navigate('/cart', { replace: true })
          else if (error.code === 'VALIDATION_ERROR') {
            for (const [key, message] of Object.entries(error.fieldErrors)) {
              const field = key === 'address' ? 'street' : key
              if (field in schema.shape)
                form.setError(field as keyof FormInput, { type: 'server', message })
            }
          }
        },
      },
    )
  })

  if (checkout.error) {
    return (
      <div data-screen="MH-07" className="mt-4">
        <ErrorNote error={checkout.error} onRetry={checkout.refetch} />
      </div>
    )
  }
  if (!checkout.lines) {
    return <div data-screen="MH-07" className="blk mt-4 h-96 animate-pulse" aria-busy="true" />
  }

  const { lines } = checkout
  const blocked = lines.filter((l) => !l.available)
  // Đặt thẳng một máy thì quay về trang máy đó để chọn lại; còn lại về giỏ hàng.
  const only = direct?.length === 1 ? lines[0] : undefined
  const back = !direct
    ? { to: '/cart', text: 'Về giỏ hàng' }
    : only
      ? { to: `/products/${only.product.id}`, text: 'Về trang sản phẩm' }
      : { to: '/', text: 'Tiếp tục mua sắm' }

  // Vừa nhận 409 OUT_OF_STOCK thì giữ form và thông báo (trạng thái "hết hàng lúc đặt").
  if (lines.length === 0 || (blocked.length > 0 && !shortage)) {
    const empty = lines.length === 0
    return (
      <div data-screen="MH-07" className="flex flex-col gap-4">
        <CheckoutSteps current={2} direct={direct !== null} />
        <div className="blk flex flex-col items-center gap-3 px-6 py-12 text-center">
          <h1 className="h1">
            {empty
              ? direct
                ? 'Chưa chọn sản phẩm để đặt'
                : 'Giỏ hàng đang trống'
              : direct
                ? 'Không đặt được sản phẩm này'
                : 'Giỏ hàng có sản phẩm không đặt được'}
          </h1>
          <p className="m-0 text-ink-2">
            {empty
              ? direct
                ? 'Chọn lại sản phẩm rồi bấm Mua ngay.'
                : 'Thêm sản phẩm vào giỏ trước khi đặt hàng.'
              : direct
                ? `${blocked.map((l) => l.problem).join('; ')}.`
                : 'Xóa hoặc giảm số lượng các dòng được đánh dấu trong giỏ rồi quay lại.'}
          </p>
          <Link to={empty ? '/' : back.to} className="btn btn-pri">
            {empty ? 'Tiếp tục mua sắm' : back.text}
          </Link>
        </div>
      </div>
    )
  }

  const generalError =
    createOrder.error &&
    !(
      createOrder.error instanceof ApiError &&
      ['OUT_OF_STOCK', 'VALIDATION_ERROR', 'CART_EMPTY'].includes(createOrder.error.code)
    )
  const count = lines.reduce((s, l) => s + l.quantity, 0)

  return (
    <div data-screen="MH-07" className="flex flex-col pb-4">
      <CheckoutSteps current={2} direct={direct !== null} />
      <h1 className="h1 my-3">Thông tin đặt hàng</h1>

      {shortage && (
        <div role="alert" className="note err mb-3 flex-wrap items-center justify-between">
          <span>
            <b>
              {(createOrder.error?.message || 'Một số sản phẩm không còn đủ hàng').replace(
                /\.$/,
                '',
              )}
              .
            </b>{' '}
            Đơn chưa được tạo và bạn chưa bị trừ tiền.
          </span>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() =>
              void navigate(back.to, direct ? undefined : { state: { outOfStock: true } })
            }
          >
            {direct ? back.text : 'Về giỏ hàng để chỉnh sửa'}
          </button>
        </div>
      )}
      {errorCount > 0 && (
        <div role="alert" className="note err mb-3">
          <span>
            <b>Kiểm tra lại {errorCount} thông tin được đánh dấu</b> trước khi đặt hàng.
          </span>
        </div>
      )}
      {generalError && (
        <div className="mb-3">
          <ErrorNote error={createOrder.error} />
        </div>
      )}

      <form
        noValidate
        onSubmit={onSubmit}
        className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]"
      >
        <div className="flex flex-col gap-3">
          <section className="blk flex flex-col gap-3.5" aria-labelledby="h-recipient">
            <h2 id="h-recipient" className="h3">
              1. Người nhận hàng
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Họ và tên" required error={errors.recipient_name?.message}>
                {(a11y) => (
                  <input
                    {...a11y}
                    {...form.register('recipient_name')}
                    autoComplete="name"
                    className={`inp ${errors.recipient_name ? 'err' : ''}`}
                  />
                )}
              </Field>
              <Field label="Số điện thoại" required error={errors.phone?.message}>
                {(a11y) => (
                  <input
                    {...a11y}
                    {...form.register('phone')}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0901 234 567"
                    className={`inp ${errors.phone ? 'err' : ''}`}
                  />
                )}
              </Field>
            </div>
          </section>

          <section className="blk flex flex-col gap-3.5" aria-labelledby="h-address">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="h-address" className="h3">
                2. Địa chỉ nhận hàng
              </h2>
              <span className="text-xs text-muted">
                Theo địa giới hành chính 2 cấp, áp dụng từ 01/07/2025
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tỉnh / Thành phố" required error={errors.province?.message}>
                {(a11y) => (
                  <select {...a11y} {...form.register('province')} className="inp">
                    {PROVINCES.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Phường / Xã" required error={errors.ward?.message}>
                {(a11y) => (
                  <input
                    {...a11y}
                    {...form.register('ward')}
                    placeholder="Ví dụ: Phường Bến Thành"
                    className={`inp ${errors.ward ? 'err' : ''}`}
                  />
                )}
              </Field>
              <Field
                label="Số nhà, tên đường"
                required
                error={errors.street?.message}
                className="sm:col-span-2"
              >
                {(a11y) => (
                  <input
                    {...a11y}
                    {...form.register('street')}
                    autoComplete="street-address"
                    placeholder="Ví dụ: 125 Lê Lợi"
                    className={`inp ${errors.street ? 'err' : ''}`}
                  />
                )}
              </Field>
              <Field
                label="Ghi chú cho đơn hàng"
                hint="(không bắt buộc)"
                error={errors.note?.message}
                className="sm:col-span-2"
              >
                {(a11y) => (
                  <textarea
                    {...a11y}
                    {...form.register('note')}
                    rows={2}
                    placeholder="Ví dụ: gọi trước khi giao, giao giờ hành chính"
                    className="inp min-h-16"
                  />
                )}
              </Field>
            </div>
          </section>

          <section className="blk flex flex-col gap-2.5" aria-labelledby="h-pay">
            <h2 id="h-pay" className="h3">
              3. Phương thức thanh toán
            </h2>
            <div role="radiogroup" aria-labelledby="h-pay" className="flex flex-col gap-2.5">
              {METHODS.map((m) => {
                const on = method === m.value
                return (
                  <label
                    key={m.value}
                    className={`flex cursor-pointer items-start gap-3 rounded-ctl px-3.5 py-3 ${
                      on
                        ? 'border-[1.5px] border-sun-strong bg-sun-soft'
                        : 'border border-line-strong bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      value={m.value}
                      {...form.register('payment_method')}
                      className="mt-1 size-4 accent-primary"
                    />
                    <span>
                      <b>{m.title}</b>
                      <br />
                      <span className="text-[13px] text-muted">{m.desc}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </section>
        </div>

        <OrderTotals
          title={`Đơn hàng (${count} sản phẩm)`}
          action={
            (!direct || only) && (
              <Link to={back.to} className="link text-[13px]">
                {direct ? 'Đổi số lượng' : 'Sửa giỏ hàng'}
              </Link>
            )
          }
          lines={lines.map((l) => ({
            key: l.product.id,
            productId: l.product.id,
            name: l.product.name,
            imageUrl: l.product.image_url,
            quantity: l.quantity,
            amount: l.line_total,
            warning:
              shortage?.[String(l.product.id)] || (shortage && !l.available)
                ? 'Vừa hết hàng'
                : undefined,
          }))}
          subtotal={checkout.subtotal}
          shippingFee={SHIPPING_FEE}
        >
          {direct && cartCount > 0 && (
            <p className="note info m-0">
              Đơn chỉ gồm sản phẩm ở trên. {cartCount} sản phẩm trong giỏ hàng vẫn giữ nguyên.
            </p>
          )}
          {shortage ? (
            <button type="button" className="btn btn-lg w-full" disabled>
              Không thể đặt hàng
            </button>
          ) : (
            <button
              type="submit"
              className="btn btn-sun btn-lg w-full"
              disabled={createOrder.isPending}
            >
              {createOrder.isPending
                ? 'Đang đặt hàng…'
                : method === 'mock_online'
                  ? 'Đặt hàng và thanh toán'
                  : 'Xác nhận đặt hàng'}
            </button>
          )}
          <p className="m-0 text-center text-xs text-muted">
            Bấm đặt hàng là bạn đồng ý với{' '}
            <Link to="/terms" className="link">
              Điều khoản sử dụng
            </Link>{' '}
            và{' '}
            <Link to="/terms#bao-mat" className="link">
              Chính sách bảo mật
            </Link>{' '}
            của Aspectra.
          </p>
        </OrderTotals>
      </form>
    </div>
  )
}
