import type { OrderDetail } from '@/api'
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/constants/orders'
import { formatDayTime } from '@/lib/format'

const FLOW: OrderStatus[] = ['pending_confirmation', 'confirmed', 'shipping', 'delivered']

/**
 * Dòng thời gian trạng thái đơn (MH-10, MH-13): bốn bước chờ xác nhận → đã xác nhận → đang giao →
 * đã giao, thời điểm lấy từ lịch sử trạng thái. Đơn đã hủy dừng ở bước cuối cùng đạt được.
 */
export function OrderTimeline({ order }: { order: OrderDetail }) {
  const reachedAt = new Map<OrderStatus, string>()
  for (const h of order.history) reachedAt.set(h.to_status, h.created_at)
  const cancelEvent = order.history.find((h) => h.to_status === 'cancelled')
  const lastReached =
    order.status === 'cancelled' ? (cancelEvent?.from_status ?? null) : order.status
  const reachedIndex = lastReached ? FLOW.indexOf(lastReached) : -1

  return (
    <ol aria-label="Lịch sử trạng thái" className="m-0 grid list-none grid-cols-4 gap-2.5 p-0">
      {FLOW.map((status, i) => {
        const done = i <= reachedIndex
        const at = reachedAt.get(status)
        return (
          <li
            key={status}
            className="flex flex-col gap-2"
            aria-current={i === reachedIndex ? 'step' : undefined}
          >
            <span className={`h-1.5 rounded-full ${done ? 'bg-primary' : 'bg-line'}`} />
            <strong className={`text-[13px] md:text-sm ${done ? 'text-ink' : 'text-muted'}`}>
              {ORDER_STATUS_LABELS[status]}
            </strong>
            <span className="text-xs text-muted md:text-[13px]">
              {done && at ? formatDayTime(at) : '—'}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
