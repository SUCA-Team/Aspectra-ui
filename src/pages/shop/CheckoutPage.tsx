import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-07 · Đặt hàng — UC25.
 * Thiết kế: xem SCREENS['MH-07'].designFile trong src/app/screens.ts.
 *
 * Lưu ý nghiệp vụ: Gửi kèm Idempotency-Key để bấm "Đặt hàng" hai lần vẫn chỉ tạo một đơn (mục 5.3.3).
 */
export default function CheckoutPage() {
  return <ScreenPlaceholder code="MH-07" />
}
