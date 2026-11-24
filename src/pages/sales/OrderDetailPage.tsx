import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-13 · Bán hàng: chi tiết đơn — UC28.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-13'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Chỉ hiện bước tiếp theo hợp lệ (STAFF_NEXT_STATUS). 409 INVALID_TRANSITION khi đơn vừa được người khác cập nhật → tải lại đơn. Đơn cần hoàn tiền: nút Đánh dấu đã hoàn tiền kèm ghi chú (useMarkRefunded, luồng 3b).
 */
export default function OrderDetailPage() {
  return <ScreenPlaceholder code="MH-13" />
}
