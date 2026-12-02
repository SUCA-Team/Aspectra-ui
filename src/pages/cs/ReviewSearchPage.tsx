import { BACKEND } from '@/config/backend'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  useCurrentUser,
  useEnqueueReview,
  useProducts,
  useReviewSearch,
  type ReviewSearchColumn,
  type ReviewSearchItem,
  type ReviewSearchParams,
} from '@/api'
import { QueueStatusBadge } from '@/components/moderation/QueueBadges'
import { OrderSummaryBox } from '@/components/review/OrderSummaryBox'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { SortBar } from '@/components/ui/SortBar'
import { Stars } from '@/components/ui/Stars'
import {
  ASPECT_CODES,
  ASPECT_LABELS,
  isAspectCode,
  POLARITIES,
  POLARITY_META,
  type AspectCode,
  type Polarity,
} from '@/constants/aspects'
import { PHASE2 } from '@/config/features'
import { QUEUE_KIND_LABELS, QUEUE_KINDS, type QueueKind } from '@/constants/moderation'
import { formatDate, formatPercent } from '@/lib/format'
import { queueErrorText } from '@/lib/moderation'
import type { SortColumn } from '@/lib/sort'
import { useListParams } from '@/lib/use-list'

/**
 * MH-18 · CSKH: tra cứu đánh giá — UC16 (Bảng 5.52). Dùng chung cho CSKH (/cs/reviews) và quản lý
 * ngành hàng (/category/reviews, mở từ ô của bảng điều khiển).
 * Lọc theo từ khóa, sản phẩm, khía cạnh, cực, độ tin cậy (dưới ngưỡng τ), nguồn; đánh giá kèm nhãn
 * và độ tin cậy, đánh dấu nhãn dưới ngưỡng; mở tóm tắt đơn liên quan (không gồm thông tin nhận
 * hàng). Đánh giá nạp từ UIT-ViSFD không gắn đơn nên không có liên kết (luồng 4a). Không hiển thị
 * thông tin định danh người viết. Trạng thái riêng: không có kết quả.
 */

const COLUMNS: SortColumn<ReviewSearchColumn>[] = [
  { key: 'created_at', label: 'Ngày viết', kind: 'date' },
  { key: 'star', label: 'Số sao', kind: 'number' },
  { key: 'confidence', label: 'Độ tin cậy thấp nhất', kind: 'number' },
  { key: 'product', label: 'Sản phẩm', kind: 'text' },
  { key: 'source', label: 'Nguồn', kind: 'text', ends: ['người mua', 'dữ liệu lịch sử'] },
]

export default function ReviewSearchPage() {
  const [params, setParams] = useSearchParams()
  const aspectParam = params.get('aspect')
  const aspect: AspectCode | undefined =
    aspectParam && isAspectCode(aspectParam) ? aspectParam : undefined
  const polarity = POLARITIES.find((p) => p === params.get('polarity'))
  const productId = Number(params.get('product_id')) || undefined
  const belowTauParam = params.get('below_tau')
  const sourceParam = params.get('source')
  const source = sourceParam === 'user' || sourceParam === 'visfd' ? sourceParam : undefined
  const q = params.get('q') ?? ''
  const paging = useListParams({ defaultSize: 10, columns: COLUMNS })

  const query: ReviewSearchParams = {
    q: q || undefined,
    product_id: productId,
    aspect,
    polarity,
    below_tau: belowTauParam === null ? undefined : belowTauParam === 'true',
    source,
    sort_by: paging.sort?.key,
    order: paging.sort?.order,
    page: paging.page,
    size: paging.size,
  }
  const results = useReviewSearch(query)
  const products = useProducts({ size: 50, sort: 'rating' })
  const productName = products.data?.items.find((p) => p.id === productId)?.name

  const update = (patch: Record<string, string | undefined>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v)
        else next.delete(k)
      }
      next.delete('page')
      return next
    })

  const summaryParts = [
    productName ?? 'Tất cả sản phẩm',
    aspect ? ASPECT_LABELS[aspect] : null,
    polarity ? POLARITY_META[polarity].verb : null,
  ].filter(Boolean)

  return (
    <div data-screen="MH-18" className="flex flex-col gap-5">
      <h1 className="title-page">Tra cứu đánh giá</h1>

      <section aria-label="Bộ lọc" className="blk flex flex-col gap-4 p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          <KeywordBox initial={q} onSearch={(v) => update({ q: v || undefined })} />
          <label className="field">
            <span className="text-[13px] font-semibold text-ink-2">Sản phẩm</span>
            <select
              className="inp"
              value={productId ?? ''}
              onChange={(e) => update({ product_id: e.target.value || undefined })}
            >
              <option value="">Tất cả sản phẩm</option>
              {products.data?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="text-[13px] font-semibold text-ink-2">Độ tin cậy nhãn</span>
            <select
              className="inp"
              value={belowTauParam ?? ''}
              onChange={(e) => update({ below_tau: e.target.value || undefined })}
            >
              <option value="">Tất cả</option>
              <option value="false">Đạt ngưỡng</option>
              <option value="true">Dưới ngưỡng</option>
            </select>
          </label>
          <label className="field">
            <span className="text-[13px] font-semibold text-ink-2">Nguồn</span>
            <select
              className="inp"
              value={source ?? ''}
              onChange={(e) => update({ source: e.target.value || undefined })}
            >
              <option value="">Tất cả</option>
              <option value="user">Người mua trên Aspectra</option>
              <option value="visfd">Dữ liệu lịch sử</option>
            </select>
          </label>
        </div>
        <ChipRow label="Khía cạnh">
          <FilterChip on={!aspect} onClick={() => update({ aspect: undefined })}>
            Tất cả
          </FilterChip>
          {ASPECT_CODES.map((a) => (
            <FilterChip key={a} on={aspect === a} onClick={() => update({ aspect: a })}>
              {ASPECT_LABELS[a]}
            </FilterChip>
          ))}
        </ChipRow>
        <ChipRow label="Cảm xúc">
          <FilterChip on={!polarity} onClick={() => update({ polarity: undefined })}>
            Tất cả
          </FilterChip>
          {(['positive', 'negative', 'neutral'] as Polarity[]).map((p) => (
            <FilterChip key={p} on={polarity === p} onClick={() => update({ polarity: p })}>
              {POLARITY_META[p].label}
            </FilterChip>
          ))}
        </ChipRow>
      </section>

      {results.isError ? (
        <ErrorNote error={results.error} onRetry={() => void results.refetch()} />
      ) : !results.data ? (
        <div className="blk h-60 animate-pulse" aria-busy="true" />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <p className="m-0">
              <strong>{results.data.total} đánh giá</strong> · {summaryParts.join(' · ')}
            </p>
            <SortBar list={paging} columns={COLUMNS} initial="Mặc định" />
          </div>
          {results.data.total === 0 ? (
            <p className="blk m-0 px-4 py-10 text-center text-ink-2">
              Không có đánh giá nào khớp bộ lọc. Thử bỏ bớt khía cạnh hoặc chọn “Tất cả” ở cảm xúc.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {results.data.items.map((r) => (
                <ResultItem key={r.id} review={r} highlight={aspect} />
              ))}
              <ListFooter
                list={paging}
                total={results.data.total}
                noun="đánh giá"
                stale={results.isPlaceholderData}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}

function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-full text-[13px] font-semibold text-ink-2 md:w-20">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {children}
      </div>
    </div>
  )
}

function FilterChip(props: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={props.on}
      onClick={props.onClick}
      className={`chip ${props.on ? 'border-sun-strong bg-sun font-bold text-on-sun' : ''}`}
    >
      {props.children}
    </button>
  )
}

function KeywordBox({ initial, onSearch }: { initial: string; onSearch: (v: string) => void }) {
  const [value, setValue] = useState(initial)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSearch(value.trim())
  }
  return (
    <form role="search" onSubmit={submit} className="field">
      <label htmlFor="review-q" className="text-[13px] font-semibold text-ink-2">
        Từ khóa
      </label>
      <input
        id="review-q"
        type="search"
        className="inp"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => onSearch(value.trim())}
        placeholder="Ví dụ: pin, sạc, bảo hành"
      />
    </form>
  )
}

function ResultItem({ review, highlight }: { review: ReviewSearchItem; highlight?: AspectCode }) {
  const [open, setOpen] = useState(false)
  const { data: user } = useCurrentUser()
  return (
    <article className="blk flex flex-col gap-2.5 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] text-ink-2">
          <Stars value={review.star} /> ·{' '}
          {review.source === 'user'
            ? `${review.created_at ? `${formatDate(review.created_at)} · ` : ''}Người mua trên Aspectra`
            : 'Dữ liệu lịch sử'}
        </span>
        <span className="text-[13px] font-semibold">{review.product.name}</span>
      </div>
      <p className="m-0">{review.content}</p>
      <div className="flex flex-wrap gap-1.5">
        {review.aspects.map((t) => {
          const meta = POLARITY_META[t.polarity]
          return (
            <span
              key={t.aspect}
              className={`pill ${t.below_tau ? 'p-unc' : meta.pillClass} ${
                highlight === t.aspect ? 'ring-2 ring-primary' : ''
              }`}
            >
              {meta.symbol} {ASPECT_LABELS[t.aspect]}: {meta.verb}
              {t.confidence !== undefined && ` · ${formatPercent(t.confidence)}`}
              {t.below_tau && ' · dưới ngưỡng'}
            </span>
          )
        })}
      </div>
      {review.has_order && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-expanded={open}
            className="link cursor-pointer self-start border-0 bg-transparent p-0 text-sm"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Ẩn đơn liên quan' : 'Mở đơn liên quan'}
          </button>
          {open && <OrderSummaryBox reviewId={review.id} />}
        </div>
      )}
      {PHASE2.moderation && BACKEND.moderation && user?.role === 'cs_agent' && (
        <QueueRow review={review} />
      )}
    </article>
  )
}

/** UC16 bước 4: chuyển đánh giá vào hàng đợi sàng lọc (MH-19), hoặc mở mục đã có. */
function QueueRow({ review }: { review: ReviewSearchItem }) {
  const enqueue = useEnqueueReview()
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<QueueKind>('label')
  const [note, setNote] = useState('')
  const queue = enqueue.data ?? review.queue

  if (queue) {
    return (
      <div className="flex flex-wrap items-center gap-2.5 border-t border-line pt-2.5 text-sm">
        <QueueStatusBadge status={queue.status} />
        <Link className="link" to={`/cs/moderation?status=${queue.status}&item=${queue.id}`}>
          Mở trong hàng đợi sàng lọc
        </Link>
      </div>
    )
  }
  if (!open) {
    return (
      <div className="border-t border-line pt-2.5">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
          Chuyển vào hàng đợi
        </button>
      </div>
    )
  }
  return (
    <form
      className="flex flex-wrap items-end gap-2.5 border-t border-line pt-3"
      onSubmit={(e) => {
        e.preventDefault()
        enqueue.mutate({ review_id: review.id, kind, note: note.trim() || undefined })
      }}
    >
      <label className="field">
        <span className="text-[13px] font-semibold text-ink-2">Lý do chuyển</span>
        <select
          className="inp w-auto"
          value={kind}
          onChange={(e) => setKind(e.target.value as QueueKind)}
        >
          {QUEUE_KINDS.map((k) => (
            <option key={k} value={k}>
              {QUEUE_KIND_LABELS[k]}
            </option>
          ))}
        </select>
      </label>
      <label className="field min-w-0 flex-[1_1_220px]">
        <span className="text-[13px] font-semibold text-ink-2">Ghi chú</span>
        <input
          className="inp"
          value={note}
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ví dụ: nhãn Pin bị ngược nghĩa"
        />
      </label>
      <button type="submit" className="btn btn-pri" disabled={enqueue.isPending}>
        Chuyển
      </button>
      <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
        Hủy
      </button>
      {enqueue.error && (
        <p role="alert" className="ferr m-0 w-full">
          {queueErrorText(enqueue.error)}
        </p>
      )}
    </form>
  )
}
