import { ScreenPlaceholder } from '@/components/ScreenPlaceholder'

/**
 * MH-21 · Hệ thống: tài khoản và phân quyền — UC19.
 * Thành phần, trạng thái và endpoint: xem SCREENS['MH-21'] trong src/app/screens.ts (Bảng 5.52).
 *
 * Lưu ý nghiệp vụ: Ẩn thao tác khóa / đổi vai trò trên tài khoản của chính mình (422 SELF_CHANGE). Khóa tài khoản có bước xác nhận. Tạo nhân viên với mật khẩu ban đầu ≥ 8 ký tự; nhật ký từ useAuditLogs.
 */
export default function AccountsPage() {
  return <ScreenPlaceholder code="MH-21" />
}
