import { useEffect, useState } from 'react'
import { ApiError, describeError, useAnalyze, type AnalyzeResponse } from '@/api'
import { AspectIcon } from '@/components/aspects/AspectIcon'
import {
  ANALYZE_MAX_LENGTH,
  ASPECT_CODES,
  ASPECT_LABELS,
  POLARITY_META,
  type AspectCode,
  type Polarity,
} from '@/constants/aspects'
import { formatPercent } from '@/lib/format'
import { trackGlare } from '@/lib/glare'
import { starPoints } from '@/lib/star'

/**
 * MH-04 · Phân tích tức thời một đoạn văn bản — UC06, UC-A1 (Bảng 5.52).
 * Ô nhập có bộ đếm 1.000 ký tự, văn bản mẫu; kết quả từng khía cạnh với cực và độ tin cậy; khía
 * cạnh không được nhắc.
 * Trạng thái riêng: văn bản không hợp lệ (kiểm tra phía client trước, 422 TEXT_INVALID), vượt giới
 * hạn số lượt (429, đếm ngược theo Retry-After), kết quả chưa chắc chắn (dưới τ), không có khía
 * cạnh, văn bản bị cắt.
 */

const SAMPLES: [string, string][] = [
  [
    'Khen camera, chê pin',
    'Camera chụp rất nét, xóa phông đẹp nhưng pin tụt nhanh quá, chơi game một tiếng là hết 30%.',
  ],
  ['Chê giao hàng', 'Máy thì ổn nhưng giao hàng chậm cả tuần, hộp bị móp, thiếu cả tai nghe.'],
  ['Không có khía cạnh', 'xin chào shop'],
]

const EXAMPLE: [AspectCode, Polarity][] = [
  ['CAMERA', 'positive'],
  ['BATTERY', 'negative'],
]
const STAR = starPoints(200, 210, 200, 0.5)

export default function AnalyzePage() {
  const analyze = useAnalyze()
  const [text, setText] = useState('')
  const [touched, setTouched] = useState(false)
  const [retryUntil, setRetryUntil] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())

  // Đếm ngược khi bị giới hạn số lượt.
  useEffect(() => {
    if (!retryUntil) return
    const timer = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t >= retryUntil) setRetryUntil(null)
    }, 500)
    return () => clearInterval(timer)
  }, [retryUntil])
  const waitSeconds = retryUntil ? Math.max(0, Math.ceil((retryUntil - now) / 1000)) : 0
  const limited = waitSeconds > 0

  const invalid = touched && (!text.trim() || text.length > ANALYZE_MAX_LENGTH)
  const serverInvalid = analyze.error instanceof ApiError && analyze.error.code === 'TEXT_INVALID'

  const run = () => {
    setTouched(true)
    // Kiểm tra độ dài phía client trước, không gọi mô hình khi văn bản không hợp lệ.
    if (!text.trim() || text.length > ANALYZE_MAX_LENGTH || limited) return
    analyze.mutate(
      { text },
      {
        onError: (e) => {
          if (e instanceof ApiError && e.code === 'TOO_MANY_REQUESTS') {
            const t = Date.now()
            setNow(t)
            setRetryUntil(t + (e.retryAfter ?? 60) * 1000)
          }
        },
      },
    )
  }

  const result = analyze.data
  const otherError =
    analyze.error &&
    !(
      analyze.error instanceof ApiError &&
      ['TOO_MANY_REQUESTS', 'TEXT_INVALID'].includes(analyze.error.code)
    )

  return (
    <div data-screen="MH-04" className="flex flex-col gap-6 pt-4 pb-10">
      <section
        onPointerMove={trackGlare}
        className="sunlit grid items-center gap-x-10 gap-y-6 rounded-blk px-6 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:px-11 md:py-9"
      >
        <svg
          viewBox="0 0 400 400"
          aria-hidden="true"
          className="absolute -top-24 right-[6%] -z-1 h-[440px] text-white"
        >
          <polygon points={STAR} fill="currentColor" opacity=".55" />
        </svg>
        <div className="flex flex-col gap-2.5">
          <h1 className="title-hero text-ink">Phân tích tức thời</h1>
          <p className="m-0 max-w-[46ch] text-[15px] text-pretty">
            Dán một đánh giá bất kỳ về điện thoại. Mô hình cho biết đánh giá nhắc tới khía cạnh nào,
            khen hay chê, và chắc chắn đến đâu.
          </p>
        </div>
        {/* Tấm kính soi một câu trong văn bản mẫu "Khen camera, chê pin". */}
        <div aria-hidden="true" className="glass hidden flex-col gap-3.5 px-6 py-5 md:flex">
          <p className="m-0 text-base leading-relaxed">
            “
            <span className="rounded-md bg-pos-bg box-decoration-clone px-1.5 py-0.5 font-semibold text-pos-fg">
              Camera chụp rất nét
            </span>
            , xóa phông đẹp nhưng{' '}
            <span className="rounded-md bg-neg-bg box-decoration-clone px-1.5 py-0.5 font-semibold text-neg-fg">
              pin tụt nhanh quá
            </span>
            …”
          </p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE.map(([aspect, polarity]) => {
              const meta = POLARITY_META[polarity]
              return (
                <span
                  key={aspect}
                  className={`pill gap-1.5 px-3 py-1 text-[13px] ${meta.pillClass}`}
                >
                  <AspectIcon aspect={aspect} size={15} />
                  {meta.symbol} {ASPECT_LABELS[aspect]}: {meta.verb}
                </span>
              )
            })}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-8">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            run()
          }}
          className="flex min-w-0 flex-[1.1_1_440px] flex-col gap-4 rounded-blk border border-line-strong bg-white p-6 md:p-11"
        >
          <h2 className="h1 mb-1.5">Nội dung đánh giá</h2>
          <label htmlFor="analyze-text" className="text-[15px] font-bold">
            Văn bản cần phân tích
          </label>
          <textarea
            id="analyze-text"
            rows={8}
            maxLength={ANALYZE_MAX_LENGTH}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-invalid={invalid || serverInvalid}
            className={`inp text-[15px] leading-relaxed ${invalid || serverInvalid ? 'err' : ''}`}
            placeholder="Ví dụ: Pin dùng được hơn một ngày, nhưng chụp ảnh ban đêm hơi mờ."
          />
          {(invalid || serverInvalid) && (
            <p role="alert" className="-mt-1.5 mb-0 text-sm font-bold text-neg-fg">
              ! Hãy nhập từ 1 đến 1.000 ký tự.
            </p>
          )}
          <div className="flex items-center justify-between text-sm text-ink-2">
            <span>
              <strong className="text-ink">{text.length.toLocaleString('vi-VN')}</strong> / 1.000 ký
              tự
            </span>
            <button
              type="button"
              className="link cursor-pointer border-0 bg-transparent px-3.5 py-2"
              onClick={() => {
                setText('')
                setTouched(false)
                analyze.reset()
              }}
            >
              Xóa nội dung
            </button>
          </div>
          {limited && (
            <p role="status" className="note warn m-0">
              <span>
                Bạn đã phân tích 10 lần trong một phút (giới hạn của công cụ). Thử lại sau{' '}
                <strong>{waitSeconds} giây</strong>.
              </span>
            </p>
          )}
          <button
            type="submit"
            className="btn btn-pri btn-lg w-full"
            disabled={limited || analyze.isPending}
          >
            {limited
              ? `Phân tích (${waitSeconds} giây)`
              : analyze.isPending
                ? 'Đang phân tích…'
                : 'Phân tích →'}
          </button>
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3.5">
            <span className="text-sm font-semibold text-muted">Thử nhanh:</span>
            {SAMPLES.map(([label, sample]) => (
              <button
                key={label}
                type="button"
                className="chip"
                onClick={() => {
                  setText(sample)
                  setTouched(false)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </form>

        <section
          aria-label="Kết quả phân tích"
          aria-live="polite"
          className="flex min-w-0 flex-[1_1_400px] flex-col gap-4.5"
        >
          {otherError ? (
            <p role="alert" className="note err m-0">
              {describeError(analyze.error).message}
            </p>
          ) : !result ? (
            <div className="rounded-blk border border-dashed border-line-strong px-8 py-10 text-center text-ink-2">
              {analyze.isPending ? 'Đang phân tích…' : 'Kết quả phân tích sẽ hiện ở đây.'}
            </div>
          ) : (
            <Result result={result} />
          )}
        </section>
      </div>
    </div>
  )
}

function Result({ result }: { result: AnalyzeResponse }) {
  const found = new Set(result.aspects.map((a) => a.aspect))
  const notMentioned = ASPECT_CODES.filter((a) => !found.has(a))

  if (result.aspects.length === 0) {
    return (
      <div className="flex flex-col gap-2.5 rounded-blk border border-dashed border-line-strong bg-white p-8">
        <h2 className="h2">Không tìm thấy khía cạnh nào</h2>
        <p className="m-0 text-ink-2">
          Hãy thử mô tả cụ thể hơn về pin, camera, màn hình, hiệu năng…
        </p>
        <p className="m-0 text-sm text-muted">
          Kết quả có thể sai. Văn bản bạn nhập không được lưu.
        </p>
      </div>
    )
  }

  return (
    <>
      <div className="rounded-blk bg-sun px-7 py-5 text-on-sun">
        <h2 className="h2 text-ink">Nhận ra {result.aspects.length} khía cạnh</h2>
        <p className="m-0 text-sm">trong đánh giá bạn vừa nhập</p>
      </div>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {result.aspects.map((a) => {
          const meta = POLARITY_META[a.polarity]
          return (
            <li
              key={a.aspect}
              className={`flex flex-col gap-2.5 rounded-blk px-5.5 py-4.5 ${
                a.below_tau
                  ? 'border-2 border-dashed border-unsure bg-unsure-bg'
                  : 'border border-line bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-[15px]">{ASPECT_LABELS[a.aspect]}</strong>
                <span className={`pill px-3.5 py-1 text-sm ${meta.pillClass}`}>
                  {meta.symbol} {meta.label}
                </span>
              </div>
              <div className="flex items-center gap-3.5">
                <span className="sent h-2.5 flex-1">
                  <span
                    className="bg-muted"
                    style={{ width: `${Math.round(a.confidence * 100)}%` }}
                  />
                </span>
                <span className="text-sm text-ink-2">
                  Độ tin cậy <strong className="text-ink">{formatPercent(a.confidence)}</strong>
                </span>
              </div>
              {a.below_tau && (
                <p className="m-0 text-sm text-warn-fg">
                  <strong>Chưa chắc chắn</strong> — hệ thống không chắc về kết quả này.
                </p>
              )}
            </li>
          )
        })}
      </ul>
      {notMentioned.length > 0 && (
        <div className="rounded-blk bg-white px-6 py-5">
          <p className="mt-0 mb-2.5 text-sm font-bold tracking-[0.1em] text-muted uppercase">
            Không được nhắc tới
          </p>
          <div className="flex flex-wrap gap-2">
            {notMentioned.map((a) => (
              <span
                key={a}
                className="rounded-full border border-line px-3 py-1 text-sm text-ink-2"
              >
                {ASPECT_LABELS[a]}
              </span>
            ))}
          </div>
        </div>
      )}
      {(result.truncated || result.other_review) && (
        <p role="status" className="m-0 rounded-blk bg-primary-soft px-4 py-3 text-sm text-ink">
          {result.truncated && (
            <>
              <strong>Văn bản khá dài:</strong> phần cuối chưa được phân tích.{' '}
            </>
          )}
          {result.other_review && 'Đánh giá cũng có ý ngoài các khía cạnh được hỗ trợ.'}
        </p>
      )}
      <p className="m-0 text-sm text-muted">Kết quả có thể sai. Văn bản bạn nhập không được lưu.</p>
    </>
  )
}
