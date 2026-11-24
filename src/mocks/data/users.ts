/**
 * Tài khoản mẫu cho mock — đăng nhập ở /login khi chạy `npm run dev` với VITE_ENABLE_MOCKS=true.
 * Tên nhân viên lấy theo thiết kế. Mật khẩu chung: matkhau123
 */
import type { CurrentUser } from '@/api/types'

export const MOCK_PASSWORD = 'matkhau123'

export const MOCK_USERS: (CurrentUser & { password: string })[] = [
  {
    id: 1,
    email: 'buyer@aspectra.test',
    full_name: 'Nguyễn Văn Minh',
    role: 'buyer',
    password: MOCK_PASSWORD,
  },
  {
    id: 2,
    email: 'quanly@aspectra.test',
    full_name: 'Đỗ Minh Quân',
    role: 'category_manager',
    password: MOCK_PASSWORD,
  },
  {
    id: 3,
    email: 'cskh@aspectra.test',
    full_name: 'Phạm Thu Trang',
    role: 'cs_agent',
    password: MOCK_PASSWORD,
  },
  {
    id: 4,
    email: 'admin@aspectra.test',
    full_name: 'Lê Hoàng Nam',
    role: 'admin',
    password: MOCK_PASSWORD,
  },
]
