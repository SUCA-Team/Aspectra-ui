import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { nextSort, sortRows, type SortColumn, type SortState, type SortValue } from './sort'

/** Số dòng mỗi trang cho người dùng chọn; API nhận tối đa 50 (quy ước dưới Bảng 5.51). */
export const PAGE_SIZES = [10, 20, 50] as const

/** Điều khiển của một danh sách, đủ cho ListFooter, SortBar và SortableTh. */
export interface ListControls<K extends string = string> {
  page: number
  size: number
  sizes: readonly number[]
  sort: SortState<K> | null
  setPage: (page: number, options?: { replace?: boolean }) => void
  setSize: (size: number) => void
  setSort: (sort: SortState<K> | null) => void
  toggleSort: (key: K) => void
}

interface ListOptions<K extends string> {
  defaultSize: number
  sizes?: readonly number[]
  /** Cột sắp xếp được; cột lạ trên URL thì bỏ qua. */
  columns?: readonly SortColumn<K>[]
  /** Tiền tố khi một màn có nhiều danh sách. */
  prefix?: string
  preventScrollReset?: boolean
}

/** Trang, số dòng và cột sắp xếp giữ trên URL: chia sẻ, tải lại hay quay lại đều giữ nguyên. */
export function useListParams<K extends string = never>(options: ListOptions<K>): ListControls<K> {
  const [params, setParams] = useSearchParams()
  const { prefix = '', sizes = PAGE_SIZES, defaultSize } = options
  const read = (name: string) => params.get(prefix + name)

  const sizeParam = Number(read('size'))
  const sortParam = read('sort')
  const column = options.columns?.find((c) => c.key === sortParam)
  const sort: SortState<K> | null = column
    ? { key: column.key, order: read('order') === 'desc' ? 'desc' : 'asc' }
    : null

  const patch = (next: Record<string, string | undefined>, replace = false) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        for (const [name, value] of Object.entries(next)) {
          if (value === undefined) p.delete(prefix + name)
          else p.set(prefix + name, value)
        }
        return p
      },
      { preventScrollReset: options.preventScrollReset, replace },
    )
  const setSort = (next: SortState<K> | null) =>
    patch({ sort: next?.key, order: next?.order, page: undefined })

  return {
    page: Math.max(1, Math.floor(Number(read('page'))) || 1),
    size: sizes.includes(sizeParam) ? sizeParam : defaultSize,
    sizes,
    sort,
    setPage: (n, o) => patch({ page: n > 1 ? String(n) : undefined }, o?.replace),
    setSize: (n) => patch({ size: String(n), page: undefined }),
    setSort,
    toggleSort: (key) => setSort(nextSort(sort, key)),
  }
}

/** Như useListParams nhưng giữ trong component: danh sách phụ nằm trong một khung nhỏ. */
export function useListState<K extends string = never>(
  options: Pick<ListOptions<K>, 'defaultSize' | 'sizes'>,
): ListControls<K> {
  const [state, setState] = useState({
    page: 1,
    size: options.defaultSize,
    sort: null as SortState<K> | null,
  })
  const setSort = (sort: SortState<K> | null) => setState((s) => ({ ...s, sort, page: 1 }))
  return {
    ...state,
    sizes: options.sizes ?? PAGE_SIZES,
    setPage: (page) => setState((s) => ({ ...s, page })),
    setSize: (size) => setState((s) => ({ ...s, size, page: 1 })),
    setSort,
    toggleSort: (key) => setSort(nextSort(state.sort, key)),
  }
}

/** Các dòng của trang đang xem, cho danh sách API trả trọn: sắp xếp rồi chia trang ở trình duyệt. */
export function pageRows<T, K extends string = never>(
  rows: readonly T[],
  list: Pick<ListControls<K>, 'page' | 'size' | 'sort'>,
  values?: Record<K, (row: T) => SortValue>,
): T[] {
  const sorted = list.sort && values ? sortRows(rows, values[list.sort.key], list.sort.order) : rows
  // Danh sách ngắn lại (lọc, xóa) thì về trang cuối thay vì trang rỗng.
  const page = Math.min(list.page, Math.max(1, Math.ceil(rows.length / list.size)))
  return sorted.slice((page - 1) * list.size, page * list.size)
}
