import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-18 · CSKH: tra cứu đánh giá — UC16.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-18'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Dùng chung cho CSKH (/cs/reviews) và quản lý ngành hàng (/category/reviews). Không hiện thông tin định danh người viết. Mở tóm tắt đơn (useReviewOrderSummary) chỉ khi has_order; không có thông tin nhận hàng.
 */
export default function ReviewSearchPage() {
  return <ScreenPlaceholder code="MH-18" />
}
