import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useBrands, useProducts, type ProductListParams, type ProductSort } from '@/api'
import { SearchEmptyIcon } from '@/components/icons'
import { Commitments } from '@/components/product/Commitments'
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { Pagination } from '@/components/ui/Pagination'
import { rangeText } from '@/lib/pagination'

/**
 * MH-01 · Trang chủ và danh mục — UC01 (Bảng 5.52).
 * Ô tìm kiếm (trên thanh đầu trang), lọc theo hãng và khoảng giá, sắp xếp, lưới 5 cột, phân trang
 * 20 sản phẩm mỗi trang. Bộ lọc giữ trên URL (q, brand_id, price, sort, page) để chia sẻ hoặc
 * quay lại được.
 */

const PAGE_SIZE = 20

/** Mức giá trên board; cận trên loại trừ để hai mức không chồng nhau. */
const PRICE_RANGES = {
  p1: { label: 'Dưới 4 triệu', min: undefined, max: 3_999_999 },
  p2: { label: '4 – 7 triệu', min: 4_000_000, max: 6_999_999 },
  p3: { label: '7 – 13 triệu', min: 7_000_000, max: 12_999_999 },
  p4: { label: 'Trên 13 triệu', min: 13_000_000, max: undefined },
} as const
type PriceKey = keyof typeof PRICE_RANGES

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
  const page = Math.max(1, Number(params.get('page')) || 1)

  const update = (patch: Record<string, string | number | undefined>) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === '') next.delete(key)
        else next.set(key, String(value))
      }
      if (!('page' in patch)) next.delete('page')
      return next
    })
  }

  return { q, brandId, price, sort, page, update }
}

export default function HomePage() {
  const { q, brandId, price, sort, page, update } = useCatalogFilters()
  const { data: brands } = useBrands()
  const range = price ? PRICE_RANGES[price] : undefined
  const params: ProductListParams = {
    q,
    brand_id: brandId,
    price_min: range?.min,
    price_max: range?.max,
    sort,
    page,
    size: PAGE_SIZE,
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

  const total = products.data?.total ?? 0
  const goToPage = (n: number) => {
    update({ page: n })
    window.scrollTo?.({ top: 0, behavior: 'smooth' })
  }

  return (
    <div data-screen="MH-01" className="flex flex-col">
      {!q && <HomeBanner />}

      <nav
        className="flex items-center gap-1.5 py-3 text-[13px] text-muted"
        aria-label="Breadcrumb"
      >
        <Link to="/" className="text-primary">
          Trang chủ
        </Link>
        <span aria-hidden="true">›</span>
        <span>{q ? 'Tìm kiếm' : 'Điện thoại'}</span>
      </nav>

      <section className="blk flex flex-col gap-3.5" aria-labelledby="h-catalog">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h1 id="h-catalog" className="h1">
            {q ? `Kết quả cho “${q}”` : 'Điện thoại'}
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

        <div
          className="flex flex-wrap items-center gap-x-5 gap-y-1"
          role="group"
          aria-label="Sắp xếp"
        >
          <span className="text-[13px] text-muted">Sắp xếp theo</span>
          {SORTS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={sort === key}
              onClick={() => update({ sort: key === 'rating' ? undefined : key })}
              className={`h-ctl cursor-pointer border-0 bg-transparent md:h-auto md:py-1.5 ${
                sort === key
                  ? 'font-semibold text-primary-strong shadow-[inset_0_-2px_var(--color-primary)]'
                  : 'font-medium text-ink-2'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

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
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1.5">
              <span className="text-[13px] text-muted">
                {rangeText(products.data.page, products.data.size, total)}
              </span>
              <Pagination
                page={products.data.page}
                size={products.data.size}
                total={total}
                onPage={goToPage}
              />
            </div>
          </>
        )}
      </section>

      <section className="blk mt-3">
        <Commitments />
      </section>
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

/** Banner trang chủ theo board MH-01. Hai thẻ "Máy A/B" là hình minh họa ý tưởng, không phải số liệu. */
function HomeBanner() {
  return (
    <section aria-label="Giới thiệu" className="mt-4 grid gap-3 md:grid-cols-[2fr_1fr]">
      <div className="relative flex min-h-[264px] items-center gap-6 overflow-hidden rounded-blk bg-[linear-gradient(115deg,var(--color-primary-strong)_0%,var(--color-primary)_55%,var(--color-pos)_130%)] px-6 py-8 text-white md:px-8">
        <div className="min-w-0 flex-1">
          <p className="m-0 mb-2 text-xs font-semibold tracking-[0.08em] uppercase opacity-85">
            Tán sắc ngôi sao
          </p>
          <h2 className="title-hero">Cùng 4 sao, khác hẳn nhau ở điều bạn quan tâm</h2>
          <p className="mt-2.5 mb-4.5 max-w-[360px] opacity-90">
            Aspectra tách đánh giá thật theo 10 khía cạnh như pin, camera, hiệu năng để bạn chọn
            đúng máy.
          </p>
          <Link to="/recommend" className="btn bg-white text-primary">
            Chọn máy theo khía cạnh →
          </Link>
        </div>
        <div className="hidden flex-col gap-2.5 lg:flex" aria-hidden="true">
          <BannerCompare
            name="Máy A"
            rows={[
              ['Màn hình', 82],
              ['Hiệu năng', 76],
              ['Pin', 31],
            ]}
          />
          <BannerCompare
            name="Máy B"
            rows={[
              ['Pin', 85],
              ['Camera', 34],
              ['Dịch vụ', 40],
            ]}
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1 md:grid-rows-2">
        <Link
          to="/analyze"
          className="flex flex-col justify-center gap-1 rounded-blk bg-pos-bg px-5 py-4.5"
        >
          <span className="tag self-start bg-pos text-white">Miễn phí</span>
          <b className="text-base">Phân tích tức thời</b>
          <span className="text-[13px] text-muted">
            Dán một đánh giá bất kỳ, xem ngay khen chê theo khía cạnh.
          </span>
        </Link>
        <div className="flex flex-col justify-center gap-1 rounded-blk bg-warn-bg px-5 py-4.5">
          <span className="tag self-start bg-warn text-white">COD</span>
          <b className="text-base">Thanh toán khi nhận hàng</b>
          <span className="text-[13px] text-muted">
            Giao toàn quốc, kiểm tra máy trước khi trả tiền.
          </span>
        </div>
      </div>
    </section>
  )
}

function BannerCompare({ name, rows }: { name: string; rows: [string, number][] }) {
  return (
    <div className="flex w-[230px] flex-col gap-2 rounded-[10px] bg-white px-3.5 py-3 text-ink shadow-[0_8px_24px_rgb(16_24_40/0.18)]">
      <div className="flex justify-between font-bold">
        <span>{name}</span>
        <span className="whitespace-nowrap">
          <span className="stars">★</span> 4,0
        </span>
      </div>
      {rows.map(([label, pct]) => (
        <div key={label} className="grid grid-cols-[72px_1fr_64px] items-center gap-2 text-xs">
          <span>{label}</span>
          <span className="sent h-2">
            <span className="bg-pos" style={{ width: `${pct}%` }} />
          </span>
          <span className="text-right whitespace-nowrap">
            <b>{pct}%</b> khen
          </span>
        </div>
      ))}
    </div>
  )
}
