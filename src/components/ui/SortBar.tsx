import { useId } from 'react'
import { sortText, type SortColumn, type SortOrder } from '@/lib/sort'
import type { ListControls } from '@/lib/use-list'

/**
 * Ô chọn sắp xếp của khu nhân viên: mỗi cột hai chiều. Dùng cho danh sách không phải bảng, và đi kèm
 * tiêu đề cột ở bảng để màn hẹp không phải cuộn ngang tìm cột.
 */
export function SortBar<K extends string>(props: {
  list: Pick<ListControls<K>, 'sort' | 'setSort'>
  columns: readonly SortColumn<K>[]
  /** Tên của thứ tự ban đầu, ví dụ "Mới nhất trước". */
  initial: string
}) {
  const { list } = props
  const id = useId()
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm whitespace-nowrap text-ink-2">
      Sắp xếp
      <select
        id={id}
        className="inp w-auto max-w-[min(260px,60vw)] font-semibold"
        value={list.sort ? `${list.sort.key}:${list.sort.order}` : ''}
        onChange={(e) => {
          const [key, order] = e.target.value.split(':') as [K, SortOrder]
          list.setSort(e.target.value ? { key, order } : null)
        }}
      >
        <option value="">{props.initial}</option>
        {props.columns.map((c) =>
          (['asc', 'desc'] as const).map((order) => (
            <option key={c.key + order} value={`${c.key}:${order}`}>
              {c.label}: {sortText(c, order)}
            </option>
          )),
        )}
      </select>
    </label>
  )
}
