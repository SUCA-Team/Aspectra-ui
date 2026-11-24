/**
 * Vai trò người dùng — khớp kiểu liệt kê `user_role` (báo cáo Bảng 5.37).
 * Quyền vào từng khu lấy từ ma trận RACI (Bảng 5.17) và sitemap (Hình 5.14).
 */
export const USER_ROLES = ['buyer', 'category_manager', 'cs_agent', 'admin'] as const
export type UserRole = (typeof USER_ROLES)[number]

export const ROLE_LABELS: Record<UserRole, string> = {
  buyer: 'Người mua',
  category_manager: 'Quản lý ngành hàng',
  cs_agent: 'Chăm sóc khách hàng',
  admin: 'Quản trị hệ thống',
}

/** Khu giao diện. "shop" là khu mua sắm công khai; các khu còn lại dùng layout quản trị. */
export type AreaId = 'shop' | 'sales' | 'category' | 'cs' | 'admin'

/**
 * Vai trò nào được vào khu nào.
 *
 * ⚠️ CẦN CHỐT VỚI NHÓM: thiết kế MH-12, MH-13 có khu "Bán hàng" với vai trò
 * "Nhân viên bán hàng", nhưng báo cáo chỉ có 4 vai trò và giao xử lý đơn (B7, UC27)
 * cho chuyên viên CSKH. Tạm thời cho cs_agent vào khu "sales". Nếu nhóm thêm vai trò mới
 * (ví dụ `sales_agent`), chỉ cần sửa USER_ROLES và bảng này.
 */
export const AREA_ACCESS: Record<Exclude<AreaId, 'shop'>, readonly UserRole[]> = {
  sales: ['cs_agent'],
  category: ['category_manager'],
  // Tra cứu đánh giá (UC16) dùng chung cho cả quản lý ngành hàng, nhưng họ vào qua
  // /category/reviews; hàng đợi sàng lọc và yêu cầu hỗ trợ chỉ CSKH được vào (RACI QT-02, QT-05).
  cs: ['cs_agent'],
  admin: ['admin'],
}

export function canAccessArea(role: UserRole | null, area: AreaId): boolean {
  if (area === 'shop') return true
  return role !== null && AREA_ACCESS[area].includes(role)
}

/** Trang đích sau khi đăng nhập theo vai trò (UC08 bước 6). */
export const ROLE_HOME: Record<UserRole, string> = {
  buyer: '/',
  category_manager: '/category/overview',
  cs_agent: '/cs/reviews',
  admin: '/admin/accounts',
}
