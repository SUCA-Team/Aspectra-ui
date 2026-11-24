import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-12 · Bán hàng: danh sách đơn — UC28.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-12'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Đơn chờ thanh toán không có trong danh sách. sort = waiting_longest (mặc định) | newest; thẻ đếm lấy từ `counts`; nhãn cần hoàn tiền theo cờ `refund_pending`.
 */
export default function OrdersPage() {
  return <ScreenPlaceholder code="MH-12" />
}
