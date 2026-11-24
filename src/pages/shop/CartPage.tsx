import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-06 · Giỏ hàng — UC24.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-06'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Dòng available = false (hết hàng / ngừng bán) được đánh dấu, không tính tạm tính và khóa nút Đặt hàng (luồng 5a).
 */
export default function CartPage() {
  return <ScreenPlaceholder code="MH-06" />
}
