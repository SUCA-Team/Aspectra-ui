import { Link } from 'react-router'
import type { ProductSummary } from '@/api'
import { ASPECT_LABELS } from '@/constants/aspects'
import { formatPercent, formatStar, formatVnd } from '@/lib/format'
import { AddToCartButton } from './AddToCartButton'
import { PhoneArt } from './PhoneArt'

/** Từ tỉ lệ này trở lên mới nêu "Hay bị chê" trên thẻ. */
const COMPLAINT_MIN = 0.4

/**
 * Thẻ sản phẩm (MH-01, MH-02; Bảng 5.52): ảnh, tên, giá, số sao, số đánh giá, nút thêm vào giỏ.
 * Nhãn góc là khía cạnh được khen nhất kèm số lượt nhắc (con số luôn đi kèm cỡ mẫu, mục 5.3.8);
 * "Mới về" khi chưa có khía cạnh nào đủ 8 lượt nhắc (is_new), "Tạm hết hàng" khi tồn kho bằng 0.
 * Cả thẻ bấm được nhờ liên kết phủ kín; nút thêm vào giỏ nằm trên lớp đó.
 */
export function ProductCard({ product }: { product: ProductSummary }) {
  const { top_praise: praise, top_complaint: complaint } = product
  return (
    <article className="card pt-9">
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
      <AddToCartButton product={product} className="relative z-1 mt-auto w-full" />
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
