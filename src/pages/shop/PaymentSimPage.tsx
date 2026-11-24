import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-08 · Thanh toán trực tuyến — UC26.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-08'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Trình bày như trang quét mã thông thường, không ghi chú "giả lập" (mục 5.3.8). Hai nút: Xác nhận đã thanh toán (success=true), Hủy giao dịch (false).
 */
export default function PaymentSimPage() {
  return <ScreenPlaceholder code="MH-08" />
}
