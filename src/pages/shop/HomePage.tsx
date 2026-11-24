import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-01 · Trang chủ và danh mục — UC01.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-01'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Bộ lọc (q, brand_id, price_min, price_max, sort, page) giữ trên URL để chia sẻ / quay lại được (Bảng 5.33).
 */
export default function HomePage() {
  return <ScreenPlaceholder code="MH-01" />
}
