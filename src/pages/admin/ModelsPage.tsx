import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-22 · Hệ thống: mô hình phân tích — UC20.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-22'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Đánh dấu chỉ số ngoài ngưỡng: độ trễ vượt NF-03, tỉ lệ nhãn dưới ngưỡng ngoài 10–20%. C lấy từ aspect_priors; tiến độ dữ liệu = corrected_labels / label_target (400). Khôi phục chỉ với phiên bản ngừng dùng.
 */
export default function ModelsPage() {
  return <ScreenPlaceholder code="MH-22" />
}
