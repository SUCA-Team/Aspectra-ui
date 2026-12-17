import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  useClaimItem,
  useReviewQueue,
  type QueueColumn,
  type QueueItem,
  type QueueItemDetail,
} from '@/api'
import { SearchIcon } from '@/components/icons'
import { QueueRiskBadge } from '@/components/moderation/QueueBadges'
import { QueueDetail } from '@/components/moderation/QueueDetail'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { SortBar } from '@/components/ui/SortBar'
import {
  QUEUE_ACTION_LABELS,
  QUEUE_KIND_LABELS,
  QUEUE_KINDS,
  QUEUE_STATUS_LABELS,
  QUEUE_STATUSES,
  type QueueAction,
  type QueueStatus,
} from '@/constants/moderation'
import { formatDateTime } from '@/lib/format'
import { queueErrorText, reasonText } from '@/lib/moderation'
import type { SortColumn } from '@/lib/sort'
import { useListParams } from '@/lib/use-list'

/**
 * MH-19 · CSKH: hàng đợi sàng lọc — UC17 (Bảng 5.52, B.7).
 * Ba trạng thái cần xử lý, đang xử lý, đã xử lý (BS-43) và ba nhóm của báo cáo; xếp theo mức rủi ro;
 * nhận xử lý rồi mới làm bốn thao tác duyệt, sửa rồi duyệt, chuyển bộ phận, từ chối kèm lý do; trả
 * lại hàng đợi. Mục vừa được người khác xử lý: báo và sang mục kế tiếp (luồng 3a).
 * Bộ lọc, trang và mục đang mở giữ trên URL. Trạng thái riêng: hết mục trong nhóm.
 */

const COLUMNS: SortColumn<QueueColumn>[] = [
  { key: 'risk', label: 'Mức rủi ro', kind: 'number' },
  { key: 'created_at', label: 'Vào hàng đợi', kind: 'date' },
  { key: 'updated_at', label: 'Cập nhật', kind: 'date' },
  { key: 'star', label: 'Số sao', kind: 'number' },
  { key: 'product', label: 'Sản phẩm', kind: 'text' },
]
const DEFAULT_ORDER: Record<QueueStatus, string> = {
  pending: 'Rủi ro cao trước',
  in_progress: 'Của tôi trước',
  resolved: 'Mới xử lý trước',
}
const STATUS_HINTS: Record<QueueStatus, string> = {
  pending: 'Chưa ai nhận',
  in_progress: 'Đã có người nhận',
  resolved: 'Đã duyệt hoặc từ chối',
}
const RESULT_TEXT: Record<QueueAction, string> = {
  approve: 'Đã duyệt. Nhãn được tính ở lượt phân tích kế tiếp.',
  correct: 'Đã sửa nhãn và duyệt. Nhãn mới được tính ở lượt phân tích kế tiếp.',
  retarget: 'Đã đổi đối tượng phản hồi.',
  reject: 'Đã từ chối. Bình luận không hiển thị trên cửa hàng.',
}

export default function ModerationQueuePage() {
  const [params, setParams] = useSearchParams()
  const status = QUEUE_STATUSES.find((s) => s === params.get('status')) ?? 'pending'
  const kind = QUEUE_KINDS.find((k) => k === params.get('kind'))
  const q = params.get('q') ?? ''
  const mine = status !== 'pending' && params.get('mine') === 'true'
  const opened = Number(params.get('item')) || null
  const paging = useListParams({ defaultSize: 10, columns: COLUMNS })
  const [notice, setNotice] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null)

  const list = useReviewQueue({
    status,
    kind,
    q: q || undefined,
    mine: mine || undefined,
    sort_by: paging.sort?.key,
    order: paging.sort?.order,
    page: paging.page,
    size: paging.size,
  })
  const next = useReviewQueue({ status: 'pending', kind, size: 1 }).data?.items[0]
  const claim = useClaimItem()

  /** Đổi bộ lọc thì về trang đầu và bỏ mục đang mở. */
  const update = (patch: Record<string, string | undefined>) =>
    setParams((prev) => {
      const p = new URLSearchParams(prev)
      p.delete('page')
      p.delete('item')
      for (const [k, v] of Object.entries(patch)) {
        if (v) p.set(k, v)
        else p.delete(k)
      }
      return p
    })
  const linkTo = (item: number | null) => {
    const p = new URLSearchParams(params)
    if (item === null) p.delete('item')
    else p.set('item', String(item))
    return `?${p}`
  }

  const onClaimed = (item: QueueItemDetail) => {
    setNotice(null)
    update({ status: 'in_progress', mine: undefined, item: String(item.id) })
  }
  const onReleased = () => {
    setNotice({ tone: 'ok', text: 'Đã trả bình luận về hàng đợi.' })
    update({})
  }
  // UC17 bước 4: xử lý xong thì sang mục kế tiếp của danh sách.
  const onResolved = (item: QueueItemDetail) => {
    setNotice({ tone: 'ok', text: RESULT_TEXT[item.resolution!.action] })
    update({})
  }
  const onConflict = (text: string) => {
    setNotice({ tone: 'warn', text: `${text} Đã chuyển sang mục kế tiếp.` })
    update({})
  }
  const claimNext = () => {
    if (!next) return
    claim.mutate(next.id, {
      onSuccess: onClaimed,
      onError: (e) => setNotice({ tone: 'warn', text: queueErrorText(e) }),
    })
  }

  const counts = list.data?.counts
  const selected = opened ?? (list.isPlaceholderData ? null : (list.data?.items[0]?.id ?? null))

  return (
    <div data-screen="MH-19" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="title-page">Hàng đợi sàng lọc</h1>
          {list.data && (
            <p className="mt-0.5 mb-0 text-sm text-muted">
              Hôm nay bạn đã xử lý {list.data.my_resolved_today} bình luận
            </p>
          )}
        </div>
        <button
          type="button"
          className="btn btn-pri"
          disabled={!next || claim.isPending}
          onClick={claimNext}
        >
          Nhận mục kế tiếp
        </button>
      </div>

      <div role="tablist" aria-label="Trạng thái xử lý" className="grid grid-cols-3 gap-2 md:gap-4">
        {QUEUE_STATUSES.map((s) => {
          const on = s === status
          return (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => update({ status: s === 'pending' ? undefined : s, mine: undefined })}
              className={`flex cursor-pointer flex-col items-start rounded-blk border-2 px-3 py-3 text-left md:px-5 md:py-4 ${
                on
                  ? 'border-sun-strong bg-sun text-on-sun'
                  : 'border-transparent bg-white text-ink shadow-[0_1px_2px_rgb(27_53_101/0.06)] hover:border-sun-strong'
              }`}
            >
              <span className={`text-sm ${on ? 'font-bold' : 'font-semibold'}`}>
                {QUEUE_STATUS_LABELS[s]}
              </span>
              <span className="text-[28px] leading-tight font-bold">{counts?.[s] ?? '–'}</span>
              <span className={`text-[13px] max-md:hidden ${on ? '' : 'text-muted'}`}>
                {STATUS_HINTS[s]}
              </span>
            </button>
          )
        })}
      </div>

      <div className={`flex flex-wrap items-center gap-2.5 ${opened ? 'max-lg:hidden' : ''}`}>
        <SearchBox key={q} initial={q} onSearch={(v) => update({ q: v || undefined })} />
        <div role="group" aria-label="Nhóm" className="flex flex-wrap gap-1.5">
          {[undefined, ...QUEUE_KINDS].map((k) => (
            <button
              key={k ?? 'all'}
              type="button"
              aria-pressed={kind === k}
              className={`chip ${kind === k ? 'border-sun-strong bg-sun font-bold text-on-sun' : ''}`}
              onClick={() => update({ kind: k })}
            >
              {k ? QUEUE_KIND_LABELS[k] : 'Tất cả nhóm'}
            </button>
          ))}
        </div>
        {status !== 'pending' && (
          <label className="flex min-h-ctl items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={mine}
              onChange={(e) => update({ mine: e.target.checked ? 'true' : undefined })}
            />
            Chỉ mục của tôi
          </label>
        )}
        <div className="ml-auto">
          <SortBar list={paging} columns={COLUMNS} initial={DEFAULT_ORDER[status]} />
        </div>
      </div>

      {notice && (
        <p
          role={notice.tone === 'ok' ? 'status' : 'alert'}
          className={`note m-0 ${notice.tone === 'ok' ? 'ok' : 'warn'}`}
        >
          {notice.text}
        </p>
      )}

      {list.isError ? (
        <ErrorNote error={list.error} onRetry={() => void list.refetch()} />
      ) : !list.data ? (
        <div className="blk h-80 animate-pulse" aria-busy="true" />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(300px,360px)_minmax(0,1fr)]">
          <section
            aria-label="Danh sách bình luận"
            className={`flex flex-col gap-2.5 ${opened ? 'max-lg:hidden' : ''}`}
          >
            {list.data.total === 0 ? (
              <EmptyState status={status} filtered={Boolean(kind || q || mine)} />
            ) : (
              <>
                {list.data.items.map((item) => (
                  <QueueCard
                    key={item.id}
                    item={item}
                    to={linkTo(item.id)}
                    selected={item.id === selected}
                    opened={opened !== null}
                  />
                ))}
                <ListFooter
                  list={paging}
                  total={list.data.total}
                  noun="bình luận"
                  stale={list.isPlaceholderData}
                />
              </>
            )}
          </section>
          {selected !== null && (
            <div className={opened ? '' : 'max-lg:hidden'}>
              <QueueDetail
                key={selected}
                id={selected}
                backTo={linkTo(null)}
                onClaimed={onClaimed}
                onReleased={onReleased}
                onResolved={onResolved}
                onConflict={onConflict}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function QueueCard(props: {
  item: QueueItem
  to: string
  selected: boolean
  /** Người dùng đã mở mục; chưa mở thì màn hẹp chỉ có danh sách nên không tô mục nào. */
  opened: boolean
}) {
  const { item, to, selected } = props
  return (
    <Link
      to={to}
      aria-current={selected ? 'true' : undefined}
      className={`flex flex-col gap-1.5 rounded-blk border-2 px-4 py-3.5 ${
        !selected
          ? 'border-line bg-white hover:border-line-strong'
          : props.opened
            ? 'border-sun-strong bg-sun-soft'
            : 'border-line bg-white lg:border-sun-strong lg:bg-sun-soft'
      }`}
    >
      <span className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <strong className="text-sm">{item.review.product.name}</strong>
        <QueueRiskBadge risk={item.risk} />
      </span>
      <span className="line-clamp-2 text-sm">{item.review.content}</span>
      <span className="text-[13px] text-ink-2">{reasonText(item.reasons[0]!, item)}</span>
      <span className="text-xs text-muted">{progressText(item)}</span>
    </Link>
  )
}

/** Ai đang giữ hoặc đã làm gì, lúc nào. */
function progressText(item: QueueItem) {
  if (item.resolution) {
    const r = item.resolution
    return `${QUEUE_ACTION_LABELS[r.action]} · ${r.resolver.full_name} · ${formatDateTime(r.resolved_at)}`
  }
  if (item.status === 'in_progress')
    return `${item.is_mine ? 'Bạn' : item.assignee?.full_name} đang xử lý · từ ${formatDateTime(item.claimed_at!)}`
  return `Vào hàng đợi ${formatDateTime(item.created_at)}`
}

function EmptyState({ status, filtered }: { status: QueueStatus; filtered: boolean }) {
  return (
    <div className="blk flex flex-col items-center gap-1.5 px-5 py-10 text-center">
      <strong className="text-base">
        {filtered
          ? 'Không có bình luận khớp bộ lọc'
          : status === 'pending'
            ? 'Đã xử lý hết'
            : status === 'in_progress'
              ? 'Chưa có bình luận đang xử lý'
              : 'Chưa xử lý bình luận nào'}
      </strong>
      <p className="m-0 text-sm text-ink-2">
        {filtered
          ? 'Thử chọn tất cả nhóm hoặc bỏ từ khóa.'
          : status === 'pending'
            ? 'Bình luận mới cần sàng lọc sẽ xuất hiện ở đây.'
            : 'Bấm "Nhận mục kế tiếp" để bắt đầu.'}
      </p>
    </div>
  )
}

function SearchBox({ initial, onSearch }: { initial: string; onSearch: (v: string) => void }) {
  const [value, setValue] = useState(initial)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSearch(value.trim())
  }
  return (
    <form
      role="search"
      onSubmit={submit}
      className="flex h-ctl min-w-0 flex-[1_1_220px] items-center gap-2 rounded-ctl border border-line-strong bg-white px-3 lg:max-w-[300px]"
    >
      <SearchIcon size={18} className="text-muted" />
      <label htmlFor="queue-q" className="sr-only">
        Tìm trong hàng đợi
      </label>
      <input
        id="queue-q"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Nội dung hoặc tên máy"
        className="-my-px min-w-0 flex-1 self-stretch border-0 bg-transparent outline-0"
      />
    </form>
  )
}
