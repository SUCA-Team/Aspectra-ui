import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-07 · Đặt hàng — UC25.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-07'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Tạo Idempotency-Key một lần khi vào trang (createIdempotencyKey) và giữ nguyên khi bấm lại. 409 OUT_OF_STOCK → về giỏ, đánh dấu dòng thiếu hàng (luồng 3b).
 */
export default function CheckoutPage() {
  return <ScreenPlaceholder code="MH-07" />
}
