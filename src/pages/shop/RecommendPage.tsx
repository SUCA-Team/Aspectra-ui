import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAspects, useRecommendations, type Recommendation } from '@/api'
import { ChevronDownIcon, RecommendIcon } from '@/components/icons'
import { AddToCartButton } from '@/components/product/AddToCartButton'
import { PhoneArt } from '@/components/product/PhoneArt'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { RankStar } from '@/components/ui/RankStar'
import { ASPECT_CODES, ASPECT_LABELS, isAspectCode, type AspectCode } from '@/constants/aspects'
import { PRICE_RANGES, type PriceKey } from '@/constants/price-ranges'
import { formatPercent, formatVnd } from '@/lib/format'
import { pageRows, useListParams } from '@/lib/use-list'

/**
 * MH-03 · Gợi ý theo khía cạnh ưu tiên — UC04 (Bảng 5.52).
 * Chọn khía cạnh ưu tiên và khoảng giá; danh sách xếp hạng kèm điểm phù hợp, điểm từng khía cạnh
 * kèm số lượt nhắc và câu giải thích; vị trí riêng cho sản phẩm mới chưa đủ dữ liệu.
 * Tiêu chí chỉ giữ trên URL trong phiên; lưu tiêu chí khi người mua đồng ý là Giai đoạn 2 (UC09).
 * Trạng thái riêng: chưa chọn khía cạnh, sản phẩm chưa đủ dữ liệu, khoảng giá không có sản phẩm.
 */

/** Thẻ xếp hạng cao nên mặc định năm máy mỗi trang. */
const PAGE_SIZES = [5, 10, 20]
/** Thẻ hiện sẵn tối đa bốn khía cạnh, phần còn lại mở bằng nút. */
const MAX_ROWS = 4
/** Giá thấp hơn mức này gần như chắc chắn là gõ thiếu số 0, ví dụ "7" cho 7 triệu. */
const MIN_PRICE = 100_000

const toNumber = (v: string | null) => {
  const n = Number((v ?? '').replace(/\D/g, ''))
  return v && n > 0 ? n : undefined
}

/** Lỗi của khoảng giá (từ ô nhập hoặc từ URL); undefined khi dùng được. */
function rangeProblem(min?: number, max?: number): string | undefined {
  if ([min, max].some((n) => n !== undefined && n < MIN_PRICE))
    return 'Nhập đủ số tiền, ví dụ 7.000.000 cho 7 triệu.'
  if (min !== undefined && max !== undefined && min > max)
    return 'Giá từ đang lớn hơn giá đến. Hãy đổi lại hai ô.'
  return undefined
}

export default function RecommendPage() {
  const [params, setParams] = useSearchParams()
  const { data: aspectList } = useAspects()
  const order = aspectList
    ? [...aspectList].sort((a, b) => a.display_order - b.display_order).map((a) => a.code)
    : [...ASPECT_CODES]
  const nameOf = (a: AspectCode) => aspectList?.find((x) => x.code === a)?.name ?? ASPECT_LABELS[a]

  const paging = useListParams({ defaultSize: 5, sizes: PAGE_SIZES, preventScrollReset: true })
  const selected = (params.get('aspects') ?? '').split(',').filter(isAspectCode)
  const priceMin = toNumber(params.get('min'))
  const priceMax = toNumber(params.get('max'))
  const priceError = rangeProblem(priceMin, priceMax)
  const hasPrice = priceMin !== undefined || priceMax !== undefined

  const recs = useRecommendations({
    aspects: priceError ? [] : selected,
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
        next.delete('page')
        return next
      },
      { preventScrollReset: true },
    )

  const toggle = (a: AspectCode) => {
    const next = selected.includes(a) ? selected.filter((x) => x !== a) : [...selected, a]
    update({ aspects: next.join(',') || undefined })
  }
  const clearPrice = () => update({ min: undefined, max: undefined })
  const activeRange = (Object.keys(PRICE_RANGES) as PriceKey[]).find(
    (k) => PRICE_RANGES[k].min === priceMin && PRICE_RANGES[k].max === priceMax,
  )

  const items = selected.length > 0 ? (recs.data?.items ?? []) : []
  const ranked = items.filter((r) => !r.insufficient_data)
  const fresh = items.filter((r) => r.insufficient_data)
  // Số trang trên URL có thể vượt danh sách (liên kết cũ, đổi bộ lọc) → về trang cuối.
  const shown = pageRows(ranked, paging)

  // Đang tải tiêu chí mới thì danh sách cũ còn trên màn hình (keepPreviousData).
  const updating = recs.isPlaceholderData
  const criteria =
    selected.length > MAX_ROWS
      ? `${selected.length} khía cạnh đã chọn`
      : selected.map(nameOf).join(', ')
  const [results, setResults] = useState<HTMLElement | null>(null)
  const [typingPrice, setTypingPrice] = useState(false)

  let status = ''
  if (selected.length > 0 && !recs.isError) {
    if (priceError) status = priceError
    else if (!recs.data || updating) status = 'Đang xếp hạng…'
    else if (items.length === 0) status = 'Không có máy nào trong khoảng giá này.'
    else status = `Có ${ranked.length} máy xếp hạng theo ${criteria}.`
  }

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
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="font-semibold">
                Khía cạnh ưu tiên{' '}
                <span className="font-normal text-muted">· đang chọn {selected.length}</span>
              </span>
              {selected.length > 0 && (
                <button
                  type="button"
                  className="cursor-pointer border-0 bg-transparent p-0 font-medium whitespace-nowrap text-primary hover:underline max-md:-my-2 max-md:min-h-touch"
                  aria-label="Bỏ chọn tất cả khía cạnh"
                  onClick={() => update({ aspects: undefined })}
                >
                  Bỏ chọn
                </button>
              )}
            </div>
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
            error={priceError}
            activeRange={activeRange}
            onTyping={setTypingPrice}
            onChange={(min, max) =>
              update({ min: min ? String(min) : undefined, max: max ? String(max) : undefined })
            }
          />
          <p className="m-0 text-xs text-muted">
            Gợi ý dựa trên nội dung đánh giá của người mua, không dùng lịch sử mua hàng của bạn.
          </p>
        </aside>

        <section
          ref={setResults}
          tabIndex={-1}
          aria-label="Kết quả gợi ý"
          className="flex min-w-0 scroll-mt-32 flex-col gap-3 outline-none"
        >
          <p role="status" className="sr-only">
            {status}
          </p>
          {selected.length === 0 ? (
            <div className="blk flex flex-col items-center gap-2 px-6 py-14 text-center">
              <RecommendIcon size={48} className="text-disabled" />
              <h2 className="h2">Hãy chọn ít nhất một khía cạnh</h2>
              <p className="m-0 text-muted">
                Ví dụ chọn Pin và Giá cả nếu bạn cần một máy dùng lâu với giá hợp lý.
              </p>
            </div>
          ) : priceError ? (
            <div className="blk flex flex-col items-center gap-2.5 px-6 py-14 text-center">
              <h2 className="h2">Khoảng giá chưa đúng</h2>
              <p className="m-0 text-muted">{priceError}</p>
              <button type="button" className="btn btn-out" onClick={clearPrice}>
                Bỏ giới hạn giá
              </button>
            </div>
          ) : recs.isError ? (
            <ErrorNote error={recs.error} onRetry={() => void recs.refetch()} />
          ) : !recs.data ? (
            <div className="blk h-80 animate-pulse" aria-busy="true" />
          ) : items.length === 0 ? (
            <div className="blk flex flex-col items-center gap-2.5 px-6 py-14 text-center">
              <h2 className="h2">Không có máy nào trong khoảng giá này</h2>
              <p className="m-0 text-muted">Thử nới khoảng giá để xem gợi ý.</p>
              <button type="button" className="btn btn-out" onClick={clearPrice}>
                Bỏ giới hạn giá
              </button>
            </div>
          ) : (
            <div
              aria-busy={updating}
              className={`flex flex-col gap-3 transition-opacity ${updating ? 'opacity-55' : ''}`}
            >
              <div className="blk">
                <h2 className="h2">Xếp hạng theo {criteria}</h2>
                <span className="text-[13px] text-muted">
                  {updating
                    ? 'Đang xếp hạng lại…'
                    : `${ranked.length} sản phẩm đủ dữ liệu${hasPrice ? ' trong khoảng giá' : ''}`}
                </span>
                <ScoreHelp />
              </div>
              {shown.map((r) => (
                <RecommendationCard
                  key={r.product.id}
                  rec={r}
                  rank={ranked.indexOf(r) + 1}
                  nameOf={nameOf}
                />
              ))}
              {ranked.length > 0 && (
                <div className="blk py-3">
                  <ListFooter
                    list={paging}
                    total={ranked.length}
                    noun="sản phẩm"
                    stale={updating}
                  />
                </div>
              )}
              {fresh.length > 0 && (
                <div className="blk flex flex-col gap-2.5">
                  <h2 className="h3">Máy mới, chưa đủ dữ liệu để xếp hạng</h2>
                  {fresh.map((r) => (
                    <div
                      key={r.product.id}
                      className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3.5"
                    >
                      <PhoneArt
                        productId={r.product.id}
                        name={r.product.name}
                        imageUrl={r.product.image_url}
                        height={64}
                      />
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
            </div>
          )}
        </section>
      </div>
      {/* Đang gõ giá thì ẩn, để không che thông báo lỗi và nút Áp dụng. */}
      {selected.length > 0 && results && !typingPrice && (
        <ResultsBar
          target={results}
          label={
            ranked.length > 0 && !priceError ? `Xem ${ranked.length} máy phù hợp` : 'Xem kết quả'
          }
        />
      )}
    </div>
  )
}

/** Cách tính điểm (mục 5.3.6) bằng lời thường; đóng sẵn để danh sách lên cao hơn. */
function ScoreHelp() {
  return (
    <details className="mt-1 text-[13px] text-ink-2">
      <summary className="w-fit cursor-pointer py-3 font-medium text-primary md:py-1">
        Điểm phù hợp được tính thế nào?
      </summary>
      <ul className="m-0 flex max-w-[70ch] list-disc flex-col gap-1 pt-1 pl-5">
        <li>Là trung bình điểm của các khía cạnh bạn chọn, cao nhất là 100.</li>
        <li>
          Điểm mỗi khía cạnh tính từ tỉ lệ khen. Càng ít lượt nhắc, điểm càng được kéo về mức trung
          bình của khía cạnh đó, nên 100% khen chưa chắc được 100 điểm.
        </li>
        <li>Dưới 8 lượt nhắc là chưa đủ dữ liệu, trang không hiện tỉ lệ.</li>
        <li>Bằng điểm thì máy có nhiều lượt nhắc hơn đứng trước.</li>
        <li>“Đánh giá chung” là nhận xét về cả chiếc máy, không nói riêng khía cạnh nào.</li>
      </ul>
    </details>
  )
}

/**
 * Thanh dưới màn hình hẹp: bộ lọc nằm trên, kết quả nằm ngoài tầm nhìn, nên cho biết đã có kết quả
 * và đưa tới đó. Tự ẩn khi phần kết quả đã vào hai phần ba trên của màn hình.
 */
function ResultsBar({ target, label }: { target: HTMLElement; label: string }) {
  const [below, setBelow] = useState(false)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([entry]) => setBelow(!!entry && !entry.isIntersecting && entry.boundingClientRect.top > 0),
      { rootMargin: '0px 0px -35% 0px' },
    )
    io.observe(target)
    return () => io.disconnect()
  }, [target])

  // Báo chiều cao thanh để nút nổi ở góc phải dưới nằm lên trên.
  useEffect(() => {
    if (!below) return
    const root = document.documentElement.style
    root.setProperty('--dock', '64px')
    return () => void root.removeProperty('--dock')
  }, [below])

  if (!below) return null
  const go = () => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    target.focus({ preventScroll: true })
    target.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
  }
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden">
      <button type="button" className="btn btn-pri w-full" onClick={go}>
        {label}
      </button>
    </div>
  )
}

function PriceFilter(props: {
  min?: number
  max?: number
  error?: string
  activeRange?: PriceKey
  onTyping: (typing: boolean) => void
  onChange: (min?: number, max?: number) => void
}) {
  const fmt = (n?: number) => (n ? n.toLocaleString('vi-VN') : '')
  const [lo, setLo] = useState(fmt(props.min))
  const [hi, setHi] = useState(fmt(props.max))
  const [prev, setPrev] = useState([props.min, props.max])
  const [problem, setProblem] = useState<string>()
  // Màn hình hẹp: khoảng giá thu gọn sẵn để kết quả lên cao hơn; đã đặt giá thì mở.
  const [open, setOpen] = useState(props.min !== undefined || props.max !== undefined)
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  // Khi khoảng giá đổi từ bên ngoài (mức có sẵn, bỏ giới hạn), cập nhật lại hai ô nhập.
  if (prev[0] !== props.min || prev[1] !== props.max) {
    setPrev([props.min, props.max])
    setLo(fmt(props.min))
    setHi(fmt(props.max))
    setProblem(undefined)
  }
  const error = problem ?? props.error
  const summary = props.activeRange
    ? PRICE_RANGES[props.activeRange].label
    : props.min && props.max
      ? `${fmt(props.min)} – ${fmt(props.max)} ₫`
      : props.min
        ? `Từ ${fmt(props.min)} ₫`
        : props.max
          ? `Đến ${fmt(props.max)} ₫`
          : 'Tất cả'

  const apply = (e: FormEvent) => {
    e.preventDefault()
    const min = toNumber(lo)
    const max = toNumber(hi)
    const notNumber = (v: string, n?: number) => v.trim() !== '' && n === undefined
    const found =
      notNumber(lo, min) || notNumber(hi, max)
        ? 'Giá phải là số lớn hơn 0.'
        : rangeProblem(min, max)
    setProblem(found)
    if (found) {
      // Đưa con trỏ về ô sai; hai ô ngược nhau thì về ô giá từ.
      const bad = (v: string, n?: number) => notNumber(v, n) || (n !== undefined && n < MIN_PRICE)
      const wrong = !bad(lo, min) && bad(hi, max) ? 1 : 0
      form.current?.querySelectorAll('input')[wrong]?.focus()
      return
    }
    if (min === props.min && max === props.max) return
    props.onChange(min, max)
  }
  const pick = (k: PriceKey) =>
    k === props.activeRange
      ? props.onChange(undefined, undefined)
      : props.onChange(PRICE_RANGES[k].min, PRICE_RANGES[k].max)

  const field = (label: string, hint: string, value: string, set: (v: string) => void) => (
    <input
      className={`inp ${error ? 'err' : ''}`}
      inputMode="numeric"
      aria-label={label}
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-err` : undefined}
      placeholder={hint}
      value={value}
      onChange={(e) => {
        set(e.target.value)
        setProblem(undefined)
      }}
      onFocus={() => props.onTyping(true)}
      // Rời ô chỉ thêm dấu chấm phân cách; khoảng giá chỉ đổi khi bấm Áp dụng hoặc Enter.
      onBlur={() => {
        props.onTyping(false)
        set(fmt(toNumber(value)) || value)
      }}
    />
  )

  return (
    <form ref={form} onSubmit={apply} noValidate className="flex flex-col gap-2">
      <span className="hidden text-[13px] font-semibold lg:block">Khoảng giá</span>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-box`}
        className="flex min-h-touch cursor-pointer items-center justify-between gap-2 border-0 bg-transparent p-0 text-left text-[13px] font-semibold lg:hidden"
        onClick={() => setOpen((v) => !v)}
      >
        <span>
          Khoảng giá <span className="font-normal text-muted">· {summary}</span>
        </span>
        <ChevronDownIcon className={open ? 'rotate-180' : ''} />
      </button>
      <div id={`${id}-box`} className={`flex-col gap-2 lg:flex ${open ? 'flex' : 'hidden'}`}>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(PRICE_RANGES) as PriceKey[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={props.activeRange === k}
              className={`chip ${props.activeRange === k ? 'on' : ''}`}
              onClick={() => pick(k)}
            >
              {PRICE_RANGES[k].label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
          {field('Giá từ', 'Từ', lo, setLo)}
          <span className="text-muted">–</span>
          {field('Giá đến', 'Đến', hi, setHi)}
        </div>
        {error && (
          <span id={`${id}-err`} role="alert" className="ferr">
            {error}
          </span>
        )}
        <button type="submit" className="btn btn-out w-full">
          Áp dụng khoảng giá
        </button>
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
  const [showAll, setShowAll] = useState(false)
  const hidden = rec.aspect_scores.length - MAX_ROWS
  const rows = showAll ? rec.aspect_scores : rec.aspect_scores.slice(0, MAX_ROWS)
  return (
    <article className={`rc ${top ? 'top' : ''}`} aria-label={`Hạng ${rank}: ${product.name}`}>
      <div className="rc-art flex flex-col items-center gap-2">
        <RankStar rank={rank} size={42} prefix="#" />
        <Link to={`/products/${product.id}`} aria-hidden="true" tabIndex={-1}>
          <PhoneArt
            productId={product.id}
            name={product.name}
            imageUrl={product.image_url}
            className="h-16 w-auto md:h-28"
          />
        </Link>
      </div>
      <div className="rc-main">
        <div className="rc-head">
          <Link to={`/products/${product.id}`} className="h3">
            {product.name}
          </Link>
          <div className="price mt-0.5 text-base">{formatVnd(product.price)}</div>
        </div>
        <div className="rc-body">
          <div className="flex flex-col gap-2 md:gap-1.5">
            {rows.map((s) => (
              <div
                key={s.aspect}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-[13px] md:grid-cols-[130px_minmax(0,1fr)_210px]"
              >
                <span className="font-semibold">{nameOf(s.aspect)}</span>
                {s.enough_data ? (
                  <>
                    <span className="sent order-last col-span-2 h-2 md:order-none md:col-span-1">
                      <span
                        className="bg-primary"
                        style={{ width: `${Math.round(s.smoothed_score * 100)}%` }}
                      />
                    </span>
                    <span className="text-right whitespace-nowrap text-muted">
                      <b className="text-ink">{Math.round(s.smoothed_score * 100)}</b> điểm ·{' '}
                      {formatPercent(s.n_pos / s.n_total)} khen · {s.n_total} lượt
                    </span>
                  </>
                ) : (
                  <>
                    <span className="insufficient order-last col-span-2 h-2 rounded-full md:order-none md:col-span-1" />
                    <span className="text-right whitespace-nowrap text-muted">
                      Chưa đủ dữ liệu · {s.n_total} lượt
                    </span>
                  </>
                )}
              </div>
            ))}
            {hidden > 0 && (
              <button
                type="button"
                aria-expanded={showAll}
                className="w-fit cursor-pointer border-0 bg-transparent p-0 text-[13px] font-medium text-primary hover:underline max-md:min-h-touch"
                onClick={() => setShowAll((v) => !v)}
              >
                {showAll ? 'Thu gọn' : `Xem thêm ${hidden} khía cạnh`}
              </button>
            )}
          </div>
          <p className="m-0 rounded-ctl bg-page-staff px-3 py-2.5 text-[13px] text-pretty text-ink-2">
            {rec.explanation}
          </p>
        </div>
      </div>
      <div className="rc-side">
        <div className="rc-score">
          <span className="block text-xs text-muted">Điểm phù hợp</span>
          <span className="text-[28px] leading-tight font-bold">{Math.round(rec.score * 100)}</span>
          <span className="text-[13px] text-muted">/100</span>
        </div>
        <div className="rc-act">
          <Link
            to={`/products/${product.id}#khia-canh`}
            className="btn btn-out"
            aria-label={`Xem đánh giá: ${product.name}`}
          >
            Xem đánh giá
          </Link>
          <AddToCartButton product={product} />
        </div>
      </div>
    </article>
  )
}
