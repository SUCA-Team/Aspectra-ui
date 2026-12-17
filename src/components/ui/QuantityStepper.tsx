/** Bộ chọn số lượng − n + (MH-02, MH-06). Không cho vượt [min, max]. */
export function QuantityStepper(props: {
  value: number
  min?: number
  max: number
  onChange: (value: number) => void
  disabled?: boolean
  label?: string
}) {
  const min = props.min ?? 1
  const btn =
    'flex w-ctl items-center justify-center border-0 bg-white text-lg cursor-pointer disabled:cursor-not-allowed disabled:text-disabled md:w-9'
  return (
    <div
      role="group"
      aria-label={props.label ?? 'Số lượng'}
      className="inline-flex h-[calc(var(--spacing-ctl)+2px)] items-stretch overflow-hidden rounded-ctl border border-line-strong md:h-9"
    >
      <button
        type="button"
        aria-label="Giảm"
        className={btn}
        disabled={props.disabled || props.value <= min}
        onClick={() => props.onChange(props.value - 1)}
      >
        −
      </button>
      <span
        aria-live="polite"
        className="flex min-w-10 items-center justify-center border-x border-line-strong font-semibold"
      >
        {props.value}
      </span>
      <button
        type="button"
        aria-label="Tăng"
        className={btn}
        disabled={props.disabled || props.value >= props.max}
        onClick={() => props.onChange(props.value + 1)}
      >
        +
      </button>
    </div>
  )
}
