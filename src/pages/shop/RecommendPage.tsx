import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAspects, useRecommendations, type Recommendation } from '@/api'
import { RecommendIcon } from '@/components/icons'
import { AddToCartButton } from '@/components/product/AddToCartButton'
import { PhoneArt } from '@/components/product/PhoneArt'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { Pagination } from '@/components/ui/Pagination'
import { ASPECT_CODES, ASPECT_LABELS, isAspectCode, type AspectCode } from '@/constants/aspects'
import { formatPercent, formatVnd } from '@/lib/format'

/**
 * MH-03 · Gợi ý theo khía cạnh ưu tiên — UC04 (Bảng 5.52).
 * Chọn khía cạnh ưu tiên và khoảng giá; danh sách xếp hạng kèm điểm phù hợp, điểm từng khía cạnh
 * kèm số lượt nhắc và câu giải thích; vị trí riêng cho sản phẩm mới chưa đủ dữ liệu.
 * Tiêu chí chỉ giữ trên URL trong phiên; lưu tiêu chí khi người mua đồng ý là Giai đoạn 2 (UC09).
 * Trạng thái riêng: chưa chọn khía cạnh, sản phẩm chưa đủ dữ liệu, khoảng giá không có sản phẩm.
 */

const PAGE_SIZE = 5
const RANGES = {
  r4: { label: 'Dưới 4 triệu', min: undefined, max: 3_999_999 },
  r47: { label: '4 – 7 triệu', min: 4_000_000, max: 6_999_999 },
  r9: { label: 'Dưới 9 triệu', min: undefined, max: 8_999_999 },
} as const
type RangeKey = keyof typeof RANGES

const toNumber = (v: string | null) => {
  const n = Number((v ?? '').replace(/\D/g, ''))
  return v && n > 0 ? n : undefined
}

export default function RecommendPage() {
  const [params, setParams] = useSearchParams()
  const { data: aspectList } = useAspects()
  const order = aspectList
    ? [...aspectList].sort((a, b) => a.display_order - b.display_order).map((a) => a.code)
    : [...ASPECT_CODES]
  const nameOf = (a: AspectCode) => aspectList?.find((x) => x.code === a)?.name ?? ASPECT_LABELS[a]

  const selected = (params.get('aspects') ?? '').split(',').filter(isAspectCode)
  const priceMin = toNumber(params.get('min'))
  const priceMax = toNumber(params.get('max'))
  const page = Math.max(1, Number(params.get('page')) || 1)

  const recs = useRecommendations({
    aspects: selected,
    price_min: priceMin,
    price_max: priceMax,
    limit: 20,
  })

  const update = (patch: Record<string, string | undefined>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(patch)) {
          if (v) next.set(k, v)
          else next.delete(k)
        }
        if (!('page' in patch)) next.delete('page')
        return next
      },
      { preventScrollReset: true },
    )

  const toggle = (a: AspectCode) => {
    const next = selected.includes(a) ? selected.filter((x) => x !== a) : [...selected, a]
    update({ aspects: next.join(',') || undefined })
  }
  const activeRange = (Object.keys(RANGES) as RangeKey[]).find(
    (k) => RANGES[k].min === priceMin && RANGES[k].max === priceMax,
  )

  const items = selected.length > 0 ? (recs.data?.items ?? []) : []
  const ranked = items.filter((r) => !r.insufficient_data)
  const fresh = items.filter((r) => r.insufficient_data)
  const shown = ranked.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div data-screen="MH-03" className="flex flex-col">
      <nav
        className="flex items-center gap-1.5 py-3 text-[13px] text-muted"
        aria-label="Breadcrumb"
      >
        <Link to="/" className="text-primary">
          Trang chủ
        </Link>
        <span aria-hidden="true">›</span>
        <span>Gợi ý theo khía cạnh</span>
      </nav>
      <div className="grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside aria-label="Tiêu chí gợi ý" className="blk flex flex-col gap-4 lg:sticky lg:top-32">
          <div>
            <h1 className="h2">Bạn quan tâm điều gì nhất?</h1>
            <p className="mt-1 mb-0 text-[13px] text-muted">
              Chọn một hoặc nhiều khía cạnh. Máy được xếp theo mức độ được khen ở đúng những khía
              cạnh đó.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold">
              Khía cạnh ưu tiên{' '}
              <span className="font-normal text-muted">· đang chọn {selected.length}</span>
            </span>
            <div role="group" aria-label="Khía cạnh ưu tiên" className="flex flex-wrap gap-1.5">
              {order.map((a) => {
                const on = selected.includes(a)
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={on}
                    className={`chip ${on ? 'on' : ''}`}
                    onClick={() => toggle(a)}
                  >
                    {on && '✓ '}
                    {nameOf(a)}
                  </button>
                )
              })}
            </div>
          </div>
          <PriceFilter
            min={priceMin}
            max={priceMax}
            activeRange={activeRange}
            onRange={(k) =>
              k === activeRange
                ? update({ min: undefined, max: undefined })
                : update({
                    min: RANGES[k].min ? String(RANGES[k].min) : undefined,
                    max: RANGES[k].max ? String(RANGES[k].max) : undefined,
                  })
            }
            onCustom={(min, max) =>
              update({ min: min ? String(min) : undefined, max: max ? String(max) : undefined })
            }
          />
          <p className="m-0 text-xs text-muted">
            Gợi ý dựa trên nội dung đánh giá của người mua, không dùng lịch sử mua hàng của bạn.
          </p>
        </aside>

        <section className="flex min-w-0 flex-col gap-3">
          {selected.length === 0 ? (
            <div className="blk flex flex-col items-center gap-2 px-6 py-14 text-center">
              <RecommendIcon size={48} className="text-disabled" />
              <h2 className="h2">Hãy chọn ít nhất một khía cạnh</h2>
              <p className="m-0 text-muted">
                Ví dụ chọn Pin và Giá cả nếu bạn cần một máy dùng lâu với giá hợp lý.
              </p>
            </div>
          ) : recs.isError ? (
            <ErrorNote error={recs.error} onRetry={() => void recs.refetch()} />
          ) : !recs.data ? (
            <div className="blk h-80 animate-pulse" aria-busy="true" />
          ) : items.length === 0 ? (
            <div className="blk flex flex-col items-center gap-2.5 px-6 py-14 text-center">
              <h2 className="h2">Không có máy nào trong khoảng giá này</h2>
              <p className="m-0 text-muted">Thử nới khoảng giá để xem gợi ý.</p>
              <button
                type="button"
                className="btn btn-out"
                onClick={() => update({ min: undefined, max: undefined })}
              >
                Bỏ giới hạn giá
              </button>
            </div>
          ) : (
            <>
              <div className="blk flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="h2">Xếp hạng theo {selected.map(nameOf).join(', ')}</h2>
                  <span className="text-[13px] text-muted">
                    {ranked.length} sản phẩm đủ dữ liệu trong khoảng giá
                  </span>
                </div>
                <span className="max-w-[360px] text-xs text-muted md:text-right">
                  Điểm phù hợp = trung bình điểm làm mịn của các khía cạnh đã chọn (0–100). Khía
                  cạnh dưới 8 lượt nhắc lấy theo mức chung của danh mục.
                </span>
              </div>
              {shown.map((r, i) => (
                <RecommendationCard
                  key={r.product.id}
                  rec={r}
                  rank={(page - 1) * PAGE_SIZE + i + 1}
                  nameOf={nameOf}
                />
              ))}
              <div className="flex justify-center">
                <Pagination
                  page={page}
                  size={PAGE_SIZE}
                  total={ranked.length}
                  onPage={(n) => update({ page: String(n) })}
                />
              </div>
              {fresh.length > 0 && (
                <div className="blk flex flex-col gap-2.5">
                  <h2 className="h3">Máy mới, chưa đủ dữ liệu để xếp hạng</h2>
                  {fresh.map((r) => (
                    <div
                      key={r.product.id}
                      className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3.5"
                    >
                      <PhoneArt productId={r.product.id} name={r.product.name} height={64} />
                      <div>
                        <Link to={`/products/${r.product.id}`} className="font-semibold">
                          {r.product.name}
                        </Link>{' '}
                        {r.product.is_new && <span className="tag new">Mới về</span>}
                        <div className="text-[13px] text-muted">{r.explanation}</div>
                      </div>
                      <span className="price">{formatVnd(r.product.price)}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}

function PriceFilter(props: {
  min?: number
  max?: number
  activeRange?: RangeKey
  onRange: (k: RangeKey) => void
  onCustom: (min?: number, max?: number) => void
}) {
  const fmt = (n?: number) => (n ? n.toLocaleString('vi-VN') : '')
  const [lo, setLo] = useState(fmt(props.min))
  const [hi, setHi] = useState(fmt(props.max))
  const [prev, setPrev] = useState([props.min, props.max])
  // Khi chọn khoảng giá có sẵn, cập nhật lại hai ô nhập.
  if (prev[0] !== props.min || prev[1] !== props.max) {
    setPrev([props.min, props.max])
    setLo(fmt(props.min))
    setHi(fmt(props.max))
  }
  const apply = (e?: FormEvent) => {
    e?.preventDefault()
    props.onCustom(toNumber(lo), toNumber(hi))
  }
  return (
    <form onSubmit={apply} className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold">Khoảng giá</span>
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(RANGES) as RangeKey[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={props.activeRange === k}
            className={`chip ${props.activeRange === k ? 'on' : ''}`}
            onClick={() => props.onRange(k)}
          >
            {RANGES[k].label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
        <input
          className="inp"
          inputMode="numeric"
          aria-label="Giá từ"
          placeholder="Từ"
          value={lo}
          onChange={(e) => setLo(e.target.value)}
          onBlur={() => apply()}
        />
        <span className="text-muted">–</span>
        <input
          className="inp"
          inputMode="numeric"
          aria-label="Giá đến"
          placeholder="Đến"
          value={hi}
          onChange={(e) => setHi(e.target.value)}
          onBlur={() => apply()}
        />
      </div>
    </form>
  )
}

function RecommendationCard({
  rec,
  rank,
  nameOf,
}: {
  rec: Recommendation
  rank: number
  nameOf: (a: AspectCode) => string
}) {
  const top = rank === 1
  const { product } = rec
  return (
    <article className={`rc ${top ? 'top' : ''}`} aria-label={`Hạng ${rank}: ${product.name}`}>
      <div className="flex flex-col items-center gap-2">
        <span className={`rk ${top ? 'top' : ''}`}>#{rank}</span>
        <Link to={`/products/${product.id}`} aria-hidden="true" tabIndex={-1}>
          <PhoneArt productId={product.id} name={product.name} height={96} />
        </Link>
      </div>
      <div className="flex min-w-0 flex-col gap-2.5">
        <div>
          <Link to={`/products/${product.id}`} className="h3">
            {product.name}
          </Link>
          <div className="price mt-0.5 text-base">{formatVnd(product.price)}</div>
        </div>
        <div className="flex flex-col gap-1.5">
          {rec.aspect_scores.map((s) => (
            <div
              key={s.aspect}
              className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-x-3 gap-y-1 text-[13px] md:grid-cols-[130px_minmax(0,1fr)_210px]"
            >
              <span className="font-semibold">{nameOf(s.aspect)}</span>
              {s.enough_data ? (
                <>
                  <span className="sent h-2">
                    <span
                      className="bg-primary"
                      style={{ width: `${Math.round(s.smoothed_score * 100)}%` }}
                    />
                  </span>
                  <span className="col-span-2 whitespace-nowrap text-muted md:col-span-1 md:text-right">
                    <b className="text-ink">{Math.round(s.smoothed_score * 100)}</b> điểm ·{' '}
                    {formatPercent(s.n_pos / s.n_total)} khen · {s.n_total} lượt
                  </span>
                </>
              ) : (
                <>
                  <span className="insufficient h-2 rounded-full" />
                  <span className="col-span-2 whitespace-nowrap text-muted md:col-span-1 md:text-right">
                    Chưa đủ dữ liệu · {s.n_total} lượt
                  </span>
                </>
              )}
            </div>
          ))}
        </div>
        <p className="m-0 rounded-ctl bg-page-staff px-3 py-2.5 text-[13px] text-ink-2">
          {rec.explanation}
        </p>
      </div>
      <div className="flex h-full flex-col items-stretch gap-2.5 md:items-end">
        <div className="md:text-right">
          <span className="block text-xs text-muted">Điểm phù hợp</span>
          <span className="text-[28px] leading-tight font-bold">{Math.round(rec.score * 100)}</span>
          <span className="text-[13px] text-muted">/100</span>
        </div>
        <Link to={`/products/${product.id}#khia-canh`} className="btn btn-out w-full">
          Xem đánh giá
        </Link>
        <AddToCartButton product={product} className="w-full" />
      </div>
    </article>
  )
}
