import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  useAdminProducts,
  useBrands,
  type AdminProduct,
  type AdminProductColumn,
  type AdminProductListParams,
} from '@/api'
import { SearchIcon } from '@/components/icons'
import { PhoneArt } from '@/components/product/PhoneArt'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { SortableTh } from '@/components/ui/SortableTh'
import { SortBar } from '@/components/ui/SortBar'
import { LOW_STOCK_MAX } from '@/constants/orders'
import { formatStar, formatVnd } from '@/lib/format'
import type { SortColumn } from '@/lib/sort'
import { useListParams } from '@/lib/use-list'

/**
 * MH-16 · Ngành hàng: sản phẩm và tồn kho — UC15 (Bảng 5.52).
 * Bảng sản phẩm với giá, tồn kho, số sao, trạng thái; lọc theo hãng, sắp hết (tồn 1–5), hết hàng
 * (tồn 0), ngừng kinh doanh; tìm theo tên hoặc mã; sắp xếp theo từng cột (BS-42); phân trang, chọn
 * số sản phẩm mỗi trang; nút sửa và điều chỉnh tồn.
 * Trạng thái riêng: không có sản phẩm khớp bộ lọc.
 */

const COLUMNS: SortColumn<AdminProductColumn>[] = [
  { key: 'name', label: 'Sản phẩm', kind: 'text' },
  { key: 'price', label: 'Giá bán', kind: 'number', align: 'right' },
  { key: 'stock', label: 'Tồn kho', kind: 'number', align: 'right' },
  { key: 'avg_star', label: 'Đánh giá', kind: 'number' },
  {
    key: 'status',
    label: 'Trạng thái',
    kind: 'number',
    ends: ['đang bán', 'ngừng kinh doanh'],
  },
]
const TABS = {
  all: { label: 'Tất cả', params: {} },
  low: { label: 'Sắp hết', params: { stock_state: 'low', status: 'active' } },
  out: { label: 'Hết hàng', params: { stock_state: 'out', status: 'active' } },
  discontinued: { label: 'Ngừng kinh doanh', params: { status: 'discontinued' } },
} as const satisfies Record<string, { label: string; params: AdminProductListParams }>
type TabKey = keyof typeof TABS

function useTabCount(tab: TabKey, base: AdminProductListParams) {
  return useAdminProducts({ ...base, ...TABS[tab].params, size: 1 }).data?.total
}

export default function ProductsPage() {
  const [params, setParams] = useSearchParams()
  const tabParam = params.get('tab')
  const tab: TabKey = tabParam && tabParam in TABS ? (tabParam as TabKey) : 'all'
  const q = params.get('q') ?? ''
  const brandId = Number(params.get('brand_id')) || undefined
  const paging = useListParams({ defaultSize: 20, columns: COLUMNS })
  const { data: brands } = useBrands()

  const base: AdminProductListParams = { q: q || undefined, brand_id: brandId }
  const list = useAdminProducts({
    ...base,
    ...TABS[tab].params,
    sort_by: paging.sort?.key,
    order: paging.sort?.order,
    page: paging.page,
    size: paging.size,
  })
  const counts: Record<TabKey, number | undefined> = {
    all: useTabCount('all', base),
    low: useTabCount('low', base),
    out: useTabCount('out', base),
    discontinued: useTabCount('discontinued', base),
  }

  const update = (patch: Record<string, string | undefined>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v)
        else next.delete(k)
      }
      next.delete('page')
      return next
    })

  return (
    <div data-screen="MH-16" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-page">Sản phẩm và tồn kho</h1>
        <Link to="/category/products/new" className="btn btn-pri">
          + Thêm sản phẩm
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <SearchBox initial={q} onSearch={(v) => update({ q: v || undefined })} />
        <label className="flex items-center gap-2 text-sm text-ink-2">
          Hãng
          <select
            className="inp w-auto font-semibold"
            value={brandId ?? ''}
            onChange={(e) => update({ brand_id: e.target.value || undefined })}
          >
            <option value="">Tất cả</option>
            {brands?.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <div role="tablist" aria-label="Lọc theo tình trạng" className="flex flex-wrap gap-1.5">
          {(Object.keys(TABS) as TabKey[]).map((key) => {
            const on = tab === key
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => update({ tab: key === 'all' ? undefined : key })}
                className={`h-ctl cursor-pointer rounded-full border px-4 text-sm ${
                  on
                    ? 'border-sun-strong bg-sun font-bold text-on-sun'
                    : 'border-line-strong bg-white font-semibold text-ink-2'
                }`}
              >
                {TABS[key].label}
                {counts[key] !== undefined && ` (${counts[key]})`}
              </button>
            )
          })}
        </div>
        <div className="ml-auto">
          <SortBar list={paging} columns={COLUMNS} initial="Mặc định" />
        </div>
      </div>

      <div className="table-scroll">
        {list.isError ? (
          <div className="p-4">
            <ErrorNote error={list.error} onRetry={() => void list.refetch()} />
          </div>
        ) : !list.data ? (
          <div className="h-60 animate-pulse" aria-busy="true" />
        ) : list.data.total === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <strong className="text-lg">Không có sản phẩm khớp bộ lọc</strong>
            <p className="m-0 text-ink-2">Thử đổi từ khóa, chọn hãng khác hoặc xem tất cả.</p>
            <button
              type="button"
              className="btn btn-out mt-1"
              onClick={() => update({ q: undefined, brand_id: undefined, tab: undefined })}
            >
              Xem tất cả sản phẩm
            </button>
          </div>
        ) : (
          <>
            <table className="w-full min-w-[900px] border-collapse">
              <thead>
                <tr className="bg-page text-left text-ink-2">
                  {COLUMNS.map((c) => (
                    <SortableTh key={c.key} list={paging} column={c} />
                  ))}
                  <th scope="col" className="px-3 py-3">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((p) => (
                  <ProductRow key={p.id} product={p} />
                ))}
              </tbody>
            </table>
            <ListFooter
              inTable
              list={paging}
              total={list.data.total}
              noun="sản phẩm"
              stale={list.isPlaceholderData}
            />
          </>
        )}
      </div>
    </div>
  )
}

function ProductRow({ product }: { product: AdminProduct }) {
  const discontinued = product.status === 'discontinued'
  const low = product.stock > 0 && product.stock <= LOW_STOCK_MAX
  return (
    <tr className="border-t border-line">
      <td className="px-3 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-[50px] w-11 flex-none items-center justify-center rounded-ctl bg-page">
            <PhoneArt
              productId={product.id}
              name={product.name}
              imageUrl={product.image_url}
              height={44}
            />
          </span>
          <span className="flex flex-col">
            <strong>{product.name}</strong>
            <span className="text-[13px] text-muted">
              {product.brand.name} · {product.sku}
            </span>
          </span>
        </div>
      </td>
      <td className="px-3 py-3 text-right font-bold whitespace-nowrap">
        {formatVnd(product.price)}
      </td>
      <td className="px-3 py-3 text-right">
        <span
          className={`font-bold whitespace-nowrap ${product.stock === 0 ? 'text-neg-fg' : low ? 'text-warn-fg' : 'text-ink'}`}
        >
          {product.stock === 0 ? 'Hết hàng' : low ? `${product.stock} · sắp hết` : product.stock}
        </span>
      </td>
      <td className="px-3 py-3 text-ink-2">
        {product.is_new ? (
          'Mới · chưa đủ dữ liệu'
        ) : (
          <>
            <span className="block whitespace-nowrap">
              <span className="stars">★</span> {formatStar(product.avg_star)}
            </span>
            <span className="text-[13px] whitespace-nowrap text-muted">
              {product.review_count} đánh giá
            </span>
          </>
        )}
      </td>
      <td className="px-3 py-3">
        <span
          className={`rounded-md px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap ${
            discontinued ? 'bg-neu-bg text-neu-fg' : 'bg-pos-bg text-pos-fg'
          }`}
        >
          {discontinued ? 'Ngừng kinh doanh' : 'Đang bán'}
        </span>
      </td>
      <td className="px-3 py-2.5 text-right whitespace-nowrap">
        <Link to={`/category/products/${product.id}/edit`} className="btn btn-ghost">
          Sửa
        </Link>
        <Link
          to={`/category/products/${product.id}/edit#ton-kho`}
          className="btn ml-1.5 bg-primary-soft text-primary-strong"
        >
          Điều chỉnh tồn
        </Link>
      </td>
    </tr>
  )
}

function SearchBox({ initial, onSearch }: { initial: string; onSearch: (v: string) => void }) {
  const [value, setValue] = useState(initial)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSearch(value.trim())
  }
  return (
    <form
      role="search"
      onSubmit={submit}
      className="flex h-ctl max-w-[360px] flex-[1_1_260px] items-center gap-2 rounded-ctl border border-line-strong bg-white px-3"
    >
      <SearchIcon size={18} className="text-muted" />
      <label htmlFor="product-q" className="sr-only">
        Tìm sản phẩm
      </label>
      <input
        id="product-q"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => onSearch(value.trim())}
        placeholder="Tìm theo tên hoặc mã sản phẩm"
        className="-my-px min-w-0 flex-1 self-stretch border-0 bg-transparent outline-0"
      />
    </form>
  )
}
