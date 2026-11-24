import type { AreaId } from '@/constants/roles'

export interface StaffNavItem {
  label: string
  to: string
}

export interface StaffArea {
  id: Exclude<AreaId, 'shop'>
  /** Nhãn của nav (aria-label) và tiêu đề trên header theo thiết kế. */
  navLabel: string
  headerTitle: string
  items: StaffNavItem[]
}

/** Menu sidebar theo từng khu — lấy đúng thứ tự và tên trong thiết kế MH-12 → MH-23. */
export const STAFF_AREAS: Record<StaffArea['id'], StaffArea> = {
  sales: {
    id: 'sales',
    navLabel: 'Khu bán hàng',
    headerTitle: 'Bán hàng',
    items: [{ label: 'Đơn hàng', to: '/sales/orders' }],
  },
  category: {
    id: 'category',
    navLabel: 'Quản lý ngành hàng',
    headerTitle: 'Ngành hàng điện thoại',
    items: [
      { label: 'Tổng quan phản hồi', to: '/category/overview' },
      { label: 'Sản phẩm và tồn kho', to: '/category/products' },
      { label: 'Tra cứu đánh giá', to: '/category/reviews' },
    ],
  },
  cs: {
    id: 'cs',
    navLabel: 'Chăm sóc khách hàng',
    headerTitle: 'Chăm sóc khách hàng',
    items: [
      { label: 'Tra cứu đánh giá', to: '/cs/reviews' },
      { label: 'Hàng đợi sàng lọc', to: '/cs/moderation' },
      { label: 'Yêu cầu hỗ trợ', to: '/cs/tickets' },
    ],
  },
  admin: {
    id: 'admin',
    navLabel: 'Quản trị hệ thống',
    headerTitle: 'Quản trị hệ thống',
    items: [
      { label: 'Tài khoản và phân quyền', to: '/admin/accounts' },
      { label: 'Mô hình phân tích', to: '/admin/models' },
      { label: 'Phân tích lại và phê duyệt', to: '/admin/runs' },
    ],
  },
}
