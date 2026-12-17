import { useQueries } from '@tanstack/react-query'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  ApiError,
  productAspectsQuery,
  productQuery,
  type AspectStat,
  type ProductDetail,
} from '@/api'
import { AspectIcon } from '@/components/aspects/AspectIcon'
import { CloseIcon, CompareIcon } from '@/components/icons'
import { AddToCartButton } from '@/components/product/AddToCartButton'
import { ComparePicker } from '@/components/product/ComparePicker'
import { PhoneArt } from '@/components/product/PhoneArt'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ASPECT_CODES, ASPECT_LABELS, type AspectCode } from '@/constants/aspects'
import { bestIndex, parseCompareIds, specDiffers, specKeys } from '@/lib/compare'
import { formatPercent, formatStar, formatVnd } from '@/lib/format'
import { MAX_COMPARE, useCompareStore } from '@/stores/compare-store'

/**
 * So sánh sản phẩm — UC05, C5 (Giai đoạn 2; mục 1.2 "So sánh sản phẩm theo từng khía cạnh").
 * Tối đa ba máy trên ?ids=; mười khía cạnh kèm điểm, tỉ lệ khen và số lượt nhắc, đánh dấu máy cao nhất;
 * giá, sao, tồn kho; thông số, có thể chỉ hiện chỗ khác nhau. Dưới 8 lượt nhắc là chưa đủ dữ liệu và
 * không đem ra so. Tạm ghép từ GET /products/{id} và /aspects; báo cáo dự kiến GET /compare (BS-49).
 */
export default function ComparePage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('ids')
  const stored = useCompareStore((s) => s.ids)
  const ids = raw === null ? stored : parseCompareIds(raw)

  const products = useQueries({ queries: ids.map((id) => productQuery(id)) })
  const aspects = useQueries({ queries: ids.map((id) => productAspectsQuery(id)) })

  // Danh sách trên đường dẫn là chuẩn; khung chọn máy ở các trang khác theo sau.
  const key = ids.join()
  useEffect(() => {
    useCompareStore.setState({ ids: key ? key.split(',').map(Number) : [], full: false })
  }, [key])

  const setIds = (next: number[]) =>
    setParams(next.length ? { ids: next.join(',') } : { ids: '' }, {
      replace: true,
      preventScrollReset: true,
    })
  const remove = (id: number) => setIds(ids.filter((x) => x !== id))

  const missing = ids.filter((_, i) => {
    const e = products[i]?.error
    return e instanceof ApiError && e.status === 404
  })
  const failed = products.find(
    (p) => p.isError && !(p.error instanceof ApiError && p.error.status === 404),
  )
  const ready = ids.length > 0 && products.every((p) => p.data) && aspects.every((a) => a.data)

  return (
    <div data-screen="COMPARE" className="flex flex-col gap-4 pt-4 pb-6">
      <div>
        <h1 className="title-page">So sánh sản phẩm</h1>
        <p className="mt-1 mb-0 text-sm text-muted">
          Chọn tối đa {MAX_COMPARE} máy. Điểm khía cạnh tính từ đánh giá của người mua.
        </p>
      </div>
      {missing.length > 0 && (
        <div className="note warn items-center justify-between">
          <span>Có máy không còn trong danh mục.</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setIds(ids.filter((id) => !missing.includes(id)))}
          >
            Bỏ máy đó
          </button>
        </div>
      )}
      {failed ? (
        <ErrorNote error={failed.error} onRetry={() => void failed.refetch()} />
      ) : ids.length === 0 ? (
        <div className="blk grid gap-6 p-6 md:grid-cols-[minmax(0,1fr)_320px] md:p-10">
          <div className="flex flex-col items-start justify-center gap-2.5">
            <CompareIcon size={40} className="text-disabled" />
            <h2 className="h1">Chưa chọn máy nào</h2>
            <p className="m-0 max-w-[48ch] text-ink-2">
              Bấm biểu tượng so sánh trên thẻ sản phẩm, hoặc tìm máy ở khung bên cạnh.
            </p>
          </div>
          <ComparePicker exclude={[]} onPick={(id) => setIds([id])} />
        </div>
      ) : !ready ? (
        missing.length === 0 && <div className="blk h-96 animate-pulse" aria-busy="true" />
      ) : (
        <CompareTable
          products={products.map((p) => p.data!)}
          stats={aspects.map((a) => a.data!)}
          onRemove={remove}
          onPick={(id) => setIds([...ids, id])}
        />
      )}
    </div>
  )
}

const ROW =
  'grid grid-cols-[repeat(var(--m),minmax(0,1fr))] md:grid-cols-[170px_repeat(var(--c,3),minmax(0,1fr))]'

function CompareTable(props: {
  products: ProductDetail[]
  stats: AspectStat[][]
  onRemove: (id: number) => void
  onPick: (id: number) => void
}) {
  const { products, stats } = props
  const [diffOnly, setDiffOnly] = useState(false)
  const empty = MAX_COMPARE - products.length
  const best = new Map(ASPECT_CODES.map((a) => [a, bestIndex(stats, a)]))
  const wins = products.map((_, i) => ASPECT_CODES.filter((a) => best.get(a) === i))
  const specs = products.map((p) => p.specs)
  const keys = specKeys(specs).filter((k) => !diffOnly || specDiffers(specs, k))

  return (
    <div
      role="table"
      aria-label="Bảng so sánh"
      style={{ '--m': products.length } as CSSProperties}
      className="flex flex-col gap-4"
    >
      {/* Đầu bảng dính dưới thanh đầu trang để luôn biết cột nào là máy nào. */}
      <div
        role="row"
        className={`${ROW} sticky top-[var(--header,64px)] z-20 gap-x-3 rounded-blk border border-line bg-white px-4 py-3 shadow-[0_12px_22px_-18px_rgb(27_53_101/0.6)]`}
      >
        <span role="columnheader" className="text-[13px] text-muted max-md:hidden">
          {products.length} máy
        </span>
        {products.map((p) => (
          <div
            key={p.id}
            role="columnheader"
            className="relative flex min-w-0 flex-col items-center gap-1 text-center sm:flex-row sm:text-left"
          >
            <PhoneArt
              productId={p.id}
              name={p.name}
              imageUrl={p.image_url}
              className="h-14 w-auto flex-none"
            />
            <span className="min-w-0 sm:pr-7">
              <Link to={`/products/${p.id}`} className="line-clamp-2 text-[13px] font-bold">
                {p.name}
              </Link>
              <span className="price text-[13px]">{formatVnd(p.price)}</span>
            </span>
            <button
              type="button"
              aria-label={`Bỏ ${p.name} khỏi so sánh`}
              className="touch-target absolute -top-1 -right-1 flex size-8 cursor-pointer items-center justify-center rounded-full border-0 bg-page text-ink-2 hover:bg-sun"
              onClick={() => props.onRemove(p.id)}
            >
              <CloseIcon size={14} />
            </button>
          </div>
        ))}
      </div>

      <section className="blk flex flex-col gap-1">
        <h2 className="h2 mb-2">Tổng quan</h2>
        {/* Ô thêm máy chiếm đúng các cột còn trống. */}
        <div className="gap-x-3 md:grid md:grid-cols-[170px_repeat(3,minmax(0,1fr))]">
          <div
            style={
              {
                gridColumn: `span ${1 + products.length}`,
                '--c': products.length,
              } as CSSProperties
            }
          >
            <Row label="Được khen hơn ở">
              {products.map((p, i) => (
                <Cell key={p.id}>
                  {wins[i]!.length === 0 ? (
                    <span className="text-muted">Không khía cạnh nào cao nhất</span>
                  ) : (
                    <span className="flex flex-wrap gap-1">
                      {wins[i]!.map((a) => (
                        <span key={a} className="pill bg-sun text-on-sun">
                          ★ {ASPECT_LABELS[a]}
                        </span>
                      ))}
                    </span>
                  )}
                </Cell>
              ))}
            </Row>
            <Row label="Đánh giá">
              {products.map((p) => (
                <Cell key={p.id}>
                  {p.review_count > 0 ? (
                    <>
                      <span className="stars">★</span> <b>{formatStar(p.avg_star)}</b>{' '}
                      <span className="text-muted">({p.review_count} đánh giá)</span>
                    </>
                  ) : (
                    <span className="text-muted">Chưa có đánh giá</span>
                  )}
                </Cell>
              ))}
            </Row>
            <Row label="Tình trạng">
              {products.map((p) => (
                <Cell key={p.id}>
                  {p.status === 'discontinued'
                    ? 'Ngừng bán'
                    : p.stock === 0
                      ? 'Tạm hết hàng'
                      : `Còn hàng (${p.stock})`}
                </Cell>
              ))}
            </Row>
            <Row label="">
              {products.map((p) => (
                <Cell key={p.id}>
                  {p.status === 'active' && (
                    <AddToCartButton product={p} className="w-full max-sm:px-1" />
                  )}
                </Cell>
              ))}
            </Row>
          </div>
          {empty > 0 && (
            <div className="max-md:mt-3" style={{ gridColumn: `span ${empty}` }}>
              <ComparePicker exclude={products.map((p) => p.id)} onPick={props.onPick} />
            </div>
          )}
        </div>
      </section>

      <section className="blk flex flex-col gap-1">
        <h2 className="h2">Điểm theo khía cạnh</h2>
        <p className="mt-1 mb-2 text-[13px] text-muted">
          ★ là máy có điểm cao nhất. Điểm đã tính cả số lượt nhắc nên ít lượt thì điểm kéo về mức
          trung bình; dưới 8 lượt không đem ra so.
        </p>
        {ASPECT_CODES.map((a) => (
          <Row
            key={a}
            label={
              <span className="flex items-center gap-2">
                <AspectIcon aspect={a} size={17} className="flex-none text-primary" />
                {ASPECT_LABELS[a]}
              </span>
            }
          >
            {products.map((p, i) => (
              <Cell key={p.id}>
                <AspectCell
                  stat={stats[i]!.find((s) => s.aspect === a)}
                  aspect={a}
                  productId={p.id}
                  best={best.get(a) === i}
                />
              </Cell>
            ))}
          </Row>
        ))}
      </section>

      {specKeys(specs).length > 0 && (
        <section className="blk flex flex-col gap-1">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="h2">Thông số kỹ thuật</h2>
            {products.length > 1 && (
              <label className="flex min-h-ctl items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={diffOnly}
                  onChange={(e) => setDiffOnly(e.target.checked)}
                />
                Chỉ hiện chỗ khác nhau
              </label>
            )}
          </div>
          {keys.length === 0 ? (
            <p className="m-0 text-ink-2">Thông số của các máy giống nhau.</p>
          ) : (
            keys.map((k) => (
              <Row key={k} label={k}>
                {products.map((p, i) => (
                  <Cell key={p.id}>{specs[i]![k] ?? <span className="text-muted">–</span>}</Cell>
                ))}
              </Row>
            ))
          )}
        </section>
      )}
    </div>
  )
}

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div
      role="row"
      className={`${ROW} gap-x-3 gap-y-1 border-t border-line py-2.5 first-of-type:border-t-0`}
    >
      <span
        role="rowheader"
        className={`col-span-full text-[13px] font-semibold text-ink-2 md:col-span-1 md:py-1 ${label ? '' : 'max-md:hidden'}`}
      >
        {label}
      </span>
      {children}
    </div>
  )
}

function Cell({ children }: { children: ReactNode }) {
  return (
    <div role="cell" className="min-w-0 text-sm break-words md:py-1">
      {children}
    </div>
  )
}

function AspectCell(props: {
  stat: AspectStat | undefined
  aspect: AspectCode
  productId: number
  best: boolean
}) {
  const { stat: s, best } = props
  if (!s || !s.enough_data) {
    return (
      <span className="insufficient inline-block rounded-md px-2 py-0.5 text-xs">
        Chưa đủ · {s?.n_total ?? 0} lượt
      </span>
    )
  }
  const w = (n: number) => `${(n / s.n_total) * 100}%`
  return (
    <Link
      to={`/products/${props.productId}?aspect=${encodeURIComponent(props.aspect)}#danh-gia`}
      title="Xem các đánh giá về khía cạnh này"
      className={`flex flex-col gap-1 rounded-ctl px-2 py-1.5 ${best ? 'bg-sun-soft' : 'hover:bg-page'}`}
    >
      <span className="flex flex-wrap items-baseline gap-x-1.5">
        <b className="text-base">{Math.round(s.smoothed_score * 100)}</b>
        <span className="text-xs text-muted">điểm</span>
        {best && <span className="text-xs font-bold text-on-sun">★ Cao nhất</span>}
      </span>
      <span className="sent h-1.5" aria-hidden="true">
        <span className="bg-pos" style={{ width: w(s.n_pos) }} />
        <span className="bg-neu" style={{ width: w(s.n_neu) }} />
        <span className="bg-neg" style={{ width: w(s.n_neg) }} />
      </span>
      <span className="text-xs text-ink-2">
        {formatPercent(s.n_pos / s.n_total)} khen · {s.n_total} lượt
      </span>
    </Link>
  )
}
