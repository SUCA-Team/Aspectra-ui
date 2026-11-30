import { useEffect, useId } from 'react'
import { rangeText } from '@/lib/pagination'
import type { ListControls } from '@/lib/use-list'
import { Pagination } from './Pagination'

/** Chân của mọi danh sách: đang hiện dòng nào, chọn số dòng mỗi trang, phân trang theo số. */
export function ListFooter(props: {
  list: Pick<ListControls, 'page' | 'size' | 'sizes' | 'setPage' | 'setSize'>
  total: number
  noun: string
  label?: string
  /** Đang hiện tạm dữ liệu cũ trong lúc tải: `total` chưa chắc đúng. */
  stale?: boolean
  /** Nằm trong khung bảng cuộn ngang: có viền trên và đứng yên khi cuộn bảng. */
  inTable?: boolean
}) {
  const { list, total, stale = false } = props
  const id = useId()
  const pages = Math.max(1, Math.ceil(total / list.size))
  const page = Math.min(list.page, pages)

  // Trang trên URL vượt danh sách (liên kết cũ, dòng vừa rời bộ lọc): về trang cuối.
  const outOfRange = !stale && list.page > pages
  const { setPage } = list
  useEffect(() => {
    if (outOfRange) setPage(pages, { replace: true })
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- setPage tạo mới mỗi lần vẽ
  }, [outOfRange, pages])

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 text-[13px] text-ink-2 ${
        props.inTable ? 'sticky left-0 border-t border-line px-3 py-3' : ''
      }`}
    >
      <span>{rangeText(page, list.size, total, props.noun)}</span>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <label htmlFor={id} className="flex items-center gap-2 whitespace-nowrap">
          Mỗi trang
          <select
            id={id}
            className="inp w-auto font-semibold"
            value={list.size}
            onChange={(e) => list.setSize(Number(e.target.value))}
          >
            {list.sizes.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <Pagination
          always
          label={props.label}
          page={page}
          size={list.size}
          total={total}
          onPage={(n) => list.setPage(n)}
        />
      </div>
    </div>
  )
}
