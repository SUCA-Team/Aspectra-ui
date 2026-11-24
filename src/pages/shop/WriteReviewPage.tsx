import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-11 · Viết đánh giá — UC10.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-11'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Sau khi gửi hiện khía cạnh mô hình nhận ra; Xác nhận gửi PUT aspect-feedback một lần, Bỏ qua giữ nhãn mô hình. Không làm đổi số liệu công khai ngay.
 */
export default function WriteReviewPage() {
  return <ScreenPlaceholder code="MH-11" />
}
