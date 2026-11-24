import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-17 · Ngành hàng: hồ sơ sản phẩm — UC15.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-17'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Dùng chung cho /category/products/new và /category/products/:productId/edit. Ngừng kinh doanh có bước xác nhận.
 */
export default function ProductEditorPage() {
  return <ScreenPlaceholder code="MH-17" />
}
