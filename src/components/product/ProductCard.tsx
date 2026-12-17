import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import type { ProductSummary } from '@/api'
import { ASPECT_LABELS } from '@/constants/aspects'
import { formatPercent, formatStar, formatVnd } from '@/lib/format'
import { useHoverIntent } from '@/lib/use-hover-intent'
import { ChevronDownIcon } from '@/components/icons'
import { AddToCartButton } from './AddToCartButton'
import { AspectPeek } from './AspectPeek'
import { CompareButton } from './CompareButton'
import { PhoneArt } from './PhoneArt'
import { SaveButton } from './SaveButton'

/** Từ tỉ lệ này trở lên mới nêu "Hay bị chê" trên thẻ. */
const COMPLAINT_MIN = 0.4
/** Ngăn kéo khía cạnh: chiều cao gần đúng, khe hở khi kéo lên và thanh đầu trang, px. */
const PEEK = { height: 320, gap: 6, header: 64 }

/**
 * Thẻ sản phẩm (MH-01, MH-02; Bảng 5.52): ảnh, tên, giá, số sao, số đánh giá, nút thêm vào giỏ.
 * Nhãn góc là khía cạnh được khen nhất kèm số lượt nhắc (con số luôn đi kèm cỡ mẫu, mục 5.3.8);
 * "Mới về" khi chưa có khía cạnh nào đủ 8 lượt nhắc (is_new), "Tạm hết hàng" khi tồn kho bằng 0.
 * Cả thẻ bấm được nhờ liên kết phủ kín; nút thêm vào giỏ nằm trên lớp đó.
 * Dừng chuột (hoặc tiêu điểm bàn phím) khoảng 1 giây thì kéo ra ngăn tỉ lệ khen từng khía cạnh, rộng
 * bằng thẻ; màn hình cảm ứng không rê được nên có nút mở.
 */
export function ProductCard({ product }: { product: ProductSummary }) {
  const { top_praise: praise, top_complaint: complaint } = product
  const hasReviews = product.review_count > 0
  const card = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const peek = useHoverIntent(card, panel)
  const tapped = useRef(false)
  const [place, setPlace] = useState({ up: false, top: 0, left: 0, width: 0 })
  const id = useId()

  // Đặt ngăn kéo khít bề rộng thẻ. Sát đáy màn hình thì kéo lên trên; mở bằng cách chạm thì luôn kéo
  // xuống và cuộn vừa đủ để thấy trọn.
  useLayoutEffect(() => {
    const box = card.current?.getBoundingClientRect()
    if (!peek.open || !box) return
    const below = window.innerHeight - box.bottom
    const up = !tapped.current && below < PEEK.height && box.top - PEEK.header > below
    setPlace({
      up,
      top: window.scrollY + (up ? box.top - PEEK.gap : box.bottom - 1),
      left: window.scrollX + box.left,
      width: box.width,
    })
  }, [peek.open])
  useEffect(() => {
    if (peek.open && tapped.current) panel.current?.scrollIntoView?.({ block: 'nearest' })
  }, [peek.open])

  const enter = () => {
    if (window.matchMedia?.('(hover: none)')?.matches) return
    tapped.current = false
    peek.enter()
  }
  // Mất tiêu điểm nhưng chuột còn trên thẻ hoặc ngăn kéo thì chưa đóng.
  const blur = () => {
    if (!card.current?.matches(':hover') && !panel.current?.matches(':hover')) peek.leave()
  }

  return (
    <article
      ref={card}
      onMouseEnter={enter}
      onMouseLeave={peek.leave}
      onFocus={enter}
      onBlur={blur}
      className={`card pt-9 ${peek.open ? `border-primary ${place.up ? '' : 'rounded-b-none'}` : ''}`}
    >
      {product.stock === 0 ? (
        <span className="corner out">Tạm hết hàng</span>
      ) : product.is_new ? (
        <span className="corner new">Mới về</span>
      ) : (
        praise && (
          <span className="corner">
            <b>{formatPercent(praise.ratio)}</b> khen {ASPECT_LABELS[praise.aspect].toLowerCase()}{' '}
            <small>{praise.n_total} lượt</small>
          </span>
        )
      )}
      <span className="mb-1 flex h-[126px] items-center justify-center md:h-[148px]">
        <PhoneArt
          productId={product.id}
          name={product.name}
          imageUrl={product.image_url}
          className="h-full w-auto"
        />
      </span>
      <Link
        to={`/products/${product.id}`}
        aria-describedby={peek.open ? `${id}-peek` : undefined}
        className="line-clamp-2 min-h-[38px] leading-[1.35] font-semibold after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary"
      >
        {product.name}
      </Link>
      <span className="price text-[17px]">{formatVnd(product.price)}</span>
      {product.review_count > 0 ? (
        <span className="text-[13px] whitespace-nowrap">
          <span className="stars" aria-hidden="true">
            ★
          </span>{' '}
          <b aria-label={`${formatStar(product.avg_star)} sao`}>{formatStar(product.avg_star)}</b>{' '}
          <span className="text-muted">({product.review_count} đánh giá)</span>
        </span>
      ) : (
        <span className="text-[13px] text-muted">Chưa có đánh giá</span>
      )}
      {complaint !== undefined && (
        <span className="mb-1 flex min-h-[46px] items-center rounded-md bg-page px-2 py-1 text-xs leading-[1.4] text-ink-2">
          {complaint && complaint.ratio >= COMPLAINT_MIN
            ? `Hay bị chê: ${ASPECT_LABELS[complaint.aspect].toLowerCase()} ${formatPercent(complaint.ratio)}, ${complaint.n_total} lượt`
            : product.is_new
              ? 'Chưa đủ dữ liệu khen chê'
              : 'Không khía cạnh nào bị chê nhiều'}
        </span>
      )}
      {hasReviews && (
        <button
          type="button"
          aria-expanded={peek.open}
          aria-controls={peek.open ? `${id}-peek` : undefined}
          aria-label={`Điểm khía cạnh: ${product.name}`}
          onClick={() => {
            tapped.current = true
            peek.toggle()
          }}
          className="relative z-1 hidden min-h-touch w-full cursor-pointer items-center justify-between border-0 bg-transparent p-0 text-[13px] font-semibold text-primary [@media(hover:none)]:flex"
        >
          Điểm khía cạnh
          <ChevronDownIcon className={peek.open ? 'rotate-180' : ''} />
        </button>
      )}
      <div className="absolute top-8 right-1.5 z-1 flex flex-col gap-1.5 max-md:gap-2 max-sm:top-12">
        <SaveButton product={product} variant="icon" />
        <CompareButton product={product} variant="icon" />
      </div>
      <AddToCartButton product={product} className="relative z-1 mt-auto w-full" />
      {/* Đưa ra body để kệ lướt ngang không cắt mất; vẫn là con của thẻ trong cây React nên rê chuột
          từ thẻ sang không bị tính là rời thẻ. */}
      {peek.open &&
        createPortal(
          <div
            ref={panel}
            id={`${id}-peek`}
            role="tooltip"
            style={{ top: place.top, left: place.left, width: place.width }}
            className={`peek absolute z-40 overflow-hidden border border-primary bg-white shadow-[0_22px_40px_-12px_rgb(27_53_101/0.34)] ${
              place.up ? 'up -translate-y-full rounded-card' : 'rounded-b-card border-t-0'
            }`}
          >
            <AspectPeek productId={product.id} hasReviews={hasReviews} />
          </div>,
          document.body,
        )}
    </article>
  )
}

/** Khung chờ cùng kích thước thẻ sản phẩm. */
export function ProductCardSkeleton() {
  return (
    <div className="card animate-pulse pt-9" aria-hidden="true">
      <span className="mb-1 h-[126px] rounded-ctl bg-page md:h-[148px]" />
      <span className="h-4 w-4/5 rounded bg-page" />
      <span className="h-4 w-3/5 rounded bg-page" />
      <span className="h-4 w-2/5 rounded bg-page" />
      <span className="h-[46px] rounded-md bg-page" />
      <span className="h-ctl rounded-ctl bg-page" />
    </div>
  )
}
