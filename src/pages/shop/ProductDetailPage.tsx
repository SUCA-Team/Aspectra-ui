import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import {
  ApiError,
  describeError,
  useAddToCart,
  useProduct,
  useProductAspects,
  useProductReviews,
  useProducts,
  type AspectStat,
  type ProductDetail,
} from '@/api'
import { AspectBreakdown, AspectLegend } from '@/components/aspects/AspectBreakdown'
import { SearchEmptyIcon, ZoomIcon } from '@/components/icons'
import { Commitments } from '@/components/product/Commitments'
import { PhoneArt } from '@/components/product/PhoneArt'
import { ProductCard } from '@/components/product/ProductCard'
import { CompareButton } from '@/components/product/CompareButton'
import { Lightbox } from '@/components/product/Lightbox'
import { SaveButton } from '@/components/product/SaveButton'
import { ServiceFeedback } from '@/components/product/ServiceFeedback'
import { StickyBuyBar } from '@/components/product/StickyBuyBar'
import { ReviewItem } from '@/components/review/ReviewItem'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { QuantityStepper } from '@/components/ui/QuantityStepper'
import { Stars } from '@/components/ui/Stars'
import {
  ASPECT_LABELS,
  isAspectCode,
  POLARITIES,
  POLARITY_META,
  type AspectCode,
  type Polarity,
} from '@/constants/aspects'
import { LOW_STOCK_MAX } from '@/constants/orders'
import { isStaffRole } from '@/constants/roles'
import { formatPercent, formatStar, formatVnd } from '@/lib/format'
import { PHONES } from '@/config/categories'
import { starPoints } from '@/lib/star'
import { BACKEND } from '@/config/backend'
import { directCheckoutPath } from '@/lib/checkout'
import { useListParams } from '@/lib/use-list'
import { NotFoundPage } from '@/pages/StatusPages'
import { isSessionValid, useAuthStore } from '@/stores/auth-store'

/**
 * MH-02 · Chi tiết sản phẩm — UC02, UC03, UC24 (Bảng 5.52).
 * Ảnh, giá, thông số, số lượng còn, Thêm vào giỏ; biểu đồ mười khía cạnh kèm số lượt nhắc; danh sách
 * đánh giá lọc theo khía cạnh và cực, không hiện tên người viết.
 * Khía cạnh và cực đang lọc giữ trên URL (?aspect=&polarity=&page=) để liên kết thẳng tới đúng
 * các đánh giá tạo nên một con số.
 */
export default function ProductDetailPage() {
  const productId = Number(useParams().productId)
  const product = useProduct(productId)

  if (product.isError) {
    if (product.error instanceof ApiError && product.error.status === 404) return <NotFoundPage />
    return (
      <div data-screen="MH-02" className="mt-4">
        <ErrorNote error={product.error} onRetry={() => void product.refetch()} />
      </div>
    )
  }
  if (product.isPending) {
    return <div data-screen="MH-02" className="blk mt-4 h-[520px] animate-pulse" aria-busy="true" />
  }
  return <ProductView product={product.data} />
}

function ProductView({ product }: { product: ProductDetail }) {
  const aspects = useProductAspects(product.id)
  const hasReviews = product.review_count > 0

  return (
    <div data-screen="MH-02" className="flex flex-col gap-3">
      <nav
        className="flex flex-wrap items-center gap-1.5 py-3 text-[13px] text-muted"
        aria-label="Breadcrumb"
      >
        <Link to="/" className="text-primary">
          Trang chủ
        </Link>
        <span aria-hidden="true">›</span>
        <Link to="/" className="text-primary">
          {PHONES.label}
        </Link>
        <span aria-hidden="true">›</span>
        <Link to={`/?brand_id=${product.brand.id}`} className="text-primary">
          {product.brand.name}
        </Link>
        <span aria-hidden="true">›</span>
        <span>{product.name}</span>
      </nav>

      <section className="blk px-5 py-4">
        <div className="flex flex-wrap items-center gap-3.5 border-b border-line pb-3">
          <h1 className="h1">{product.name}</h1>
          <a href="#danh-gia" className="text-[13px] whitespace-nowrap">
            <span className="stars">★</span>{' '}
            <b>
              {hasReviews
                ? `${formatStar(product.avg_star)} · ${product.review_count} đánh giá`
                : 'Chưa có đánh giá'}
            </b>
          </a>
          <span className="text-[13px] text-muted" aria-hidden="true">
            |
          </span>
          <a href="#thong-so" className="link text-[13px]">
            Thông số
          </a>
          {hasReviews && (
            <>
              <span className="text-[13px] text-muted" aria-hidden="true">
                |
              </span>
              <a href="#khia-canh" className="link text-[13px]">
                Khen chê theo khía cạnh
              </a>
            </>
          )}
          <span className="ml-auto flex flex-wrap items-center gap-x-4">
            <CompareButton product={product} variant="text" />
            <SaveButton product={product} variant="text" />
          </span>
        </div>

        <div className="grid gap-7 pt-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-3">
            <Gallery product={product} />
            <div className="rounded-blk border border-line px-4 py-3.5">
              <h2 className="h3 mb-3">Aspectra cam kết</h2>
              <Commitments compact />
            </div>
          </div>

          <div className="flex flex-col gap-3.5">
            <BuyBox product={product} />
            {hasReviews ? (
              aspects.data && (
                <BuyerSummary stats={aspects.data} reviewCount={product.review_count} />
              )
            ) : (
              <div className="note info">
                Sản phẩm mới, chưa có đánh giá. Tỉ lệ khen chê theo khía cạnh sẽ hiện khi có đủ đánh
                giá từ người mua.
              </div>
            )}
            <SpecTable specs={product.specs} description={product.description} />
          </div>
        </div>
      </section>

      {hasReviews ? (
        <AspectAndReviews product={product} stats={aspects.data} statsError={aspects.error} />
      ) : (
        <section className="blk flex flex-col items-center gap-2 px-5 py-10 text-center">
          <SearchEmptyIcon className="text-disabled" />
          <h2 className="h2">Chưa có đánh giá nào</h2>
          <p className="m-0 max-w-[520px] text-[13px] text-muted">
            Tỉ lệ khen, chê theo từng khía cạnh sẽ hiện khi sản phẩm có đủ đánh giá từ người mua.
          </p>
        </section>
      )}

      <ServiceFeedback productId={product.id} />
      <SimilarProducts product={product} />
    </div>
  )
}

const STAR = starPoints(200, 210, 200, 0.5)

function Gallery({ product }: { product: ProductDetail }) {
  const images = product.images.length ? product.images : [null]
  const [current, setCurrent] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  return (
    <>
      <div className="relative flex h-[300px] items-center justify-center overflow-hidden rounded-blk bg-sun-soft md:h-[440px]">
        <svg
          viewBox="0 0 400 400"
          aria-hidden="true"
          className="absolute h-[125%] text-sun opacity-60"
        >
          <polygon points={STAR} fill="currentColor" />
        </svg>
        <PhoneArt
          productId={product.id}
          name={product.name}
          imageUrl={images[current]}
          className="relative h-[240px] w-auto md:h-[340px]"
        />
        {product.images.length > 0 && (
          <button
            type="button"
            aria-label="Xem ảnh lớn"
            onClick={() => setZoomed(true)}
            className="group/zoom absolute inset-0 cursor-zoom-in border-0 bg-transparent"
          >
            <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink shadow group-hover/zoom:bg-sun group-hover/zoom:text-on-sun">
              <ZoomIcon size={16} />
              Xem ảnh lớn
            </span>
          </button>
        )}
      </div>
      {zoomed && (
        <Lightbox
          images={product.images}
          name={product.name}
          start={current}
          onClose={(i) => {
            setCurrent(i)
            setZoomed(false)
          }}
        />
      )}
      {images.length > 1 && (
        <div className="flex gap-2">
          {images.map((src, i) => (
            <button
              key={src ?? i}
              type="button"
              aria-label={`Ảnh ${i + 1}`}
              aria-pressed={i === current}
              onClick={() => setCurrent(i)}
              className={`size-16 cursor-pointer overflow-hidden rounded-ctl bg-page ${
                i === current ? 'border-2 border-primary' : 'border border-line'
              }`}
            >
              {src && <img src={src} alt="" className="size-full object-contain" />}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

/** Giá, tình trạng, số lượng, Mua ngay / Thêm vào giỏ (UC24). */
function BuyBox({ product }: { product: ProductDetail }) {
  const navigate = useNavigate()
  const location = useLocation()
  const hasSession = useAuthStore(isSessionValid)
  const role = useAuthStore((s) => s.role)
  const addToCart = useAddToCart()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [actions, setActions] = useState<HTMLElement | null>(null)

  const discontinued = product.status === 'discontinued'
  const soldOut = product.stock === 0
  const unavailable =
    discontinued ||
    soldOut ||
    (addToCart.error instanceof ApiError && addToCart.error.code === 'PRODUCT_UNAVAILABLE')

  // Mua ngay: sang đặt hàng với đúng sản phẩm này, không qua giỏ và không kèm hàng trong giỏ. Chưa
  // đăng nhập thì guard của /checkout đưa qua đăng nhập rồi trở lại bước đặt hàng.
  const buyNow = () => navigate(directCheckoutPath([{ product_id: product.id, quantity }]))

  const submit = () => {
    // Chưa đăng nhập: đăng nhập rồi quay lại đúng trang sản phẩm (UC24 luồng 1a).
    if (!hasSession) {
      void navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)
      return
    }
    setAdded(false)
    addToCart.mutate(
      { product_id: product.id, quantity },
      {
        onSuccess: () => setAdded(true),
      },
    )
  }

  const priceRow = (muted: boolean) => (
    <div className="flex items-baseline gap-2.5">
      <span className={`price text-[26px] ${muted ? 'text-disabled' : ''}`}>
        {formatVnd(product.price)}
      </span>
      {!muted && <span className="text-[13px] text-muted">Giá đã gồm VAT</span>}
    </div>
  )

  if (unavailable) {
    return (
      <>
        {priceRow(true)}
        <div className="note warn">
          {discontinued || !soldOut ? (
            <span>
              <b>Sản phẩm đã ngừng bán.</b> Bạn có thể xem các máy cùng tầm giá bên dưới.
            </span>
          ) : (
            <span>
              <b>Tạm hết hàng.</b> Sản phẩm sẽ mở bán lại khi kho được bổ sung. Bạn có thể xem các
              máy cùng tầm giá bên dưới.
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" className="btn btn-lg" disabled>
            {discontinued || !soldOut ? 'Ngừng bán' : 'Hết hàng'}
          </button>
          <a href="#tuong-tu" className="btn btn-out btn-lg">
            Xem máy tương tự
          </a>
        </div>
      </>
    )
  }

  const staff = isStaffRole(role)
  const lowStock = product.stock <= LOW_STOCK_MAX
  const errorText =
    addToCart.error &&
    (addToCart.error instanceof ApiError && addToCart.error.code === 'OUT_OF_STOCK'
      ? addToCart.error.message
      : describeError(addToCart.error).message)

  return (
    <>
      {priceRow(false)}
      <p className="m-0 text-[13px]">
        Tình trạng:{' '}
        <b className={lowStock ? 'text-warn' : 'text-pos-fg'}>
          {lowStock ? 'Sắp hết' : 'Còn hàng'}
        </b>{' '}
        <span className="text-muted">({product.stock} sản phẩm)</span>
      </p>
      {staff ? (
        <div className="note info">
          Tài khoản nhân viên không đặt hàng được. Đăng nhập bằng tài khoản người mua để mua sản
          phẩm này.
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <span className="text-[13px]">Số lượng</span>
            <QuantityStepper
              value={quantity}
              max={product.stock}
              onChange={(n) => {
                setQuantity(n)
                setAdded(false)
              }}
            />
          </div>
          <div
            ref={setActions}
            className={`grid gap-2.5 ${BACKEND.directOrder ? 'grid-cols-2' : 'grid-cols-1'}`}
          >
            {BACKEND.directOrder && (
              <button
                type="button"
                className="btn btn-sun btn-lg h-14 flex-col gap-0 leading-tight"
                onClick={() => void buyNow()}
              >
                MUA NGAY
                <span className="text-xs font-medium">Giao tận nơi hoặc COD</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-out btn-lg h-14"
              disabled={addToCart.isPending}
              onClick={submit}
            >
              Thêm vào giỏ
            </button>
          </div>
          <StickyBuyBar
            product={product}
            quantity={quantity}
            anchor={actions}
            adding={addToCart.isPending}
            added={added}
            onBuy={BACKEND.directOrder ? () => void buyNow() : undefined}
            onAdd={submit}
          />
          {added && (
            <div role="status" className="note ok items-center justify-between">
              <span>Đã thêm {quantity} sản phẩm vào giỏ hàng.</span>
              <Link to="/cart" className="link whitespace-nowrap">
                Xem giỏ hàng
              </Link>
            </div>
          )}
          {errorText && (
            <div role="alert" className="note err">
              {errorText}
            </div>
          )}
        </>
      )}
    </>
  )
}

/** "Người mua nói gì": hai khía cạnh khen nhiều nhất, hai khía cạnh chê nhiều nhất (đủ dữ liệu). */
function BuyerSummary({ stats, reviewCount }: { stats: AspectStat[]; reviewCount: number }) {
  const enough = stats.filter((s) => s.enough_data)
  const praised = [...enough]
    .filter((s) => s.n_pos > 0)
    .sort((a, b) => b.n_pos / b.n_total - a.n_pos / a.n_total)
    .slice(0, 2)
  const criticized = [...enough]
    .filter((s) => s.n_neg > 0)
    .sort((a, b) => b.n_neg / b.n_total - a.n_neg / a.n_total)
    .slice(0, 2)
  if (praised.length + criticized.length === 0) return null
  return (
    <section
      aria-labelledby="h-sum"
      className="flex flex-col gap-2.5 rounded-blk border border-sun-strong bg-sun-soft px-4 py-3.5"
    >
      <div className="flex items-center justify-between">
        <h2 id="h-sum" className="h3">
          Người mua nói gì
        </h2>
        <span className="text-xs text-muted">Từ {reviewCount} đánh giá</span>
      </div>
      <div className="grid grid-cols-[88px_1fr] items-start gap-x-3 gap-y-2 text-[13px]">
        {praised.length > 0 && (
          <>
            <span className="text-muted">Khen nhiều</span>
            <span className="flex flex-wrap gap-1.5">
              {praised.map((s) => (
                <span key={s.aspect} className="pill p-pos">
                  + {ASPECT_LABELS[s.aspect]} · {formatPercent(s.n_pos / s.n_total)} khen
                </span>
              ))}
            </span>
          </>
        )}
        {criticized.length > 0 && (
          <>
            <span className="text-muted">Chê nhiều</span>
            <span className="flex flex-wrap gap-1.5">
              {criticized.map((s) => (
                <span key={s.aspect} className="pill p-neg">
                  − {ASPECT_LABELS[s.aspect]} · {formatPercent(s.n_neg / s.n_total)} chê
                </span>
              ))}
            </span>
          </>
        )}
      </div>
      <a href="#khia-canh" className="link text-[13px]">
        Xem đủ 10 khía cạnh và đánh giá gốc ↓
      </a>
    </section>
  )
}

function SpecTable({
  specs,
  description,
}: {
  specs: Record<string, string>
  description: string | null
}) {
  const rows = Object.entries(specs)
  return (
    <section id="thong-so" aria-labelledby="h-spec" className="flex scroll-mt-28 flex-col gap-2.5">
      <h2 id="h-spec" className="h3">
        Thông số kỹ thuật
      </h2>
      {rows.length > 0 ? (
        <table className="w-full overflow-hidden rounded-ctl border border-line text-[13px]">
          <tbody>
            {rows.map(([key, value]) => (
              <tr key={key} className="odd:bg-page-staff even:bg-white">
                <th scope="row" className="w-[150px] px-3 py-2.25 text-left font-medium text-ink-2">
                  {key}
                </th>
                <td className="px-3 py-2.25">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="m-0 text-[13px] text-muted">Đang cập nhật thông số.</p>
      )}
      {description && <p className="m-0 text-ink-2">{description}</p>}
    </section>
  )
}

/** Khen chê theo khía cạnh + danh sách đánh giá lọc theo khía cạnh và cực (UC02, UC03). */
function AspectAndReviews({
  product,
  stats,
  statsError,
}: {
  product: ProductDetail
  stats: AspectStat[] | undefined
  statsError: unknown
}) {
  const [params, setParams] = useSearchParams()
  const aspectParam = params.get('aspect')
  const aspect: AspectCode | null = aspectParam && isAspectCode(aspectParam) ? aspectParam : null
  const polarityParam = params.get('polarity')
  const polarity = POLARITIES.find((p) => p === polarityParam) ?? null
  const paging = useListParams({ defaultSize: 10, preventScrollReset: true })
  const reviews = useProductReviews(product.id, {
    aspect: aspect ?? undefined,
    polarity: aspect ? (polarity ?? undefined) : undefined,
    page: paging.page,
    size: paging.size,
  })

  const setFilter = (next: { aspect?: AspectCode | null; polarity?: Polarity | null }) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        const a = next.aspect !== undefined ? next.aspect : aspect
        const pol = next.polarity !== undefined ? next.polarity : polarity
        if (a) p.set('aspect', a)
        else p.delete('aspect')
        if (a && pol) p.set('polarity', pol)
        else p.delete('polarity')
        p.delete('page')
        return p
      },
      { preventScrollReset: true },
    )

  const selectedStat = stats?.find((s) => s.aspect === aspect)
  const selName = aspect ? ASPECT_LABELS[aspect] : null
  const tabs: [Polarity | null, string, number | undefined][] = [
    [null, 'Tất cả', selectedStat?.n_total],
    ['positive', 'Khen', selectedStat?.n_pos],
    ['negative', 'Chê', selectedStat?.n_neg],
    ['neutral', 'Trung tính', selectedStat?.n_neu],
  ]

  return (
    <>
      <section
        id="khia-canh"
        aria-labelledby="h-aspect"
        className="blk flex scroll-mt-28 flex-col gap-3.5 p-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="h-aspect" className="h2">
              Khen chê theo từng khía cạnh
            </h2>
            <p className="mt-1 mb-0 text-[13px] text-muted">
              Bấm một khía cạnh để xem đúng các đánh giá tạo nên con số đó.
            </p>
          </div>
          <AspectLegend />
        </div>
        {statsError ? (
          <ErrorNote error={statsError} />
        ) : stats ? (
          <AspectBreakdown
            productId={product.id}
            stats={stats}
            selected={aspect}
            onSelect={(a) => setFilter({ aspect: a, polarity: null })}
            onShowReviews={(a, p) => {
              setFilter({ aspect: a, polarity: p })
              document.getElementById('danh-gia')?.scrollIntoView?.({ behavior: 'smooth' })
            }}
          />
        ) : (
          <div className="h-[620px] animate-pulse rounded-ctl bg-page" aria-busy="true" />
        )}
        <p className="m-0 text-xs text-muted">
          Tỉ lệ = số lượt khen ÷ tổng lượt nhắc khía cạnh. Nhãn có độ tin cậy thấp ghi “chưa chắc
          chắn” và không tính vào tỉ lệ. Số liệu cập nhật sau mỗi lượt phân tích được công bố.
        </p>
      </section>

      <section
        id="danh-gia"
        aria-labelledby="h-rv"
        className="blk grid scroll-mt-28 gap-7 p-5 md:grid-cols-[280px_minmax(0,1fr)]"
      >
        <div className="flex flex-col gap-3">
          <h2 id="h-rv" className="h2">
            Đánh giá {product.name}
          </h2>
          <div className="flex items-center gap-2.5">
            <span className="text-4xl leading-none font-bold">{formatStar(product.avg_star)}</span>
            <span>
              <Stars value={product.avg_star} className="text-lg" />
              <br />
              <span className="text-[13px] text-muted">{product.review_count} đánh giá</span>
            </span>
          </div>
          <p className="m-0 text-xs text-muted">
            Chỉ người đã mua và nhận hàng tại Aspectra mới viết được đánh giá, từ trang Đơn hàng của
            tôi.
          </p>
          <Link to="/account/orders" className="btn btn-out">
            Viết đánh giá
          </Link>
        </div>

        <div className="flex min-w-0 flex-col gap-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {aspect && selName ? (
              <>
                <span className="text-[13px]">
                  Đánh giá về <b>{selName}</b>:
                </span>
                {tabs.map(([key, label, count]) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={polarity === key}
                    className={`chip ${polarity === key ? 'on' : ''}`}
                    onClick={() => setFilter({ polarity: key })}
                  >
                    {label}
                    {count !== undefined && ` (${count})`}
                  </button>
                ))}
                <button
                  type="button"
                  className="link cursor-pointer border-0 bg-transparent text-[13px]"
                  onClick={() => setFilter({ aspect: null })}
                >
                  Bỏ lọc khía cạnh
                </button>
              </>
            ) : (
              <span className="text-[13px] text-muted">
                Tất cả đánh giá, mới nhất trước. Chọn một khía cạnh ở trên để lọc.
              </span>
            )}
          </div>

          {reviews.isError ? (
            <ErrorNote error={reviews.error} onRetry={() => void reviews.refetch()} />
          ) : !reviews.data ? (
            <div className="h-60 animate-pulse rounded-ctl bg-page" aria-busy="true" />
          ) : reviews.data.total === 0 ? (
            <div className="flex flex-col items-center gap-2 border-t border-line px-4 py-9 text-center">
              <SearchEmptyIcon size={40} className="text-disabled" />
              <b>
                Chưa có đánh giá {polarity ? `${POLARITY_META[polarity].verb} ` : ''}nào
                {selName ? ` về ${selName}` : ''}
              </b>
              {selName && (
                <>
                  <span className="text-[13px] text-muted">
                    Bạn có thể xem mọi đánh giá về {selName} hoặc chọn khía cạnh khác.
                  </span>
                  <button
                    type="button"
                    className="btn btn-out mt-1"
                    onClick={() => setFilter({ polarity: null })}
                  >
                    Xem tất cả đánh giá về {selName}
                  </button>
                </>
              )}
            </div>
          ) : (
            <div aria-busy={reviews.isPlaceholderData || undefined}>
              {reviews.data.items.map((r) => (
                <ReviewItem key={r.id} review={r} />
              ))}
              <div className="border-t border-line pt-3">
                <ListFooter
                  list={paging}
                  total={reviews.data.total}
                  noun="đánh giá"
                  label="Phân trang đánh giá"
                  stale={reviews.isPlaceholderData}
                />
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

/** Sản phẩm cùng tầm giá (±20%), không gồm chính sản phẩm đang xem. */
function SimilarProducts({ product }: { product: ProductDetail }) {
  const { data } = useProducts({
    price_min: Math.round(product.price * 0.8),
    price_max: Math.round(product.price * 1.2),
    size: 6,
  })
  const items = data?.items.filter((p) => p.id !== product.id).slice(0, 5) ?? []
  if (items.length === 0) return null
  return (
    <section
      id="tuong-tu"
      aria-labelledby="h-sim"
      className="blk flex scroll-mt-28 flex-col gap-3.5 p-5"
    >
      <h2 id="h-sim" className="h2">
        Sản phẩm cùng tầm giá
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}
