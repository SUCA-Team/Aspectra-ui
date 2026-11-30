/** Sắp xếp danh sách theo cột, dùng chung cho giao diện và mock API. */
export type SortOrder = 'asc' | 'desc'
export interface SortState<K extends string = string> {
  key: K
  order: SortOrder
}
export type SortValue = string | number | boolean | null | undefined

/** Loại cột quyết định cách gọi hai chiều sắp xếp. */
export type SortKind = 'number' | 'text' | 'date'
const SORT_TEXT: Record<SortKind, [string, string]> = {
  number: ['thấp', 'cao'],
  text: ['A', 'Z'],
  date: ['cũ', 'mới'],
}

/** Một cột sắp xếp được, dùng chung cho tiêu đề bảng (SortableTh) và ô chọn (SortBar). */
export interface SortColumn<K extends string = string> {
  key: K
  label: string
  kind: SortKind
  align?: 'left' | 'right' | 'center'
  /** Hai đầu của thứ tự khi không phải số, chữ hay ngày, ví dụ tiến trình của trạng thái. */
  ends?: [string, string]
}

/** "thấp → cao", "mới → cũ", "chờ xác nhận → đã hủy". */
export function sortText(column: SortColumn, order: SortOrder): string {
  const [from, to] = column.ends ?? SORT_TEXT[column.kind]
  return order === 'asc' ? `${from} → ${to}` : `${to} → ${from}`
}

const isEmpty = (v: SortValue) => v === null || v === undefined || v === ''

/** Giá trị trống luôn nằm cuối, bất kể chiều sắp xếp. */
export function compareValues(a: SortValue, b: SortValue, order: SortOrder): number {
  if (isEmpty(a) || isEmpty(b)) return Number(isEmpty(a)) - Number(isEmpty(b))
  const diff =
    typeof a === 'string' && typeof b === 'string'
      ? a.localeCompare(b, 'vi', { numeric: true })
      : Number(a) - Number(b)
  return order === 'asc' ? diff : -diff
}

/** Bản sao đã sắp xếp; bằng nhau thì giữ thứ tự ban đầu. */
export function sortRows<T>(rows: readonly T[], get: (row: T) => SortValue, order: SortOrder): T[] {
  return [...rows].sort((a, b) => compareValues(get(a), get(b), order))
}

/** Bấm tiêu đề cột: thấp → cao, rồi cao → thấp, rồi bỏ sắp xếp. */
export function nextSort<K extends string>(
  current: SortState<K> | null,
  key: K,
): SortState<K> | null {
  if (current?.key !== key) return { key, order: 'asc' }
  return current.order === 'asc' ? { key, order: 'desc' } : null
}
