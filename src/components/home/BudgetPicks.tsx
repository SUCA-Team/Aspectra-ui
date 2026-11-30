import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useProducts } from '@/api'
import { ChevronDownIcon } from '@/components/icons'
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard'
import { PRICE_RANGES, type PriceKey } from '@/constants/price-ranges'
import { wheelToHorizontal } from '@/lib/wheel-scroll'

/** Số máy tối đa trên kệ; còn nữa thì sang danh mục đã lọc theo mức giá. */
const SHELF_SIZE = 20

/**
 * "Gợi ý theo túi tiền": máy được đánh giá cao trong mức giá đang chọn (GET /products). Để chuột trên
 * khối rồi lăn thì kệ lướt ngang; có nút hai bên, vuốt và phím Tab cho cách dùng khác.
 */
export function BudgetPicks() {
  const [key, setKey] = useState<PriceKey>('p2')
  const range = PRICE_RANGES[key]
  const { data, isError, isPlaceholderData } = useProducts({
    price_min: range.min,
    price_max: range.max,
    sort: 'rating',
    page: 1,
    size: SHELF_SIZE,
  })

  const shelf = useRef<HTMLDivElement>(null)
  const [ends, setEnds] = useState({ start: true, end: true })
  const area = useCallback(
    (el: HTMLElement | null) => (el ? wheelToHorizontal(el, () => shelf.current) : undefined),
    [],
  )
  const measure = () => {
    const el = shelf.current
    if (!el) return
    const start = el.scrollLeft <= 1
    const end = el.scrollLeft >= el.scrollWidth - el.clientWidth - 1
    setEnds((old) => (old.start === start && old.end === end ? old : { start, end }))
  }
  // Đổi mức giá thì kệ về đầu.
  useEffect(() => {
    if (shelf.current) shelf.current.scrollLeft = 0
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [key, data])
  const slide = (direction: 1 | -1) => {
    const el = shelf.current
    el?.scrollBy?.({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  if (isError) return null
  return (
    <section ref={area} aria-labelledby="h-budget" className="blk flex flex-col gap-3.5 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <h2 id="h-budget" className="title-page">
          Gợi ý theo túi tiền
        </h2>
        <div role="group" aria-label="Mức giá gợi ý" className="flex flex-wrap gap-2">
          {(Object.keys(PRICE_RANGES) as PriceKey[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={k === key}
              className={`chip ${k === key ? 'on' : ''}`}
              onClick={() => setKey(k)}
            >
              {PRICE_RANGES[k].label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative">
        <div
          ref={shelf}
          onScroll={measure}
          aria-busy={isPlaceholderData || undefined}
          className={`shelf grid auto-cols-[calc((100%-12px)/2.15)] grid-flow-col gap-3 pt-px pb-3 sm:auto-cols-[calc((100%-24px)/3.15)] lg:auto-cols-[calc((100%-48px)/5)] [@media(pointer:coarse)]:snap-x [@media(pointer:coarse)]:*:snap-start ${ends.start ? '' : 'more-l'} ${ends.end ? '' : 'more-r'} ${isPlaceholderData ? 'opacity-60' : ''}`}
        >
          {data
            ? data.items.map((p) => <ProductCard key={p.id} product={p} />)
            : Array.from({ length: 5 }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
        {!ends.start && <ShelfButton side="left" onClick={() => slide(-1)} />}
        {!ends.end && <ShelfButton side="right" onClick={() => slide(1)} />}
      </div>
      {data && data.total > data.items.length && (
        <Link to={`/?price=${key}`} className="link self-center text-sm font-semibold">
          Xem cả {data.total} máy {range.label.toLowerCase()}
        </Link>
      )}
      {data?.items.length === 0 && (
        <p className="m-0 text-muted">Chưa có máy nào trong mức giá này.</p>
      )}
    </section>
  )
}

function ShelfButton({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={side === 'left' ? 'Xem các máy trước' : 'Xem các máy tiếp theo'}
      onClick={onClick}
      className={`absolute top-[88px] z-2 flex size-11 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-white text-primary shadow-[0_8px_20px_-6px_rgb(27_53_101/0.4)] transition-colors hover:border-sun-strong hover:bg-sun hover:text-on-sun [@media(hover:none)]:hidden ${
        side === 'left' ? '-left-3' : '-right-3'
      }`}
    >
      <ChevronDownIcon size={22} className={side === 'left' ? 'rotate-90' : '-rotate-90'} />
    </button>
  )
}
