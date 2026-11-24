import { Link } from 'react-router'
import type { ProductSummary } from '@/api'
import { formatStar, formatVnd } from '@/lib/format'
import { PhoneArt } from './PhoneArt'

/**
 * Thẻ sản phẩm (MH-01, Bảng 5.52): ảnh, tên, giá, số sao, số đánh giá. Nhãn "Mới về" khi sản phẩm
 * chưa có khía cạnh nào đủ 8 lượt nhắc (is_new), "Tạm hết hàng" khi tồn kho bằng 0.
 */
export function ProductCard({ product }: { product: ProductSummary }) {
  const outOfStock = product.stock === 0
  return (
    <Link
      to={`/products/${product.id}`}
      className="card transition-shadow hover:shadow-[0_6px_20px_rgb(11_42_111/0.10)]"
    >
      {outOfStock ? (
        <span className="tag out absolute top-2.5 left-2.5">Tạm hết hàng</span>
      ) : (
        product.is_new && <span className="tag new absolute top-2.5 left-2.5">Mới về</span>
      )}
      <span className="mb-1 flex h-[130px] items-center justify-center md:h-[170px]">
        <PhoneArt
          productId={product.id}
          name={product.name}
          imageUrl={product.image_url}
          className="h-full w-auto"
        />
      </span>
      <span className="line-clamp-2 min-h-[38px] leading-[1.35] font-semibold">{product.name}</span>
      <span className="price text-base">{formatVnd(product.price)}</span>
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
    </Link>
  )
}

/** Khung chờ cùng kích thước thẻ sản phẩm. */
export function ProductCardSkeleton() {
  return (
    <div className="card animate-pulse" aria-hidden="true">
      <span className="mb-1 h-[130px] rounded-ctl bg-page md:h-[170px]" />
      <span className="h-4 w-4/5 rounded bg-page" />
      <span className="h-4 w-3/5 rounded bg-page" />
      <span className="h-4 w-2/5 rounded bg-page" />
    </div>
  )
}
