import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-13 · Bán hàng: chi tiết đơn — UC27.
 * Thiết kế: xem SCREENS['MH-13'].designFile trong src/app/screens.ts.
 *
 * Lưu ý nghiệp vụ: Mọi đổi trạng thái đi qua OrderStateMachine ở backend; xử lý xung đột khi đơn vừa được người khác cập nhật.
 */
export default function OrderDetailPage() {
  return <ScreenPlaceholder code="MH-13" />
}
