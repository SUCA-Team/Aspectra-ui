import type { StaffAreaId } from '@/constants/roles'

export interface StaffNavItem {
  label: string
  to: string
  /** Mục thuộc Giai đoạn 2 không hiện trên menu cho tới khi hiện thực (route vẫn tồn tại). */
  phase: 1 | 2
  /** Số mục đang chờ xử lý hiện cạnh tên (mục 5.3.8). Xem useNavBadge trong StaffLayout. */
  badge?: 'pending_orders'
}

export interface StaffArea {
  id: StaffAreaId
  /** Nhãn của nav (aria-label) và tiêu đề trên header theo thiết kế. */
  navLabel: string
  headerTitle: string
  items: StaffNavItem[]
}

/**
 * Menu sidebar theo từng khu — tên và thứ tự theo thiết kế MH-12 → MH-23 và Bảng 5.52.
 * Mỗi vai trò chỉ thấy khu của mình (mục 5.3.2: "thanh điều hướng chỉ hiện các trang của vai trò
 * đang đăng nhập").
 */
export const STAFF_AREAS: Record<StaffAreaId, StaffArea> = {
  sales: {
    id: 'sales',
    navLabel: 'Khu bán hàng',
    headerTitle: 'Bán hàng',
    items: [{ label: 'Đơn hàng', to: '/sales/orders', phase: 1, badge: 'pending_orders' }],
  },
  category: {
    id: 'category',
    navLabel: 'Quản lý ngành hàng',
    headerTitle: 'Ngành hàng điện thoại',
    items: [
      { label: 'Tổng quan phản hồi', to: '/category/overview', phase: 1 },
      { label: 'Sản phẩm và tồn kho', to: '/category/products', phase: 1 },
      { label: 'Tra cứu đánh giá', to: '/category/reviews', phase: 1 },
    ],
  },
  cs: {
    id: 'cs',
    navLabel: 'Chăm sóc khách hàng',
    headerTitle: 'Chăm sóc khách hàng',
    items: [
      { label: 'Tra cứu đánh giá', to: '/cs/reviews', phase: 1 },
      { label: 'Hàng đợi sàng lọc', to: '/cs/moderation', phase: 2 },
      { label: 'Yêu cầu hỗ trợ', to: '/cs/tickets', phase: 2 },
    ],
  },
  admin: {
    id: 'admin',
    navLabel: 'Quản trị hệ thống',
    headerTitle: 'Quản trị hệ thống',
    items: [
      { label: 'Tài khoản và phân quyền', to: '/admin/accounts', phase: 1 },
      { label: 'Mô hình phân tích', to: '/admin/models', phase: 1 },
      { label: 'Phân tích lại và phê duyệt', to: '/admin/runs', phase: 1 },
    ],
  },
}
