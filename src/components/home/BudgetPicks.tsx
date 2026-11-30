import { useState } from 'react'
import { useProducts } from '@/api'
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard'
import { PRICE_RANGES, type PriceKey } from '@/constants/price-ranges'

/** "Gợi ý theo túi tiền": năm máy được đánh giá cao trong mức giá đang chọn (GET /products). */
export function BudgetPicks() {
  const [key, setKey] = useState<PriceKey>('p2')
  const range = PRICE_RANGES[key]
  const { data, isError, isPlaceholderData } = useProducts({
    price_min: range.min,
    price_max: range.max,
    sort: 'rating',
    page: 1,
    size: 5,
  })
  if (isError) return null
  return (
    <section aria-labelledby="h-budget" className="blk flex flex-col gap-3.5 md:p-5">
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
      <div
        aria-busy={isPlaceholderData || undefined}
        className={`grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 ${isPlaceholderData ? 'opacity-60' : ''}`}
      >
        {data
          ? data.items.map((p) => <ProductCard key={p.id} product={p} />)
          : Array.from({ length: 5 }, (_, i) => <ProductCardSkeleton key={i} />)}
      </div>
      {data?.items.length === 0 && (
        <p className="m-0 text-muted">Chưa có máy nào trong mức giá này.</p>
      )}
    </section>
  )
}
