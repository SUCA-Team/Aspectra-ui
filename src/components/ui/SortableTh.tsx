import { sortText, type SortColumn } from '@/lib/sort'
import type { ListControls } from '@/lib/use-list'

/**
 * Tiêu đề cột sắp xếp được (khu nhân viên): bấm lần một thấp → cao, lần hai cao → thấp, lần ba về
 * thứ tự ban đầu. aria-sort cho trình đọc màn hình; mũi tên cho biết chiều đang dùng.
 */
export function SortableTh<K extends string>(props: {
  list: Pick<ListControls<K>, 'sort' | 'toggleSort'>
  column: SortColumn<K>
  /** Cột hẹp: ma trận, bảng nhỏ trong khung. */
  compact?: boolean
}) {
  const { list, column, compact } = props
  const order = list.sort?.key === column.key ? list.sort.order : null
  const next = order === null ? 'asc' : order === 'asc' ? 'desc' : null
  const align =
    column.align === 'right'
      ? 'justify-end'
      : column.align === 'center'
        ? 'justify-center'
        : 'text-left'
  return (
    <th
      scope="col"
      aria-sort={order === null ? 'none' : order === 'asc' ? 'ascending' : 'descending'}
      className={compact ? 'px-0 py-1' : 'px-1 py-1.5 whitespace-nowrap'}
    >
      <button
        type="button"
        onClick={() => list.toggleSort(column.key)}
        title={
          next
            ? `Sắp xếp theo ${column.label.toLowerCase()}: ${sortText(column, next)}`
            : 'Về thứ tự ban đầu'
        }
        className={`flex min-h-9 w-full cursor-pointer items-center gap-1.5 rounded-ctl border-0 font-bold max-md:min-h-touch ${
          compact ? 'px-1.5' : 'px-2'
        } ${align} ${order ? 'bg-sun text-on-sun' : 'bg-transparent text-ink-2 hover:bg-sun-soft'}`}
      >
        <span>{column.label}</span>
        <svg
          width="9"
          height="14"
          viewBox="0 0 10 14"
          aria-hidden="true"
          className="flex-none"
          fill="currentColor"
        >
          <path d="M5 0l4 5H1z" opacity={order === 'asc' ? 1 : order ? 0.25 : 0.4} />
          <path d="M5 14l4-5H1z" opacity={order === 'desc' ? 1 : order ? 0.25 : 0.4} />
        </svg>
      </button>
    </th>
  )
}
