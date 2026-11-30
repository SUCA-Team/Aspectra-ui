import { pageWindow } from '@/lib/pagination'

/**
 * Phân trang theo số (D.1: trang danh mục phân trang theo số). Nhiều trang thì rút gọn bằng "…",
 * luôn giữ trang đầu, trang cuối và hai trang quanh trang hiện tại.
 */
export function Pagination(props: {
  page: number
  size: number
  total: number
  onPage: (page: number) => void
  label?: string
  /** Hiện cả khi chỉ có một trang (chân danh sách dùng chung). */
  always?: boolean
}) {
  const pages = Math.max(1, Math.ceil(props.total / props.size))
  if (pages <= 1 && !props.always) return null
  const page = Math.min(props.page, pages)
  return (
    <nav className="pg" aria-label={props.label ?? 'Phân trang'}>
      <button
        type="button"
        aria-label="Trang trước"
        disabled={page <= 1}
        onClick={() => props.onPage(page - 1)}
      >
        ‹
      </button>
      {pageWindow(page, pages).map((n, i) =>
        n === null ? (
          <span key={`gap-${i}`} className="px-1 text-muted" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            className={n === page ? 'on' : undefined}
            aria-current={n === page ? 'page' : undefined}
            aria-label={`Trang ${n}`}
            onClick={() => props.onPage(n)}
          >
            {n}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="Trang sau"
        disabled={page >= pages}
        onClick={() => props.onPage(page + 1)}
      >
        ›
      </button>
    </nav>
  )
}
