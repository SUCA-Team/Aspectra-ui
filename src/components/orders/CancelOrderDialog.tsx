import { useId, useState } from 'react'

/**
 * Bước xác nhận hủy đơn, bắt buộc nêu lý do (mục 5.3.8: "hủy đơn và từ chối bình luận bắt buộc
 * nêu lý do"). Dùng cho người mua (MH-10) và nhân viên bán hàng (MH-13).
 */
export function CancelOrderDialog(props: {
  code: string
  description: string
  /** Rỗng: chỉ ô nhập tự do. */
  reasons: string[]
  reasonHint?: string
  placeholder?: string
  confirmLabel?: string
  cancelLabel?: string
  pending: boolean
  onConfirm: (reason: string) => void
  onClose: () => void
}) {
  const titleId = useId()
  const [choice, setChoice] = useState<string | null>(null)
  const [other, setOther] = useState('')
  const [touched, setTouched] = useState(false)
  // Không có lý do soạn sẵn → chỉ một ô nhập tự do (MH-13).
  const freeTextOnly = props.reasons.length === 0
  const isOther = freeTextOnly || choice === 'Lý do khác'
  const reason = isOther ? other.trim() : (choice ?? '')
  const invalid = !reason

  return (
    <div
      role="alertdialog"
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-blk border-2 border-warn bg-warn-bg px-5 py-4 text-warn-fg"
    >
      <strong id={titleId}>Hủy đơn {props.code}?</strong>
      <span>{props.description}</span>
      <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
        <legend className="mb-1 p-0 text-[13px] font-bold">
          Lý do hủy (bắt buộc{props.reasonHint ? `, ${props.reasonHint}` : ''})
        </legend>
        {(freeTextOnly ? [] : [...props.reasons, 'Lý do khác']).map((r) => (
          <label key={r} className="flex min-h-8 cursor-pointer items-center gap-2 text-ink">
            <input
              type="radio"
              name={`${titleId}-reason`}
              checked={choice === r}
              onChange={() => setChoice(r)}
              className="size-4 accent-warn"
            />
            {r}
          </label>
        ))}
        {isOther && (
          <textarea
            aria-label={freeTextOnly ? 'Lý do hủy' : 'Lý do khác'}
            value={other}
            maxLength={500}
            onChange={(e) => setOther(e.target.value)}
            rows={2}
            placeholder={props.placeholder ?? 'Nhập lý do'}
            className="inp mt-1 min-h-16 text-ink"
          />
        )}
      </fieldset>
      {touched && invalid && (
        <span role="status" className="text-[13px] font-bold text-neg-fg">
          Vui lòng chọn hoặc nhập lý do hủy.
        </span>
      )}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          className="btn border-0 bg-warn text-white"
          disabled={props.pending}
          onClick={() => {
            setTouched(true)
            if (!invalid) props.onConfirm(reason)
          }}
        >
          {props.pending ? 'Đang hủy…' : (props.confirmLabel ?? 'Xác nhận hủy')}
        </button>
        <button type="button" className="btn btn-ghost" onClick={props.onClose}>
          {props.cancelLabel ?? 'Giữ đơn'}
        </button>
      </div>
    </div>
  )
}
