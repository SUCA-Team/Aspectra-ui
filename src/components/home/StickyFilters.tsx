import { useEffect, useState } from 'react'

export interface StickySelect {
  label: string
  value: string
  options: [value: string, label: string][]
  onChange: (value: string) => void
  /** Đang lọc: tô nền để phân biệt với giá trị mặc định. */
  active?: boolean
}

/**
 * Bộ lọc gọn dính dưới thanh đầu trang (MH-01): hiện khi đã cuộn qua các hàng lọc, tự rời khi hết
 * danh mục. Đặt ngay sau hàng lọc cuối cùng, trong khối danh mục.
 */
export function StickyFilters(props: {
  selects: StickySelect[]
  total: number
  onClear?: () => void
}) {
  const [mark, setMark] = useState<HTMLElement | null>(null)
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    if (!mark || typeof IntersectionObserver === 'undefined') return
    const header = document.querySelector('header')?.clientHeight ?? 64
    const io = new IntersectionObserver(
      ([entry]) =>
        setStuck(!!entry && !entry.isIntersecting && entry.boundingClientRect.top < header + 1),
      { rootMargin: `-${header}px 0px 0px 0px` },
    )
    io.observe(mark)
    return () => io.disconnect()
  }, [mark])

  return (
    <>
      <span ref={setMark} aria-hidden="true" className="-mt-3.5 block h-px" />
      <div className="sticky top-[var(--header,64px)] z-20 -mt-3.5 h-0">
        {stuck && (
          <div
            role="group"
            aria-label="Lọc nhanh"
            className="fab-in absolute -inset-x-4 top-0 flex items-center gap-2 overflow-x-auto border-b border-line bg-white px-4 py-2 shadow-[0_10px_20px_-14px_rgb(27_53_101/0.5)]"
          >
            {props.selects.map((s) => (
              <label key={s.label} className="flex flex-none items-center gap-1.5 text-[13px]">
                <span className="text-muted max-sm:sr-only">{s.label}</span>
                <select
                  aria-label={s.label}
                  className={`inp w-auto py-0 font-semibold ${s.active ? 'border-sun-strong bg-sun-soft' : ''}`}
                  value={s.value}
                  onChange={(e) => s.onChange(e.target.value)}
                >
                  {s.options.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            {props.onClear && (
              <button
                type="button"
                className="btn btn-ghost btn-sm flex-none"
                onClick={props.onClear}
              >
                Xóa lọc
              </button>
            )}
            <span className="ml-auto flex-none text-[13px] whitespace-nowrap text-muted max-sm:hidden">
              {props.total} sản phẩm
            </span>
          </div>
        )}
      </div>
    </>
  )
}
