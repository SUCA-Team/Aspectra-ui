import { useState } from 'react'
import { Link } from 'react-router'
import {
  useClaimItem,
  useQueueItem,
  useReleaseItem,
  type QueueEvent,
  type QueueItemDetail,
  type QueueLabel,
} from '@/api'
import { AspectIcon } from '@/components/aspects/AspectIcon'
import { OrderSummaryBox } from '@/components/review/OrderSummaryBox'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { Stars } from '@/components/ui/Stars'
import { ASPECT_LABELS, POLARITY_META } from '@/constants/aspects'
import {
  FEEDBACK_TARGET_LABELS,
  MODERATION_STATUS_LABELS,
  QUEUE_ACTION_LABELS,
  QUEUE_KIND_LABELS,
} from '@/constants/moderation'
import { formatDate, formatDateTime, formatPercent } from '@/lib/format'
import { isConflict, polarityName, queueErrorText, reasonText } from '@/lib/moderation'
import { QueueRiskBadge, QueueStatusBadge } from './QueueBadges'
import { ResolveForm } from './ResolveForm'

export interface QueueDetailProps {
  id: number
  backTo: string
  onClaimed: (item: QueueItemDetail) => void
  onReleased: (item: QueueItemDetail) => void
  onResolved: (item: QueueItemDetail) => void
  /** Người khác vừa thao tác trên mục này (UC17 luồng 3a). */
  onConflict: (message: string) => void
}

/** Một bình luận trong hàng đợi và việc làm được ở trạng thái hiện tại (UC17 bước 2, 3). */
export function QueueDetail(props: QueueDetailProps) {
  const query = useQueueItem(props.id)
  if (query.isError) return <ErrorNote error={query.error} onRetry={() => void query.refetch()} />
  if (!query.data) return <div className="blk h-96 animate-pulse" aria-busy="true" />
  return <Loaded {...props} item={query.data} />
}

function Loaded({ item, ...props }: QueueDetailProps & { item: QueueItemDetail }) {
  const { review } = item
  const [order, setOrder] = useState(false)
  return (
    <article aria-labelledby="h-item" className="blk flex min-w-0 flex-col gap-5 p-5 md:p-6">
      <Link to={props.backTo} className="link -mb-2 text-[13px] lg:hidden">
        ← Danh sách
      </Link>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <QueueStatusBadge status={item.status} />
          <QueueRiskBadge risk={item.risk} />
          <span className="text-[13px] text-muted">{QUEUE_KIND_LABELS[item.kind]}</span>
        </div>
        <h2 id="h-item" className="h2">
          {review.product.name}
        </h2>
        <p className="m-0 text-[13px] text-ink-2">
          <Stars value={review.star} /> ·{' '}
          {review.source === 'user'
            ? `${review.created_at ? `${formatDate(review.created_at)} · ` : ''}Người mua trên Aspectra`
            : 'Dữ liệu lịch sử'}{' '}
          · Bình luận #{review.id}
        </p>
      </header>

      <blockquote className="m-0 rounded-ctl bg-page px-4 py-3.5 text-base leading-relaxed">
        {review.content}
      </blockquote>

      <dl className="m-0 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
        <dt className="text-muted">Vì sao vào hàng đợi</dt>
        <dd className="m-0">
          <ul className="m-0 flex list-none flex-col gap-1 p-0 font-semibold">
            {item.reasons.map((r) => (
              <li key={`${r.code}-${r.aspect ?? ''}`}>{reasonText(r, item)}</li>
            ))}
          </ul>
        </dd>
        <dt className="text-muted">Trên cửa hàng</dt>
        <dd className="m-0">{MODERATION_STATUS_LABELS[review.moderation_status]}</dd>
        {!item.is_mine && (
          <>
            <dt className="text-muted">Đối tượng phản hồi</dt>
            <dd className="m-0">{FEEDBACK_TARGET_LABELS[review.feedback_target]}</dd>
          </>
        )}
        {item.assignee && item.status === 'in_progress' && (
          <>
            <dt className="text-muted">Người xử lý</dt>
            <dd className="m-0">
              {item.is_mine ? 'Bạn' : item.assignee.full_name}
              {item.claimed_at && ` · nhận lúc ${formatDateTime(item.claimed_at)}`}
            </dd>
          </>
        )}
      </dl>

      {review.has_order && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-expanded={order}
            className="link cursor-pointer self-start border-0 bg-transparent p-0 text-sm"
            onClick={() => setOrder((v) => !v)}
          >
            {order ? 'Ẩn đơn liên quan' : 'Mở đơn liên quan'}
          </button>
          {order && <OrderSummaryBox reviewId={review.id} />}
        </div>
      )}

      {item.is_mine ? (
        <ResolveForm
          key={item.id}
          item={item}
          onResolved={props.onResolved}
          onConflict={props.onConflict}
        />
      ) : (
        <ReadOnlyLabels labels={item.labels} />
      )}
      {item.resolution && <Resolution item={item} />}
      <Handover item={item} {...props} />
      <History events={item.history} item={item} />
    </article>
  )
}

/** Nhận, nhận thay hoặc trả lại, tùy quyền máy chủ báo (can_claim, is_mine). */
function Handover({
  item,
  onClaimed,
  onReleased,
  onConflict,
}: QueueDetailProps & { item: QueueItemDetail }) {
  const claim = useClaimItem()
  const release = useReleaseItem()
  const error = claim.error ?? release.error
  const onError = (e: unknown) => {
    if (isConflict(e)) onConflict(queueErrorText(e))
  }
  return (
    <>
      {item.can_claim && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <button
            type="button"
            className="btn btn-pri"
            disabled={claim.isPending}
            onClick={() => claim.mutate(item.id, { onSuccess: onClaimed, onError })}
          >
            {item.status === 'pending' ? 'Nhận xử lý' : 'Nhận thay'}
          </button>
          <span className="text-[13px] text-muted">
            {item.status === 'pending'
              ? 'Nhận rồi mới sửa nhãn và duyệt được, để hai người không làm cùng một mục.'
              : `${item.assignee?.full_name} đã giữ mục này quá lâu.`}
          </span>
        </div>
      )}
      {item.status === 'in_progress' && !item.is_mine && !item.can_claim && (
        <p className="note info m-0">{item.assignee?.full_name} đang xử lý bình luận này.</p>
      )}
      {item.is_mine && (
        <button
          type="button"
          className="link -mt-2 cursor-pointer self-start border-0 bg-transparent p-0 text-sm"
          disabled={release.isPending}
          onClick={() => release.mutate(item.id, { onSuccess: onReleased, onError })}
        >
          Trả lại hàng đợi
        </button>
      )}
      {error && !isConflict(error) && <ErrorNote error={error} />}
    </>
  )
}

function ReadOnlyLabels({ labels }: { labels: QueueLabel[] }) {
  if (labels.length === 0) return null
  return (
    <section aria-labelledby="h-labels" className="flex flex-col gap-2">
      <h3 id="h-labels" className="h3">
        Nhãn khía cạnh
      </h3>
      <ul className="m-0 flex list-none flex-col p-0">
        {labels.map((l) => (
          <li
            key={l.aspect}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line py-2.5 text-sm first:border-t-0"
          >
            <AspectIcon aspect={l.aspect} size={17} className="text-primary" />
            <span className="min-w-28 font-semibold">{ASPECT_LABELS[l.aspect]}</span>
            <span className={`pill ${l.polarity ? POLARITY_META[l.polarity].pillClass : 'p-unc'}`}>
              {l.polarity && POLARITY_META[l.polarity].symbol} {polarityName(l.polarity)}
            </span>
            <span className="text-[13px] text-muted">{labelNote(l)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function labelNote(l: QueueLabel) {
  const parts: string[] = []
  if (l.review_status === 'corrected')
    parts.push(`Đã sửa, mô hình: ${polarityName(l.model_polarity)}`)
  else if (l.confidence !== null)
    parts.push(`Tin cậy ${formatPercent(l.confidence)}${l.below_tau ? ', dưới ngưỡng' : ''}`)
  if (l.review_status === 'confirmed') parts.push('Đã xác nhận')
  if (l.review_status === 'pending') parts.push('Chờ xác nhận')
  return parts.join(' · ')
}

function Resolution({ item }: { item: QueueItemDetail }) {
  const r = item.resolution!
  return (
    <section
      aria-labelledby="h-result"
      className="flex flex-col gap-1.5 rounded-ctl bg-pos-bg px-4 py-3.5 text-sm text-pos-fg"
    >
      <h3 id="h-result" className="h3">
        Kết quả: {QUEUE_ACTION_LABELS[r.action]}
        {r.target && ` (${FEEDBACK_TARGET_LABELS[r.target]})`}
      </h3>
      {r.reason && <p className="m-0">{r.reason}</p>}
      {r.changed_labels > 0 && (
        <p className="m-0">{r.changed_labels} nhãn đã sửa, lưu làm dữ liệu cải thiện mô hình.</p>
      )}
      <p className="m-0">
        {r.resolver.full_name} · {formatDateTime(r.resolved_at)}
      </p>
    </section>
  )
}

function eventText(e: QueueEvent, item: QueueItemDetail) {
  switch (e.type) {
    case 'created':
      return e.actor ? `${e.actor} chuyển vào hàng đợi` : 'Hệ thống đưa vào hàng đợi'
    case 'claimed':
      return `${e.actor} nhận xử lý`
    case 'released':
      return `${e.actor} trả lại hàng đợi`
    case 'resolved':
      return `${e.actor}: ${item.resolution ? QUEUE_ACTION_LABELS[item.resolution.action].toLowerCase() : 'xử lý xong'}`
  }
}

function History({ events, item }: { events: QueueEvent[]; item: QueueItemDetail }) {
  return (
    <section aria-labelledby="h-history" className="flex flex-col gap-2 border-t border-line pt-4">
      <h3 id="h-history" className="h3">
        Lịch sử
      </h3>
      <ol className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
        {events.map((e) => (
          <li key={`${e.type}-${e.created_at}`} className="flex flex-wrap justify-between gap-x-4">
            <span>
              {eventText(e, item)}
              {e.note && e.type !== 'resolved' && <span className="text-muted"> · {e.note}</span>}
            </span>
            <span className="text-muted">{formatDateTime(e.created_at)}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
