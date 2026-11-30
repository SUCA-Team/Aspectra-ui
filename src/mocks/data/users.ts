/**
 * Tài khoản mẫu cho mock — đăng nhập ở /login khi chạy `npm run dev` với VITE_ENABLE_MOCKS=true.
 * Một tài khoản cho mỗi vai trò (năm vai trò, Bảng 4.4) và thêm một người mua thứ hai để thử
 * các test case cần hai người (TC-33, TC-40), một CSKH thứ hai để thử hai người cùng hàng đợi (UC17
 * luồng 3a). Tên nhân viên lấy theo thiết kế.
 * Mật khẩu chung: matkhau123
 */
import type { AdminUser } from '@/api/types'

export const MOCK_PASSWORD = 'matkhau123'

export type MockUser = AdminUser & { password: string }

export const SEED_USERS: MockUser[] = [
  { id: 1, email: 'buyer@aspectra.test', full_name: 'Nguyễn Văn Minh', role: 'buyer' },
  { id: 2, email: 'quanly@aspectra.test', full_name: 'Đỗ Minh Quân', role: 'category_manager' },
  { id: 3, email: 'cskh@aspectra.test', full_name: 'Phạm Thu Trang', role: 'cs_agent' },
  { id: 4, email: 'admin@aspectra.test', full_name: 'Lê Hoàng Nam', role: 'admin' },
  { id: 5, email: 'banhang@aspectra.test', full_name: 'Trần Thị Lan', role: 'sales_staff' },
  { id: 6, email: 'buyer2@aspectra.test', full_name: 'Lê Thu Hà', role: 'buyer' },
  { id: 7, email: 'cskh2@aspectra.test', full_name: 'Võ Quốc An', role: 'cs_agent' },
].map((u) => ({
  ...u,
  role: u.role as AdminUser['role'],
  is_locked: false,
  last_login_at: null,
  password: MOCK_PASSWORD,
}))
