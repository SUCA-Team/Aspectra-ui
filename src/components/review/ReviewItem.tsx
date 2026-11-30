import type { Review, ReviewAspectLabel } from '@/api'
import { ASPECT_LABELS, POLARITY_META } from '@/constants/aspects'
import { formatDate } from '@/lib/format'
import { Stars } from '@/components/ui/Stars'

/**
 * Một đánh giá (MH-02, MH-18): số sao, nội dung, nhãn khía cạnh.
 * Không hiện tên hay thông tin định danh người viết (mục 4.1.4, Bảng 5.52). Đánh giá người mua
 * viết trên hệ thống có nhãn "Đã mua hàng"; đánh giá nạp từ UIT-ViSFD ghi là đánh giá lịch sử.
 */
export function ReviewItem({ review, tag }: { review: Review; tag?: string }) {
  return (
    <article className="flex flex-col gap-2 border-t border-line py-3.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <Stars value={review.star} />
        {review.source === 'user' ? (
          <span className="text-xs font-semibold whitespace-nowrap text-pos-fg">✓ Đã mua hàng</span>
        ) : (
          <span className="text-xs text-muted">Đánh giá lịch sử (dữ liệu nhập từ trước)</span>
        )}
        {review.created_at && (
          <span className="text-xs text-muted">· {formatDate(review.created_at)}</span>
        )}
        {tag && <span className="pill p-neu">{tag}</span>}
      </div>
      <p className="m-0">{review.content}</p>
      {review.aspects.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {review.aspects.map((t) => (
            <AspectPill key={t.aspect} label={t} />
          ))}
        </div>
      )}
    </article>
  )
}

/** Nhãn khía cạnh: "+ Pin: khen"; nhãn dưới ngưỡng τ ghi "chưa chắc chắn". */
export function AspectPill({ label }: { label: ReviewAspectLabel }) {
  const meta = POLARITY_META[label.polarity]
  return (
    <span className={`pill ${label.below_tau ? 'p-unc' : meta.pillClass}`}>
      {meta.symbol} {ASPECT_LABELS[label.aspect]}: {meta.verb}
      {label.below_tau && ' · chưa chắc chắn'}
    </span>
  )
}
