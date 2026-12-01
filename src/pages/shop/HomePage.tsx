import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useBrands, useProducts, type ProductListParams, type ProductSort } from '@/api'
import { BudgetPicks } from '@/components/home/BudgetPicks'
import { HomeBanner } from '@/components/home/HomeBanner'
import { RankingBoard } from '@/components/home/RankingBoard'
import { StickyFilters } from '@/components/home/StickyFilters'
import { SearchEmptyIcon } from '@/components/icons'
import { Commitments } from '@/components/product/Commitments'
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { PHONES } from '@/config/categories'
import { PRICE_RANGES, type PriceKey } from '@/constants/price-ranges'
import { useListParams } from '@/lib/use-list'

/**
 * MH-01 · Trang chủ và danh mục — UC01 (Bảng 5.52).
 * Ô tìm kiếm (trên thanh đầu trang), lọc theo hãng và khoảng giá, sắp xếp, lưới 5 cột, phân trang
 * 20 sản phẩm mỗi trang (chọn lại được 10, 20, 50). Bộ lọc giữ trên URL (q, brand_id, price, sort,
 * page, size) để chia sẻ hoặc quay lại được. Banner, bảng xếp hạng và gợi ý theo túi tiền chỉ hiện khi chưa tìm hay lọc gì, để
 * kết quả luôn nằm ngay đầu trang.
 */

const SORTS: [ProductSort, string][] = [
  ['rating', 'Đánh giá cao'],
  ['price_asc', 'Giá thấp → cao'],
  ['price_desc', 'Giá cao → thấp'],
  ['newest', 'Mới nhất'],
]

function isPriceKey(v: string | null): v is PriceKey {
  return v !== null && v in PRICE_RANGES
}

function isSort(v: string | null): v is ProductSort {
  return SORTS.some(([key]) => key === v)
}

/** Đọc và ghi bộ lọc trên URL; đổi bộ lọc thì về trang 1. */
function useCatalogFilters() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q')?.trim() || undefined
  const brandId = Number(params.get('brand_id')) || undefined
  const priceParam = params.get('price')
  const price = isPriceKey(priceParam) ? priceParam : undefined
  const sortParam = params.get('sort')
  const sort: ProductSort = isSort(sortParam) ? sortParam : 'rating'

  const update = (patch: Record<string, string | number | undefined>) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === '') next.delete(key)
        else next.set(key, String(value))
      }
      next.delete('page')
      return next
    })
  }

  // Đã chọn cách xếp hay số sản phẩm mỗi trang là đang duyệt danh mục, không phải mới vào trang chủ.
  const browsing = sortParam !== null || params.has('size')
  return { q, brandId, price, sort, browsing, update }
}

export default function HomePage() {
  const { q, brandId, price, sort, browsing, update } = useCatalogFilters()
  // Vị trí cuộn do ScrollRestoration ở ShopLayout lo: đổi bộ lọc hay trang thì về đầu trang.
  const paging = useListParams({ defaultSize: 20 })
  const { data: brands } = useBrands()
  const range = price ? PRICE_RANGES[price] : undefined
  const params: ProductListParams = {
    q,
    brand_id: brandId,
    price_min: range?.min,
    price_max: range?.max,
    sort,
    page: paging.page,
    size: paging.size,
  }
  const products = useProducts(params)
  const brandName = brands?.find((b) => b.id === brandId)?.name

  const active: { key: string; label: string; drop: () => void }[] = []
  if (q) active.push({ key: 'q', label: `“${q}”`, drop: () => update({ q: undefined }) })
  if (brandId && brandName)
    active.push({ key: 'brand', label: brandName, drop: () => update({ brand_id: undefined }) })
  if (range)
    active.push({ key: 'price', label: range.label, drop: () => update({ price: undefined }) })
  const clearAll = () => update({ q: undefined, brand_id: undefined, price: undefined })
  const isStorefront = !q && !brandId && !price && !browsing && paging.page === 1

  const total = products.data?.total ?? 0

  return (
    <div data-screen="MH-01" className="flex flex-col">
      {isStorefront && (
        <div className="flex flex-col gap-4">
          <HomeBanner />
          <section aria-label="Cam kết của cửa hàng" className="blk">
            <Commitments />
          </section>
          <RankingBoard />
          <BudgetPicks />
        </div>
      )}

      <nav
        className="flex items-center gap-1.5 py-3 text-[13px] text-muted"
        aria-label="Breadcrumb"
      >
        <Link to="/" className="text-primary">
          Trang chủ
        </Link>
        <span aria-hidden="true">›</span>
        <span>{q ? 'Tìm kiếm' : PHONES.label}</span>
      </nav>

      <section className="blk flex flex-col gap-3.5" aria-labelledby="h-catalog">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h1 id="h-catalog" className="title-page">
            {q ? `Kết quả cho “${q}”` : PHONES.label}
          </h1>
          {products.data && <span className="text-muted">{total} sản phẩm</span>}
        </div>

        <FilterRow label="Hãng">
          {(brands ?? []).map((b) => (
            <button
              key={b.id}
              type="button"
              className={`chip ${brandId === b.id ? 'on' : ''}`}
              aria-pressed={brandId === b.id}
              onClick={() => update({ brand_id: brandId === b.id ? undefined : b.id })}
            >
              {b.name}
            </button>
          ))}
        </FilterRow>

        <FilterRow label="Mức giá">
          {(Object.keys(PRICE_RANGES) as PriceKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`chip ${price === key ? 'on' : ''}`}
              aria-pressed={price === key}
              onClick={() => update({ price: price === key ? undefined : key })}
            >
              {PRICE_RANGES[key].label}
            </button>
          ))}
        </FilterRow>

        {active.length > 0 && (
          <FilterRow label="Đang lọc">
            {active.map((a) => (
              <button
                key={a.key}
                type="button"
                className="chip x"
                aria-label={`Bỏ lọc ${a.label}`}
                onClick={a.drop}
              >
                {a.label} ✕
              </button>
            ))}
            <button
              type="button"
              className="link cursor-pointer border-0 bg-transparent text-[13px]"
              onClick={clearAll}
            >
              Xóa tất cả
            </button>
          </FilterRow>
        )}

        <hr className="m-0 h-px border-0 bg-line" />

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sắp xếp">
          <span className="w-full text-[13px] text-muted sm:w-18">Sắp xếp</span>
          {SORTS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={sort === key}
              onClick={() => update({ sort: key })}
              className={`chip ${sort === key ? 'on' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>

        <StickyFilters
          total={total}
          onClear={active.length > 0 ? clearAll : undefined}
          selects={[
            {
              label: 'Hãng',
              value: brandId ? String(brandId) : '',
              active: brandId !== undefined,
              options: [
                ['', 'Tất cả hãng'],
                ...(brands ?? []).map((b): [string, string] => [String(b.id), b.name]),
              ],
              onChange: (v) => update({ brand_id: v || undefined }),
            },
            {
              label: 'Mức giá',
              value: price ?? '',
              active: price !== undefined,
              options: [
                ['', 'Mọi mức giá'],
                ...(Object.keys(PRICE_RANGES) as PriceKey[]).map((k): [string, string] => [
                  k,
                  PRICE_RANGES[k].label,
                ]),
              ],
              onChange: (v) => update({ price: v || undefined }),
            },
            {
              label: 'Sắp xếp',
              value: sort,
              options: SORTS,
              onChange: (v) => update({ sort: v }),
            },
          ]}
        />

        {products.isError ? (
          <ErrorNote error={products.error} onRetry={() => void products.refetch()} />
        ) : products.isPending ? (
          <ProductGrid>
            {Array.from({ length: 10 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </ProductGrid>
        ) : total === 0 ? (
          <EmptyResult
            q={q}
            brandName={brandName}
            priceLabel={range?.label}
            active={active}
            onClearAll={clearAll}
          />
        ) : (
          <>
            <ProductGrid busy={products.isPlaceholderData}>
              {products.data.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </ProductGrid>
            <ListFooter
              list={paging}
              total={total}
              noun="sản phẩm"
              stale={products.isPlaceholderData}
            />
          </>
        )}
      </section>

      {!isStorefront && (
        <section className="blk mt-3">
          <Commitments />
        </section>
      )}
    </div>
  )
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="w-full text-[13px] text-muted sm:w-18">{label}</span>
      {children}
    </div>
  )
}

function ProductGrid({ children, busy }: { children: ReactNode; busy?: boolean }) {
  return (
    <div
      aria-busy={busy || undefined}
      className={`grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 ${
        busy ? 'opacity-60' : ''
      }`}
    >
      {children}
    </div>
  )
}

/** Không có kết quả: gợi ý bỏ bớt bộ lọc (Bảng 5.52). */
function EmptyResult(props: {
  q?: string
  brandName?: string
  priceLabel?: string
  active: { key: string; label: string; drop: () => void }[]
  onClearAll: () => void
}) {
  const what = [
    props.q ? `khớp “${props.q}”` : '',
    props.brandName ? `của ${props.brandName}` : '',
    props.priceLabel ? `trong mức giá ${props.priceLabel.toLowerCase()}` : '',
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <div className="flex flex-col items-center gap-2.5 px-4 pt-10 pb-12 text-center">
      <SearchEmptyIcon className="text-disabled" />
      <h2 className="h2">Không tìm thấy điện thoại phù hợp</h2>
      <p className="m-0 text-muted">
        {what ? `Không có máy ${what}.` : 'Chưa có sản phẩm nào.'}
        {props.active.length > 0 && ' Thử bỏ bớt một bộ lọc:'}
      </p>
      {props.active.length > 0 && (
        <div className="mt-1.5 flex flex-wrap justify-center gap-2">
          {props.active.map((a) => (
            <button key={a.key} type="button" className="btn btn-out" onClick={a.drop}>
              Bỏ {a.label.startsWith('“') ? a.label : `“${a.label}”`}
            </button>
          ))}
          {props.active.length > 1 && (
            <button type="button" className="btn btn-ghost" onClick={props.onClearAll}>
              Xóa tất cả bộ lọc
            </button>
          )}
        </div>
      )}
    </div>
  )
}
