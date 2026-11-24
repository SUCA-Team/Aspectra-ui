import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-15 · Ngành hàng: tổng quan phản hồi — UC12 (UC13, UC14 ở Giai đoạn 2).
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-15'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Thẻ chỉ số từ `summary`; chi tiết ô gồm n_pos / n_neg / n_neu và trung vị điểm chê của khía cạnh (`aspect_medians`). Bấm một ô dẫn tới các đánh giá liên quan (UC16). Cảnh báo, hàng rào IQR và kết xuất ẩn sau PHASE2.dashboardAlerts.
 */
export default function FeedbackOverviewPage() {
  return <ScreenPlaceholder code="MH-15" />
}
