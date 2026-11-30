import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import {
  ApiError,
  describeError,
  useMyOrder,
  useSubmitAspectFeedback,
  useWriteReview,
  type AnalyzeAspect,
  type OrderItem,
  type WriteReviewResponse,
} from '@/api'
import { PhoneArt } from '@/components/product/PhoneArt'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { Stars } from '@/components/ui/Stars'
import {
  ASPECT_CODES,
  ASPECT_LABELS,
  POLARITY_META,
  REVIEW_MAX_LENGTH,
  type AspectCode,
  type Polarity,
} from '@/constants/aspects'
import { formatDate, formatDateTime, formatPercent, formatVnd } from '@/lib/format'

/**
 * MH-11 · Viết đánh giá và xác nhận khía cạnh — UC10, UC-A1 (Bảng 5.52).
 * Bước viết: chọn số sao; hàng chip khía cạnh gợi ý nên nhắc tới; ô nội dung 1–1.000 ký tự.
 * Sau khi gửi: các khía cạnh hệ thống nhận ra, mỗi khía cạnh chọn lại Khen / Trung tính / Chê hoặc
 * bỏ, thêm khía cạnh bị sót; Xác nhận (gửi một lần) hoặc Bỏ qua. Phần sửa lưu tách khỏi nhãn của
 * mô hình và không làm đổi ngay số liệu công khai (mục 5.3.8).
 * Đánh giá hiển thị công khai không kèm tên người viết (mục 4.1.4).
 */

const STAR_WORDS = ['', 'Rất tệ', 'Tệ', 'Bình thường', 'Tốt', 'Rất tốt']
/** Chip gợi ý khi viết: chín khía cạnh cụ thể (bỏ "Đánh giá chung"). */
const HINT_ASPECTS = ASPECT_CODES.filter((a) => a !== 'GENERAL')

type Step =
  | { kind: 'write' }
  | { kind: 'confirm'; result: WriteReviewResponse }
  | {
      kind: 'done'
      result: WriteReviewResponse
      labels: Partial<Record<AspectCode, Polarity>>
    }

export default function WriteReviewPage() {
  const orderItemId = Number(useParams().orderItemId)
  const [search] = useSearchParams()
  const orderId = Number(search.get('order')) || 0
  const order = useMyOrder(orderId, orderId > 0)
  const item = order.data?.items.find((i) => i.id === orderItemId)
  const [step, setStep] = useState<Step>({ kind: 'write' })

  const deliveredAt = order.data?.history.find((h) => h.to_status === 'delivered')?.created_at
  const productName = item?.product_name ?? 'sản phẩm'

  return (
    <div data-screen="MH-11" className="flex flex-col gap-7 pt-4 pb-8">
      {order.data && (
        <Link to={`/account/orders/${order.data.id}`} className="link self-start">
          ← Đơn {order.data.code}
        </Link>
      )}
      <div className="flex flex-wrap items-center gap-5">
        {item && (
          <span className="flex h-24 w-[84px] items-center justify-center rounded-blk bg-white">
            <PhoneArt
              productId={item.product_id}
              name={item.product_name}
              imageUrl={item.image_url}
              height={80}
            />
          </span>
        )}
        <div className="min-w-0 flex-[1_1_320px]">
          <h1 className="title-page">Đánh giá {productName}</h1>
          {item && (
            <p className="mt-1 mb-0 text-ink-2">
              {deliveredAt ? `Đã giao ngày ${formatDate(deliveredAt)} · ` : ''}
              {item.quantity} × {formatVnd(item.unit_price)}
            </p>
          )}
        </div>
      </div>

      {item && !item.can_review && step.kind === 'write' ? (
        <div className="blk flex flex-col items-start gap-3">
          <p className="m-0">
            {item.review_id !== null
              ? 'Bạn đã đánh giá sản phẩm này.'
              : 'Bạn chỉ đánh giá được sau khi đã nhận hàng.'}
          </p>
          <Link to={`/products/${item.product_id}#danh-gia`} className="btn btn-out">
            Xem trang sản phẩm
          </Link>
        </div>
      ) : step.kind === 'write' ? (
        <WriteStep
          orderItemId={orderItemId}
          onPosted={(result) => setStep({ kind: 'confirm', result })}
        />
      ) : (
        <div className="flex flex-wrap items-start gap-8">
          <PostedReview result={step.result} />
          {step.kind === 'confirm' ? (
            <ConfirmAspects
              result={step.result}
              onDone={(labels) => setStep({ kind: 'done', result: step.result, labels })}
            />
          ) : (
            <Done labels={step.labels} item={item} orderId={order.data?.id} />
          )}
        </div>
      )}
    </div>
  )
}

function WriteStep({
  orderItemId,
  onPosted,
}: {
  orderItemId: number
  onPosted: (r: WriteReviewResponse) => void
}) {
  const write = useWriteReview(orderItemId)
  const [star, setStar] = useState(0)
  const [content, setContent] = useState('')
  const [touched, setTouched] = useState(false)
  const starError = touched && star === 0 ? 'Chọn số sao cho sản phẩm.' : null
  const contentError =
    touched && !content.trim()
      ? 'Vui lòng viết vài câu về sản phẩm.'
      : write.error instanceof ApiError
        ? write.error.fieldErrors.content
        : undefined

  const addHint = (a: AspectCode) => {
    const name = ASPECT_LABELS[a]
    setContent((t) => {
      const base = t.replace(/\s+$/, '')
      return `${base ? `${base}\n` : ''}${name}: `.slice(0, REVIEW_MAX_LENGTH)
    })
  }
  const mentioned = (a: AspectCode) =>
    content.toLowerCase().includes(ASPECT_LABELS[a].toLowerCase())

  const submit = () => {
    setTouched(true)
    if (star === 0 || !content.trim()) return
    write.mutate({ star, content: content.trim() }, { onSuccess: onPosted })
  }

  const fieldOnly =
    write.error instanceof ApiError &&
    write.error.code === 'VALIDATION_ERROR' &&
    Object.keys(write.error.fieldErrors).length > 0

  return (
    <div className="flex flex-wrap items-start gap-8">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="flex min-w-0 flex-[1.15_1_460px] flex-col gap-5 rounded-blk border border-line-strong bg-white p-6 md:p-10"
      >
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 p-0 text-[15px] font-bold">Bạn chấm mấy sao?</legend>
          <div className="flex flex-wrap items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} sao`}
                aria-pressed={star === n}
                onClick={() => setStar(n)}
                className={`flex size-11 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-[34px] leading-none ${
                  n <= star ? 'text-star' : 'text-disabled'
                }`}
              >
                ★
              </button>
            ))}
            <span className="ml-3 text-[15px] font-bold">{STAR_WORDS[star]}</span>
          </div>
          {starError && <span className="ferr">{starError}</span>}
        </fieldset>

        <div className="flex flex-col gap-2.5">
          <label htmlFor="review-content" className="text-[15px] font-bold">
            Cảm nhận của bạn
          </label>
          <div
            role="group"
            aria-label="Gợi ý khía cạnh để nhắc tới"
            className="flex flex-wrap gap-2"
          >
            {HINT_ASPECTS.map((a) => {
              const on = mentioned(a)
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => addHint(a)}
                  className={`chip ${on ? 'on' : ''}`}
                >
                  {on && '✓ '}
                  {ASPECT_LABELS[a]}
                </button>
              )
            })}
          </div>
          <span className="text-[13px] text-muted">
            Bấm vào khía cạnh bạn muốn nhắc tới để bắt đầu câu.
          </span>
          <textarea
            id="review-content"
            rows={7}
            maxLength={REVIEW_MAX_LENGTH}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            aria-invalid={Boolean(contentError)}
            className={`inp text-[15px] leading-relaxed ${contentError ? 'err' : ''}`}
          />
          <span className="text-[13px] text-ink-2">
            {content.length.toLocaleString('vi-VN')} / 1.000 ký tự
          </span>
          {contentError && <span className="ferr">{contentError}</span>}
        </div>

        {write.error && !fieldOnly && (
          <div role="alert" className="note err">
            {write.error instanceof ApiError && write.error.code === 'ALREADY_REVIEWED'
              ? 'Bạn đã đánh giá sản phẩm này rồi.'
              : describeError(write.error).message}
          </div>
        )}
        <button type="submit" className="btn btn-pri btn-lg" disabled={write.isPending}>
          {write.isPending ? 'Đang gửi…' : 'Gửi đánh giá'}
        </button>
        <p className="m-0 text-[13px] text-muted">
          Đánh giá hiển thị công khai trên trang sản phẩm, không kèm tên hay thông tin cá nhân của
          bạn.
        </p>
      </form>
      <aside className="flex min-w-0 flex-[1_1_360px] flex-col gap-3.5 rounded-blk bg-sun-soft p-7">
        <h2 className="h3">Đánh giá thế nào cho hữu ích?</h2>
        <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-ink">
          <li>Nói rõ điều bạn thích và chưa thích, ví dụ pin, camera, độ mượt.</li>
          <li>Kể hoàn cảnh dùng: chơi game, chụp ảnh, dùng cả ngày bên ngoài…</li>
          <li>Mỗi ý một câu giúp người khác đọc nhanh hơn.</li>
        </ul>
        <p className="m-0 text-[13px] text-ink-2">
          Sau khi gửi, Aspectra cho bạn xem các khía cạnh đã nhận ra để bạn kiểm tra lại.
        </p>
      </aside>
    </div>
  )
}

function PostedReview({ result }: { result: WriteReviewResponse }) {
  const { review } = result
  return (
    <article className="flex min-w-0 flex-[1_1_400px] flex-col gap-3.5 rounded-blk border border-line-strong bg-white p-6 md:p-9">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <span className="rounded-full bg-pos-bg px-3 py-1 text-sm font-bold text-pos-fg">
          ✓ Đã đăng
        </span>
        {review.created_at && (
          <span className="text-[13px] text-muted">{formatDateTime(review.created_at)}</span>
        )}
      </div>
      <p className="m-0">
        <Stars value={review.star} className="text-base" />{' '}
        <strong className="ml-1.5">{STAR_WORDS[review.star]}</strong>
      </p>
      <p className="m-0 text-[15px] whitespace-pre-line">{review.content}</p>
      <p className="mt-1.5 mb-0 text-[13px] text-muted">
        Đánh giá đã hiển thị trên trang sản phẩm. Số liệu khía cạnh của sản phẩm được cập nhật trong
        lần tổng hợp kế tiếp.
      </p>
    </article>
  )
}

const POLARITY_OPTIONS: [Polarity, string, string][] = [
  ['positive', 'Khen', 'bg-pos'],
  ['neutral', 'Trung tính', 'bg-neu-fg'],
  ['negative', 'Chê', 'bg-warn'],
]

/** Bước xác nhận khía cạnh (UC10 bước 5). Gửi một lần duy nhất; không bắt buộc. */
function ConfirmAspects({
  result,
  onDone,
}: {
  result: WriteReviewResponse
  onDone: (labels: Partial<Record<AspectCode, Polarity>>) => void
}) {
  const model = new Map<AspectCode, AnalyzeAspect>(
    result.analysis.aspects.map((a) => [a.aspect, a]),
  )
  // undefined: người viết vừa thêm khía cạnh nhưng chưa chọn cực.
  const [labels, setLabels] = useState<Map<AspectCode, Polarity | undefined>>(
    () => new Map(result.analysis.aspects.map((a) => [a.aspect, a.polarity])),
  )
  const feedback = useSubmitAspectFeedback(result.review.id)
  const keys = ASPECT_CODES.filter((a) => labels.has(a))
  const missing = keys.some((k) => labels.get(k) === undefined)
  const none = model.size === 0

  const set = (a: AspectCode, p: Polarity | undefined | null) =>
    setLabels((prev) => {
      const next = new Map(prev)
      if (p === null) next.delete(a)
      else next.set(a, p)
      return next
    })

  const finalLabels = () =>
    Object.fromEntries(keys.map((k) => [k, labels.get(k)!])) as Partial<
      Record<AspectCode, Polarity>
    >

  const confirm = () => {
    if (missing) return
    const items = [
      // Khía cạnh mô hình nhận ra: giữ, sửa cực, hoặc bỏ (polarity = null).
      ...[...model.keys()].map((a) => ({ aspect_code: a, polarity: labels.get(a) ?? null })),
      // Khía cạnh người viết thêm.
      ...keys
        .filter((k) => !model.has(k))
        .map((k) => ({ aspect_code: k, polarity: labels.get(k)! })),
    ]
    feedback.mutate(
      { items },
      {
        onSuccess: () => onDone(finalLabels()),
        onError: (e) => {
          if (e instanceof ApiError && e.code === 'FEEDBACK_EXISTS') onDone(finalLabels())
        },
      },
    )
  }

  return (
    <section
      aria-labelledby="h-confirm"
      aria-live="polite"
      className="flex min-w-0 flex-[1.2_1_460px] flex-col gap-4"
    >
      <div className="rounded-blk bg-sun px-6 py-5 text-on-sun">
        <h2 id="h-confirm" className="h3 text-ink">
          {none && keys.length === 0
            ? 'Chưa nhận ra khía cạnh cụ thể'
            : 'Aspectra hiểu đánh giá của bạn như sau'}
        </h2>
        <p className="mt-1 mb-0 text-sm">
          {none && keys.length === 0
            ? 'Đánh giá và số sao của bạn vẫn được ghi nhận. Nếu muốn, hãy chọn khía cạnh bạn đã nhắc tới.'
            : 'Kiểm tra lại và sửa nếu chưa đúng.'}
        </p>
      </div>

      {keys.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {keys.map((k) => {
            const m = model.get(k)
            const chosen = labels.get(k)
            const source = !m
              ? 'Bạn thêm'
              : chosen && chosen !== m.polarity
                ? `Bạn đã sửa · hệ thống đoán ${POLARITY_META[m.polarity].label}`
                : m.below_tau
                  ? `Hệ thống chưa chắc chắn · tin cậy ${formatPercent(m.confidence)}`
                  : `Hệ thống nhận ra · tin cậy ${formatPercent(m.confidence)}`
            return (
              <li
                key={k}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-blk border border-line bg-white px-4.5 py-4"
              >
                <div className="min-w-0 flex-[1_1_150px]">
                  <strong className="text-[15px]">{ASPECT_LABELS[k]}</strong>
                  <span className="block text-[13px] text-muted">{source}</span>
                </div>
                <div
                  role="radiogroup"
                  aria-label={`Cảm nhận về ${ASPECT_LABELS[k]}`}
                  className="flex gap-1 rounded-blk border border-line bg-page p-1"
                >
                  {POLARITY_OPTIONS.map(([p, label, tone]) => {
                    const on = chosen === p
                    return (
                      <button
                        key={p}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => set(k, p)}
                        className={`h-ctl cursor-pointer rounded-[9px] border-0 px-3.5 text-sm font-bold ${
                          on ? `${tone} text-white` : 'bg-transparent text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  aria-label={`Bỏ ${ASPECT_LABELS[k]}`}
                  onClick={() => set(k, null)}
                  className="size-11 cursor-pointer rounded-[10px] border-0 bg-transparent text-base text-muted"
                >
                  ✕
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-sm font-bold">Thiếu khía cạnh nào? Bấm để thêm</span>
        <div className="flex flex-wrap gap-2">
          {ASPECT_CODES.filter((a) => !labels.has(a)).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => set(a, undefined)}
              className="chip border-dashed border-line-strong"
            >
              + {ASPECT_LABELS[a]}
            </button>
          ))}
        </div>
      </div>

      {missing && (
        <p role="status" className="m-0 text-sm font-bold text-neg-fg">
          Chọn Khen, Trung tính hoặc Chê cho khía cạnh bạn vừa thêm.
        </p>
      )}
      {feedback.error &&
        !(feedback.error instanceof ApiError && feedback.error.code === 'FEEDBACK_EXISTS') && (
          <ErrorNote error={feedback.error} />
        )}

      <div className="flex flex-wrap gap-3 pt-1.5">
        <button
          type="button"
          className="btn btn-pri btn-lg"
          disabled={missing || feedback.isPending}
          onClick={confirm}
        >
          {feedback.isPending ? 'Đang lưu…' : 'Xác nhận'}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-lg"
          onClick={() =>
            onDone(
              Object.fromEntries(
                result.analysis.aspects.map((a) => [a.aspect, a.polarity]),
              ) as Partial<Record<AspectCode, Polarity>>,
            )
          }
        >
          Bỏ qua
        </button>
      </div>
      <p className="m-0 text-sm text-muted">
        Bước này không bắt buộc. Phần bạn sửa giúp Aspectra hiểu đánh giá chính xác hơn và không làm
        thay đổi nội dung bạn đã viết.
      </p>
    </section>
  )
}

function Done({
  labels,
  item,
  orderId,
}: {
  labels: Partial<Record<AspectCode, Polarity>>
  item?: OrderItem
  orderId?: number
}) {
  const entries = ASPECT_CODES.filter((a) => labels[a]).map((a) => [a, labels[a]!] as const)
  return (
    <div className="flex min-w-0 flex-[1.2_1_460px] flex-col gap-3.5 rounded-blk border border-line bg-white p-7">
      <span
        aria-hidden="true"
        className="flex size-13 items-center justify-center rounded-full bg-pos-bg text-lg font-bold text-pos-fg"
      >
        ✓
      </span>
      <h2 className="h2">Cảm ơn bạn đã đánh giá!</h2>
      {entries.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {entries.map(([a, p]) => (
            <span key={a} className={`pill text-sm ${POLARITY_META[p].pillClass}`}>
              {POLARITY_META[p].symbol} {ASPECT_LABELS[a]}: {POLARITY_META[p].label}
            </span>
          ))}
        </div>
      )}
      <div className="mt-1 flex flex-wrap gap-2.5">
        {item && (
          <Link to={`/products/${item.product_id}#danh-gia`} className="btn btn-pri">
            Xem trang sản phẩm
          </Link>
        )}
        <Link
          to={orderId ? `/account/orders/${orderId}` : '/account/orders'}
          className="btn btn-out"
        >
          Về đơn hàng
        </Link>
      </div>
    </div>
  )
}
