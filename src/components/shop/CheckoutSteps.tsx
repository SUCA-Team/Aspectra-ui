/** Thanh tiến trình chung của ba bước mua hàng (mục 5.3.8): giỏ hàng → đặt hàng → thanh toán. */
const STEPS = ['Giỏ hàng', 'Thông tin đặt hàng', 'Thanh toán'] as const

export function CheckoutSteps(props: {
  current: 1 | 2 | 3
  /** Mua ngay, đặt lại đơn: không đi qua giỏ hàng. */
  direct?: boolean
}) {
  const { current } = props
  return (
    <ol aria-label="Các bước mua hàng" className="steps m-0 flex-wrap justify-center p-0 pt-4 pb-1">
      {STEPS.map((step, i) => {
        const n = i + 1
        const label = i === 0 && props.direct ? 'Chọn sản phẩm' : step
        const state = n < current ? 'done' : n === current ? 'cur' : ''
        return (
          <li key={label} className="contents">
            {i > 0 && <span aria-hidden="true" className={`ln ${n <= current ? 'done' : ''}`} />}
            <span className={`s ${state}`} aria-current={n === current ? 'step' : undefined}>
              <span className="n">{n < current ? '✓' : n}</span>
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
