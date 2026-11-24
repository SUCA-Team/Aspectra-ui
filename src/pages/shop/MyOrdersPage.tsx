import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-10 · Đơn hàng của tôi — UC27.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-10'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Nút Hủy chỉ hiện khi đơn chờ thanh toán hoặc chờ xác nhận (BUYER_CANCELLABLE), có bước xác nhận và bắt buộc lý do.
 */
export default function MyOrdersPage() {
  return <ScreenPlaceholder code="MH-10" />
}
