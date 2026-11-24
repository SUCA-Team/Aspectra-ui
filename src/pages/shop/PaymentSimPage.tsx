import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-08 · Thanh toán trực tuyến — UC26.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-08'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Trang quét mã thông thường nhưng mang nhãn môi trường giả lập, mã QR minh họa (mục 5.3.8). Hai nút: Thanh toán thành công (success=true), Thanh toán thất bại (false). 409 PAYMENT_ALREADY_PROCESSED → sang MH-09 theo order_id.
 */
export default function PaymentSimPage() {
  return <ScreenPlaceholder code="MH-08" />
}
