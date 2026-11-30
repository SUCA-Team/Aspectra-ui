import type { ReactNode } from 'react'
import { PhoneArt } from '@/components/product/PhoneArt'
import { formatVnd } from '@/lib/format'

export interface OrderLineView {
  key: string | number
  productId: number
  name: string
  imageUrl?: string | null
  quantity: number
  amount: number
  /** Ví dụ "Vừa hết hàng". */
  warning?: string
}

/**
 * Tóm tắt đơn ở cột phải (MH-07, MH-08): các dòng, tạm tính, phí giao, tổng thanh toán.
 * `children` là nút hành động đặt ở cuối khối.
 */
export function OrderTotals(props: {
  title: ReactNode
  action?: ReactNode
  lines: OrderLineView[]
  subtotal: number
  shippingFee: number
  children?: ReactNode
}) {
  return (
    <aside className="blk flex flex-col gap-3 md:sticky md:top-32">
      <div className="flex items-center justify-between gap-2">
        <h2 className="h3">{props.title}</h2>
        {props.action}
      </div>
      {props.lines.map((l) => (
        <div key={l.key} className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-2.5">
          <span className="flex h-[52px] items-center justify-center rounded-md bg-page">
            <PhoneArt productId={l.productId} name={l.name} imageUrl={l.imageUrl} height={44} />
          </span>
          <span className="text-[13px] leading-[1.35]">
            {l.name}
            <br />
            <span className="text-muted">Số lượng: {l.quantity}</span>
            {l.warning && (
              <>
                <br />
                <b className="text-neg-fg">{l.warning}</b>
              </>
            )}
          </span>
          <span className="price text-[13px]">{formatVnd(l.amount)}</span>
        </div>
      ))}
      <hr className="m-0 h-px border-0 bg-line" />
      <dl className="m-0 grid grid-cols-[1fr_auto] gap-1.5 text-[13px]">
        <dt className="text-muted">Tạm tính</dt>
        <dd className="m-0 whitespace-nowrap">{formatVnd(props.subtotal)}</dd>
        <dt className="text-muted">Phí giao hàng</dt>
        <dd className="m-0 whitespace-nowrap">{formatVnd(props.shippingFee)}</dd>
      </dl>
      <hr className="m-0 h-px border-0 bg-line" />
      <div className="flex items-baseline justify-between">
        <b>Tổng thanh toán</b>
        <span className="price text-xl">{formatVnd(props.subtotal + props.shippingFee)}</span>
      </div>
      <span className="-mt-2 text-right text-xs text-muted">Đã gồm VAT</span>
      {props.children}
    </aside>
  )
}
