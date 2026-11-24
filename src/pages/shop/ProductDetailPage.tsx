import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-02 · Chi tiết sản phẩm — UC02, UC03, UC24.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-02'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Khía cạnh enough_data = false dùng kiểu .insufficient kèm số lượt nhắc, không hiện tỉ lệ. Thêm vào giỏ khi chưa đăng nhập → /login rồi quay lại (UC24 luồng 1a).
 */
export default function ProductDetailPage() {
  return <ScreenPlaceholder code="MH-02" />
}
