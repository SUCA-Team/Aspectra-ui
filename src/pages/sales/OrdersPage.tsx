import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useStaffOrders, type StaffOrderColumn, type StaffOrderSummary } from '@/api'
import { OrderStatusBadge } from '@/components/orders/StatusBadge'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { SortableTh } from '@/components/ui/SortableTh'
import { SortBar } from '@/components/ui/SortBar'
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/constants/orders'
import { formatDayTime, formatVnd } from '@/lib/format'
import { paymentText, WAITING_ALERT_MINUTES, waitingMinutes, waitingText } from '@/lib/orders'
import type { SortColumn } from '@/lib/sort'
import { useListParams } from '@/lib/use-list'

/**
 * MH-12 · Bán hàng: danh sách đơn — UC28 (Bảng 5.52).
 * Thẻ đếm theo trạng thái và số đơn cần hoàn tiền (counts); bảng đơn lọc theo trạng thái, tìm theo
 * mã, sắp theo thời gian chờ (waiting_longest | newest) hoặc theo từng cột (BS-42); nhãn cần hoàn
 * tiền; phân trang, chọn số đơn mỗi trang.
 * Đơn chờ thanh toán không có trong danh sách. Trạng thái riêng: không có đơn chờ xử lý.
 */

const TABS: (OrderStatus | 'all')[] = [
  'all',
  'pending_confirmation',
  'confirmed',
  'shipping',
  'delivered',
  'cancelled',
]
const NEXT_ACTION: Partial<Record<OrderStatus, string>> = {
  pending_confirmation: 'Kiểm tra và xác nhận →',
  confirmed: 'Bàn giao vận chuyển →',
  shipping: 'Cập nhật đã giao →',
}
const COLUMNS: SortColumn<StaffOrderColumn>[] = [
  { key: 'code', label: 'Mã đơn', kind: 'text' },
  { key: 'created_at', label: 'Đặt lúc', kind: 'date' },
  { key: 'customer_name', label: 'Người nhận', kind: 'text' },
  { key: 'total', label: 'Tổng tiền', kind: 'number', align: 'right' },
  {
    key: 'status',
    label: 'Trạng thái',
    kind: 'number',
    ends: ['chờ xác nhận', 'đã hủy'],
  },
  {
    key: 'payment',
    label: 'Thanh toán',
    kind: 'number',
    ends: ['chưa thanh toán', 'đã hoàn tiền'],
  },
]

export default function OrdersPage() {
  const [params, setParams] = useSearchParams()
  // Mặc định mở tab chờ xác nhận — việc cần làm trước (board MH-12).
  const statusParam = params.get('status') ?? 'pending_confirmation'
  const tab = (TABS as string[]).includes(statusParam)
    ? (statusParam as OrderStatus | 'all')
    : 'all'
  const q = params.get('q') ?? ''
  const paging = useListParams({ defaultSize: 20, columns: COLUMNS })
  const { sort } = paging

  const list = useStaffOrders({
    status: tab === 'all' ? undefined : tab,
    q: q || undefined,
    // Theo thời điểm đặt thì dùng tham số sort của Bảng 5.51; cột khác dùng sort_by, order.
    ...(sort && sort.key !== 'created_at'
      ? { sort_by: sort.key, order: sort.order }
      : { sort: sort?.order === 'desc' ? ('newest' as const) : ('waiting_longest' as const) }),
    page: paging.page,
    size: paging.size,
  })
  const oldestPending = useStaffOrders({
    status: 'pending_confirmation',
    sort: 'waiting_longest',
    size: 1,
  }).data?.items[0]

  const update = (patch: Record<string, string | undefined>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined) next.delete(k)
        else next.set(k, v)
      }
      next.delete('page')
      return next
    })

  const counts = list.data?.counts
  const total = counts
    ? (['pending_confirmation', 'confirmed', 'shipping', 'delivered', 'cancelled'] as const).reduce(
        (s, k) => s + (counts[k] ?? 0),
        0,
      )
    : undefined

  return (
    <div data-screen="MH-12" className="flex flex-col gap-5.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-page">Đơn hàng</h1>
        <SearchByCode initial={q} onSearch={(code) => update({ q: code || undefined })} />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Chờ xác nhận"
          value={counts?.pending_confirmation}
          tone="text-primary"
          note={
            oldestPending
              ? `Lâu nhất: ${waitingText(oldestPending.created_at).replace('Chờ ', '')}`
              : 'Không còn đơn tồn'
          }
        />
        <StatCard label="Đã xác nhận" value={counts?.confirmed} note="Chờ bàn giao vận chuyển" />
        <StatCard label="Đang giao" value={counts?.shipping} note="Chờ cập nhật đã giao" />
        <StatCard
          label="Cần hoàn tiền"
          value={counts?.refund_pending}
          tone="text-neg-fg"
          note="Đơn hủy đã thanh toán"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div role="tablist" aria-label="Lọc theo trạng thái" className="flex flex-wrap gap-1.5">
          {TABS.map((key) => {
            const on = tab === key
            const n = key === 'all' ? total : counts?.[key]
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => update({ status: key })}
                className={`h-ctl cursor-pointer rounded-full border px-4 text-sm ${
                  on
                    ? 'border-sun-strong bg-sun font-bold text-on-sun'
                    : 'border-line-strong bg-white font-semibold text-ink-2'
                }`}
              >
                {key === 'all' ? 'Tất cả' : ORDER_STATUS_LABELS[key]}
                {n !== undefined && ` (${n})`}
              </button>
            )
          })}
        </div>
        <SortBar list={paging} columns={COLUMNS} initial="Chờ lâu nhất trước" />
      </div>

      <div className="table-scroll">
        {list.isError ? (
          <div className="p-4">
            <ErrorNote error={list.error} onRetry={() => void list.refetch()} />
          </div>
        ) : !list.data ? (
          <div className="h-60 animate-pulse" aria-busy="true" />
        ) : list.data.total === 0 ? (
          tab === 'pending_confirmation' && !q ? (
            <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
              <span
                aria-hidden="true"
                className="flex size-13 items-center justify-center rounded-full bg-pos-bg text-2xl font-bold text-pos-fg"
              >
                ✓
              </span>
              <strong className="text-xl">Đã xử lý hết đơn chờ xác nhận</strong>
              <p className="m-0 text-ink-2">
                Đơn mới sẽ xuất hiện ở đây. Xem các đơn đang giao để cập nhật trạng thái đã giao.
              </p>
            </div>
          ) : (
            <p className="m-0 px-4 py-10 text-center text-ink-2">
              {q ? `Không có đơn nào có mã chứa “${q}”.` : 'Không có đơn nào ở trạng thái này.'}
            </p>
          )
        ) : (
          <>
            <table className="w-full min-w-[900px] border-collapse">
              <thead>
                <tr className="bg-page text-left text-ink-2">
                  {COLUMNS.map((c) => (
                    <SortableTh key={c.key} list={paging} column={c} />
                  ))}
                  <th scope="col" className="px-3 py-3">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((o) => (
                  <OrderRow key={o.id} order={o} />
                ))}
              </tbody>
            </table>
            <ListFooter
              inTable
              list={paging}
              total={list.data.total}
              noun="đơn"
              stale={list.isPlaceholderData}
            />
          </>
        )}
      </div>
    </div>
  )
}

function StatCard(props: { label: string; value?: number; note: string; tone?: string }) {
  return (
    <div className="rounded-blk bg-white px-5 py-4 shadow-[0_1px_2px_rgb(27_53_101/0.06)]">
      <div className="mb-1.5 text-sm text-muted">{props.label}</div>
      <div className={`text-[28px] leading-tight font-bold ${props.tone ?? 'text-ink'}`}>
        {props.value ?? '–'}
      </div>
      <div className="text-[13px] text-muted">{props.note}</div>
    </div>
  )
}

function OrderRow({ order }: { order: StaffOrderSummary }) {
  const action = NEXT_ACTION[order.status]
  const waiting = order.status === 'pending_confirmation'
  const late = waiting && waitingMinutes(order.created_at) >= WAITING_ALERT_MINUTES
  return (
    <tr className="border-t border-line">
      <td className="px-3 py-3.5 font-bold whitespace-nowrap">{order.code}</td>
      <td className="px-3 py-3.5">
        <span className="block whitespace-nowrap text-ink-2">
          {formatDayTime(order.created_at)}
        </span>
        {waiting && (
          <span
            className={`text-[13px] font-bold whitespace-nowrap ${late ? 'text-neg-fg' : 'text-muted'}`}
          >
            {waitingText(order.created_at)}
          </span>
        )}
      </td>
      <td className="px-3 py-3.5">{order.customer_name}</td>
      <td className="px-3 py-3.5 text-right font-bold whitespace-nowrap">
        {formatVnd(order.total)}
      </td>
      <td className="px-3 py-3.5">
        <OrderStatusBadge status={order.status} />
      </td>
      <td className="px-3 py-3.5">
        <span className="block text-sm text-ink-2">
          {paymentText(order.payment_method, order.payment_status)}
        </span>
        {order.refund_pending && (
          <span className="mt-1 inline-block rounded-md bg-neg-bg px-2 py-0.5 text-xs font-bold text-neg-fg">
            Cần hoàn tiền
          </span>
        )}
      </td>
      <td className="py-2.5 pr-3 text-right">
        <Link
          to={`/sales/orders/${order.id}`}
          className={`btn px-3 whitespace-nowrap ${action || order.refund_pending ? 'btn-pri' : 'btn-ghost'}`}
        >
          {action ?? (order.refund_pending ? 'Xử lý hoàn tiền →' : 'Xem')}
        </Link>
      </td>
    </tr>
  )
}

function SearchByCode({
  initial,
  onSearch,
}: {
  initial: string
  onSearch: (code: string) => void
}) {
  const [value, setValue] = useState(initial)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSearch(value.trim())
  }
  return (
    <form role="search" onSubmit={submit} className="flex gap-2">
      <label htmlFor="order-code" className="sr-only">
        Tìm theo mã đơn
      </label>
      <input
        id="order-code"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Tìm theo mã đơn"
        className="inp w-60 max-w-[50vw]"
      />
      <button type="submit" className="btn btn-pri">
        Tìm
      </button>
    </form>
  )
}
