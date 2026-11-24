import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-05 · Đăng ký, đăng nhập — UC07, UC08.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-05'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Sai email hoặc mật khẩu: một thông báo chung (UC08 luồng 5a). Đăng nhập xong chuyển tới ROLE_HOME theo vai trò, hoặc ?next=.
 */
export default function AuthPage() {
  return <ScreenPlaceholder code="MH-05" />
}
