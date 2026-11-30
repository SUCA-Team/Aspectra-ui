import { useState } from 'react'
import {
  useResolveItem,
  type QueueItemDetail,
  type QueueLabel,
  type ResolveQueueRequest,
} from '@/api'
import { AspectIcon } from '@/components/aspects/AspectIcon'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ASPECT_LABELS, type AspectCode, type Polarity } from '@/constants/aspects'
import {
  FEEDBACK_TARGET_EFFECTS,
  FEEDBACK_TARGET_LABELS,
  FEEDBACK_TARGETS,
  LABEL_CHOICES,
  REJECT_REASONS,
  type FeedbackTarget,
} from '@/constants/moderation'
import { formatPercent } from '@/lib/format'
import { isConflict, polarityName, queueErrorText } from '@/lib/moderation'

const CHOICE_TONE: Record<string, string> = {
  positive: 'bg-pos text-white',
  neutral: 'bg-neu-fg text-white',
  negative: 'bg-neg-fg text-white',
  none: 'bg-ink-2 text-white',
}
/** Bộ phận nhận phản hồi dịch vụ (Bảng 5.8, hành động B). */
const SERVICE: FeedbackTarget[] = ['seller', 'shipping', 'platform']

/**
 * Bốn thao tác của UC17 bước 3 gói trong một nút chính: nút đổi theo việc chuyên viên đã sửa (giữ
 * nguyên là duyệt, sửa nhãn là sửa rồi duyệt, đổi đối tượng là chuyển bộ phận), và nút từ chối riêng
 * kèm lý do.
 */
export function ResolveForm(props: {
  item: QueueItemDetail
  onResolved: (item: QueueItemDetail) => void
  onConflict: (message: string) => void
}) {
  const { item } = props
  const resolve = useResolveItem()
  const [draft, setDraft] = useState<Partial<Record<AspectCode, Polarity | null>>>({})
  const [target, setTarget] = useState(item.review.feedback_target)
  const [note, setNote] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState<string>('')
  const [otherReason, setOtherReason] = useState('')

  const valueOf = (l: QueueLabel) => (l.aspect in draft ? draft[l.aspect]! : l.polarity)
  const changed = item.labels.filter((l) => valueOf(l) !== l.model_polarity)
  const retarget = target !== item.review.feedback_target
  const blocked = !retarget && target === 'irrelevant'
  const edits = item.labels.filter((l) => l.author_polarity !== undefined)

  const send = (body: ResolveQueueRequest) =>
    resolve.mutate(
      { id: item.id, body },
      {
        onSuccess: props.onResolved,
        onError: (e) => {
          if (isConflict(e)) props.onConflict(queueErrorText(e))
        },
      },
    )
  const labels =
    changed.length > 0
      ? item.labels.map((l) => ({ aspect_code: l.aspect, polarity: valueOf(l) }))
      : undefined
  const submit = () =>
    send(
      retarget
        ? { action: 'retarget', target, labels, reason: note.trim() || undefined }
        : labels
          ? { action: 'correct', labels }
          : { action: 'approve' },
    )
  const submitText = retarget
    ? SERVICE.includes(target)
      ? `Chuyển bộ phận ${FEEDBACK_TARGET_LABELS[target].toLowerCase()}`
      : target === 'product'
        ? 'Đổi về sản phẩm và đăng'
        : 'Xác nhận không liên quan'
    : labels
      ? `Sửa ${changed.length} nhãn rồi duyệt`
      : item.kind === 'label'
        ? 'Xác nhận nhãn'
        : 'Duyệt đăng'
  const rejectReason = reason === 'other' ? otherReason.trim() : reason

  return (
    <div className="flex flex-col gap-5 rounded-blk border-2 border-sun-strong p-4 md:p-5">
      {item.labels.length > 0 && (
        <section aria-labelledby="h-edit" className="flex flex-col gap-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 id="h-edit" className="h3">
              Nhãn khía cạnh
            </h3>
            {edits.length > 0 && (
              <button
                type="button"
                className="link cursor-pointer border-0 bg-transparent p-0 text-sm"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    ...Object.fromEntries(edits.map((l) => [l.aspect, l.author_polarity ?? null])),
                  }))
                }
              >
                Lấy theo người viết
              </button>
            )}
          </div>
          <div className="flex flex-col divide-y divide-line">
            {item.labels.map((l) => (
              <LabelRow
                key={l.aspect}
                label={l}
                value={valueOf(l)}
                onChange={(p) => setDraft((d) => ({ ...d, [l.aspect]: p }))}
              />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="h-target" className="flex flex-col gap-2">
        <h3 id="h-target" className="h3">
          Đối tượng phản hồi
        </h3>
        <div role="radiogroup" aria-labelledby="h-target" className="flex flex-wrap gap-1.5">
          {FEEDBACK_TARGETS.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={t === target}
              className={`chip ${t === target ? 'border-sun-strong bg-sun font-bold text-on-sun' : ''}`}
              onClick={() => setTarget(t)}
            >
              {FEEDBACK_TARGET_LABELS[t]}
            </button>
          ))}
        </div>
        <p className="m-0 text-[13px] text-ink-2">{FEEDBACK_TARGET_EFFECTS[target]}</p>
        {retarget && SERVICE.includes(target) && (
          <label className="field">
            <span className="text-[13px] font-semibold text-ink-2">
              Ghi chú cho bộ phận nhận (không bắt buộc)
            </span>
            <input
              className="inp"
              value={note}
              maxLength={300}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        )}
      </section>

      {rejecting ? (
        <form
          aria-label="Từ chối bình luận"
          className="flex flex-col gap-3 rounded-ctl border border-neg bg-neg-bg p-4"
          onSubmit={(e) => {
            e.preventDefault()
            send({ action: 'reject', reason: rejectReason })
          }}
        >
          <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
            <legend className="mb-1.5 p-0 font-bold text-neg-fg">
              Lý do từ chối: bình luận sẽ không hiển thị
            </legend>
            {[...REJECT_REASONS, 'other'].map((r) => (
              <label key={r} className="flex min-h-9 items-center gap-2 max-md:min-h-touch">
                <input
                  type="radio"
                  name="reject-reason"
                  className="size-4 accent-primary"
                  value={r}
                  checked={reason === r}
                  onChange={() => setReason(r)}
                />
                {r === 'other' ? 'Lý do khác' : r}
              </label>
            ))}
          </fieldset>
          {reason === 'other' && (
            <input
              className="inp bg-white"
              aria-label="Lý do khác"
              value={otherReason}
              maxLength={300}
              onChange={(e) => setOtherReason(e.target.value)}
            />
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="btn btn-danger"
              disabled={!rejectReason || resolve.isPending}
            >
              Xác nhận từ chối
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setRejecting(false)}>
              Hủy
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-pri"
              disabled={blocked || resolve.isPending}
              onClick={submit}
            >
              {submitText}
            </button>
            <button type="button" className="btn btn-danger" onClick={() => setRejecting(true)}>
              Từ chối
            </button>
          </div>
          <p className="m-0 text-[13px] text-muted">
            {blocked
              ? 'Bình luận đang được xếp là không liên quan: đổi đối tượng trước khi đăng, hoặc từ chối.'
              : 'Mỗi bình luận chỉ xử lý một lần. Nhãn đã sửa được lưu làm dữ liệu cải thiện mô hình.'}
          </p>
        </div>
      )}
      {resolve.error && !isConflict(resolve.error) && <ErrorNote error={resolve.error} />}
    </div>
  )
}

function LabelRow(props: {
  label: QueueLabel
  value: Polarity | null
  onChange: (p: Polarity | null) => void
}) {
  const { label: l, value } = props
  const name = ASPECT_LABELS[l.aspect]
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <AspectIcon aspect={l.aspect} size={18} className="flex-none text-primary" />
        <div>
          <span className="block font-semibold">{name}</span>
          <span className="block text-[13px] text-muted">
            {l.model_polarity === null
              ? 'Mô hình không nhận ra'
              : `Mô hình: ${polarityName(l.model_polarity)}${l.confidence !== null ? `, tin cậy ${formatPercent(l.confidence)}` : ''}${l.below_tau ? ', dưới ngưỡng' : ''}`}
          </span>
          {l.author_polarity !== undefined && (
            <span className="block text-[13px] font-semibold text-warn-fg">
              Người viết: {polarityName(l.author_polarity)}
            </span>
          )}
        </div>
      </div>
      <div
        role="radiogroup"
        aria-label={`Nhãn cho ${name}`}
        className="grid grid-cols-2 overflow-hidden rounded-ctl border border-line-strong max-sm:w-full sm:flex"
      >
        {LABEL_CHOICES.map((p) => {
          const on = value === p
          return (
            <button
              key={p ?? 'none'}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => props.onChange(p)}
              className={`min-h-9 cursor-pointer border-0 px-3 text-[13px] font-semibold max-md:min-h-touch ${
                on ? CHOICE_TONE[p ?? 'none'] : 'bg-white text-ink-2 hover:bg-page'
              }`}
            >
              {polarityName(p)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
