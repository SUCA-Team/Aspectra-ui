/**
 * Vai trò người dùng — khớp kiểu liệt kê `user_role` (báo cáo Bảng 5.44).
 * Năm vai trò có tài khoản (Bảng 4.4, 5.19). Quyền vào từng khu lấy từ ma trận RACI
 * (Bảng 5.18) và sitemap sáu khu (mục 5.3.2, Hình 5.9).
 */
export const USER_ROLES = ['buyer', 'sales_staff', 'category_manager', 'cs_agent', 'admin'] as const
export type UserRole = (typeof USER_ROLES)[number]

export const ROLE_LABELS: Record<UserRole, string> = {
  buyer: 'Người mua',
  sales_staff: 'Nhân viên bán hàng',
  category_manager: 'Quản lý ngành hàng',
  cs_agent: 'Chăm sóc khách hàng',
  admin: 'Quản trị hệ thống',
}

/** Các vai trò nhân viên — tài khoản do quản trị hệ thống tạo (UC19), không tự đăng ký. */
export const STAFF_ROLES = ['sales_staff', 'category_manager', 'cs_agent', 'admin'] as const
export type StaffRole = (typeof STAFF_ROLES)[number]

export function isStaffRole(role: UserRole | null | undefined): role is StaffRole {
  return role !== null && role !== undefined && role !== 'buyer'
}

/**
 * Sáu khu giao diện (mục 5.3.2):
 * - shop: khu mua sắm, công khai
 * - account: khu tài khoản người mua (giỏ hàng, đặt hàng, đơn hàng, viết đánh giá)
 * - sales, category, cs, admin: bốn khu nhân viên, dùng chung khung quản trị
 */
export type AreaId = 'shop' | 'account' | 'sales' | 'category' | 'cs' | 'admin'
export type StaffAreaId = Exclude<AreaId, 'shop' | 'account'>

export const AREA_ACCESS: Record<Exclude<AreaId, 'shop'>, readonly UserRole[]> = {
  // UC24–UC27, UC10: tác nhân là Người mua; API trả 403 với vai trò khác.
  account: ['buyer'],
  // QT-06: nhân viên bán hàng giữ A, R (UC28).
  sales: ['sales_staff'],
  // QT-03: quản lý ngành hàng giữ A, R (UC12, UC15). Tra cứu đánh giá (UC16) vào qua /category/reviews.
  category: ['category_manager'],
  // QT-02, QT-05: CSKH giữ A, R (UC16; UC17, UC18 ở Giai đoạn 2).
  cs: ['cs_agent'],
  // QT-04: quản trị hệ thống giữ A, R (UC19–UC23).
  admin: ['admin'],
}

export function canAccessArea(role: UserRole | null, area: AreaId): boolean {
  if (area === 'shop') return true
  return role !== null && AREA_ACCESS[area].includes(role)
}

/** Trang đích sau khi đăng nhập theo vai trò (UC08 bước 6). */
export const ROLE_HOME: Record<UserRole, string> = {
  buyer: '/',
  sales_staff: '/sales/orders',
  category_manager: '/category/overview',
  cs_agent: '/cs/reviews',
  admin: '/admin/accounts',
}
