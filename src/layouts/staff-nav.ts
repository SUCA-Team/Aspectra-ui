import type { BackendFeature } from '@/config/backend'
import type { PHASE2 } from '@/config/features'
import type { StaffAreaId } from '@/constants/roles'

export interface StaffNavItem {
  label: string
  to: string
  /** Mục thuộc Giai đoạn 2 chỉ hiện trên menu khi cờ tương ứng bật (route vẫn tồn tại). */
  feature?: keyof typeof PHASE2
  /** Phần backend cần có; nối backend thật mà chưa có thì mục ẩn khỏi menu (src/config/backend.ts). */
  needs?: BackendFeature
  /** Số mục đang chờ xử lý hiện cạnh tên (mục 5.3.8). Xem useNavBadge trong StaffLayout. */
  badge?: 'pending_orders' | 'pending_comments'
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
    items: [
      { label: 'Đơn hàng', to: '/sales/orders', badge: 'pending_orders', needs: 'salesOrders' },
    ],
  },
  category: {
    id: 'category',
    navLabel: 'Quản lý ngành hàng',
    headerTitle: 'Ngành hàng điện thoại',
    items: [
      { label: 'Tổng quan phản hồi', to: '/category/overview', needs: 'dashboard' },
      { label: 'Sản phẩm và tồn kho', to: '/category/products', needs: 'productAdmin' },
      { label: 'Tra cứu đánh giá', to: '/category/reviews', needs: 'reviewSearch' },
    ],
  },
  cs: {
    id: 'cs',
    navLabel: 'Chăm sóc khách hàng',
    headerTitle: 'Chăm sóc khách hàng',
    items: [
      { label: 'Tra cứu đánh giá', to: '/cs/reviews', needs: 'reviewSearch' },
      {
        label: 'Hàng đợi sàng lọc',
        to: '/cs/moderation',
        feature: 'moderation',
        needs: 'moderation',
        badge: 'pending_comments',
      },
      { label: 'Yêu cầu hỗ trợ', to: '/cs/tickets', feature: 'support' },
    ],
  },
  admin: {
    id: 'admin',
    navLabel: 'Quản trị hệ thống',
    headerTitle: 'Quản trị hệ thống',
    items: [
      { label: 'Tài khoản và phân quyền', to: '/admin/accounts' },
      { label: 'Mô hình phân tích', to: '/admin/models', needs: 'models' },
      { label: 'Phân tích lại và phê duyệt', to: '/admin/runs' },
    ],
  },
}
