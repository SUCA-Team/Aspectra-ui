/**
 * Danh mục màn hình theo board thiết kế (docs/design/aspectra-ui-board.html).
 *
 * Mỗi mục nối: mã màn hình (MH) ↔ đường dẫn ↔ use case / yêu cầu trong báo cáo ↔ endpoint ↔
 * các trạng thái màn hình mà thiết kế đã vẽ. Dùng cho trang placeholder và docs/SCREENS.md.
 * Khi hiện thực xong một màn, cập nhật `status`.
 */
import type { AreaId } from '@/constants/roles'

export type ScreenCode =
  | 'MH-01'
  | 'MH-02'
  | 'MH-03'
  | 'MH-04'
  | 'MH-05'
  | 'MH-06'
  | 'MH-07'
  | 'MH-08'
  | 'MH-09'
  | 'MH-10'
  | 'MH-11'
  | 'MH-12'
  | 'MH-13'
  | 'MH-14'
  | 'MH-15'
  | 'MH-16'
  | 'MH-17'
  | 'MH-18'
  | 'MH-19'
  | 'MH-20'
  | 'MH-21'
  | 'MH-22'
  | 'MH-23'

export interface ScreenMeta {
  code: ScreenCode
  title: string
  path: string
  area: AreaId
  /** Giai đoạn hiện thực (báo cáo Bảng 4.6, 5.19). */
  phase: 1 | 2
  useCases: string[]
  requirements: string[]
  /** Endpoint theo báo cáo Bảng 5.42. GĐ2 chờ Phụ lục C. */
  endpoints: string[]
  /** Trạng thái màn hình mà thiết kế đã vẽ — mỗi trạng thái cần được hiện thực. */
  designStates: string[]
  /** Tên file trong docs/design/screens/ sau khi chạy `npm run design:extract`. */
  designFile: string
  status: 'todo' | 'in-progress' | 'done'
}

export const SCREENS: Record<ScreenCode, ScreenMeta> = {
  'MH-01': {
    code: 'MH-01',
    title: 'Trang chủ và danh mục',
    path: '/',
    area: 'shop',
    phase: 1,
    useCases: ['UC01'],
    requirements: ['C1'],
    endpoints: ['GET /products', 'GET /brands'],
    designStates: ['Có kết quả', 'Không có kết quả'],
    designFile: 'MH-01-trang-chu-va-danh-muc.html',
    status: 'todo',
  },
  'MH-02': {
    code: 'MH-02',
    title: 'Chi tiết sản phẩm',
    path: '/products/:productId',
    area: 'shop',
    phase: 1,
    useCases: ['UC02', 'UC03'],
    requirements: ['C2', 'C3'],
    endpoints: ['GET /products/{id}', 'GET /products/{id}/aspects', 'GET /products/{id}/reviews'],
    designStates: ['Còn hàng', 'Hết hàng', 'Sản phẩm mới', 'Bộ lọc không có đánh giá'],
    designFile: 'MH-02-chi-tiet-san-pham.html',
    status: 'todo',
  },
  'MH-03': {
    code: 'MH-03',
    title: 'Gợi ý theo khía cạnh',
    path: '/recommend',
    area: 'shop',
    phase: 1,
    useCases: ['UC04'],
    requirements: ['C4'],
    endpoints: ['GET /aspects', 'GET /recommendations'],
    designStates: ['Có gợi ý', 'Chưa chọn khía cạnh', 'Khoảng giá không có sản phẩm'],
    designFile: 'MH-03-goi-y-theo-khia-canh.html',
    status: 'todo',
  },
  'MH-04': {
    code: 'MH-04',
    title: 'Phân tích tức thời',
    path: '/analyze',
    area: 'shop',
    phase: 1,
    useCases: ['UC06'],
    requirements: ['A2'],
    endpoints: ['POST /analyze'],
    designStates: [
      'Có kết quả',
      'Văn bản không hợp lệ',
      'Vượt giới hạn số lượt',
      'Không có khía cạnh',
      'Văn bản quá dài',
    ],
    designFile: 'MH-04-phan-tich-tuc-thoi.html',
    status: 'todo',
  },
  'MH-05': {
    code: 'MH-05',
    title: 'Đăng ký, đăng nhập',
    path: '/login',
    area: 'shop',
    phase: 1,
    useCases: ['UC07', 'UC08'],
    requirements: ['S1'],
    endpoints: ['POST /auth/register', 'POST /auth/login', 'POST /auth/logout', 'GET /auth/me'],
    designStates: [
      'Đăng nhập',
      'Đăng ký',
      'Lỗi theo trường khi đăng ký',
      'Sai thông tin đăng nhập',
    ],
    designFile: 'MH-05-dang-ky-dang-nhap.html',
    status: 'todo',
  },
  'MH-06': {
    code: 'MH-06',
    title: 'Giỏ hàng',
    path: '/cart',
    area: 'shop',
    phase: 2,
    useCases: ['UC24'],
    requirements: ['C8'],
    endpoints: [],
    designStates: ['Có sản phẩm', 'Có dòng hết hàng', 'Giỏ trống'],
    designFile: 'MH-06-gio-hang.html',
    status: 'todo',
  },
  'MH-07': {
    code: 'MH-07',
    title: 'Đặt hàng',
    path: '/checkout',
    area: 'shop',
    phase: 2,
    useCases: ['UC25'],
    requirements: ['C9'],
    endpoints: [],
    designStates: ['Bình thường', 'Lỗi theo trường', 'Hết hàng lúc đặt'],
    designFile: 'MH-07-dat-hang.html',
    status: 'todo',
  },
  'MH-08': {
    code: 'MH-08',
    title: 'Thanh toán giả lập',
    path: '/payment/:orderCode',
    area: 'shop',
    phase: 2,
    useCases: ['UC25'],
    requirements: ['C9'],
    endpoints: [],
    designStates: ['Chờ thanh toán', 'Đơn đã thanh toán'],
    designFile: 'MH-08-thanh-toan-gia-lap.html',
    status: 'todo',
  },
  'MH-09': {
    code: 'MH-09',
    title: 'Kết quả đặt hàng',
    path: '/checkout/result/:orderCode',
    area: 'shop',
    phase: 2,
    useCases: ['UC25'],
    requirements: ['C9'],
    endpoints: [],
    designStates: ['Thành công', 'Thanh toán thất bại'],
    designFile: 'MH-09-ket-qua-dat-hang.html',
    status: 'todo',
  },
  'MH-10': {
    code: 'MH-10',
    title: 'Đơn hàng của tôi',
    path: '/account/orders',
    area: 'shop',
    phase: 2,
    useCases: ['UC26'],
    requirements: ['C10'],
    endpoints: [],
    designStates: ['Bình thường', 'Hủy bị từ chối'],
    designFile: 'MH-10-don-hang-cua-toi.html',
    status: 'todo',
  },
  'MH-11': {
    code: 'MH-11',
    title: 'Viết đánh giá',
    path: '/account/orders/:orderCode/review/:itemId',
    area: 'shop',
    phase: 2,
    useCases: ['UC10'],
    requirements: ['C6'],
    endpoints: [],
    designStates: ['Đang viết', 'Xác nhận khía cạnh', 'Không nhận ra khía cạnh', 'Hoàn tất'],
    designFile: 'MH-11-viet-danh-gia.html',
    status: 'todo',
  },
  'MH-12': {
    code: 'MH-12',
    title: 'Bán hàng: danh sách đơn',
    path: '/sales/orders',
    area: 'sales',
    phase: 2,
    useCases: ['UC27'],
    requirements: ['B7'],
    endpoints: [],
    designStates: ['Có đơn chờ xử lý', 'Không có đơn chờ xử lý'],
    designFile: 'MH-12-ban-hang-danh-sach-don.html',
    status: 'todo',
  },
  'MH-13': {
    code: 'MH-13',
    title: 'Bán hàng: chi tiết đơn',
    path: '/sales/orders/:orderCode',
    area: 'sales',
    phase: 2,
    useCases: ['UC27'],
    requirements: ['B7'],
    endpoints: [],
    designStates: ['Đơn thanh toán trực tuyến', 'Đơn COD', 'Đơn vừa được người khác cập nhật'],
    designFile: 'MH-13-ban-hang-chi-tiet-don.html',
    status: 'todo',
  },
  'MH-14': {
    code: 'MH-14',
    title: 'Gửi yêu cầu hỗ trợ',
    path: '/support',
    area: 'shop',
    phase: 2,
    useCases: ['UC11'],
    requirements: ['C7'],
    endpoints: [],
    designStates: ['Đang soạn', 'Đã gửi'],
    designFile: 'MH-14-gui-yeu-cau-ho-tro.html',
    status: 'todo',
  },
  'MH-15': {
    code: 'MH-15',
    title: 'Ngành hàng: tổng quan phản hồi',
    path: '/category/overview',
    area: 'category',
    phase: 2,
    useCases: ['UC12', 'UC13', 'UC14'],
    requirements: ['B1', 'B4', 'S3'],
    endpoints: [],
    designStates: ['Bình thường', 'Có cảnh báo và kết xuất (board thứ 2)'],
    designFile: 'MH-15-nganh-hang-tong-quan-phan-hoi.html',
    status: 'todo',
  },
  'MH-16': {
    code: 'MH-16',
    title: 'Ngành hàng: sản phẩm và tồn kho',
    path: '/category/products',
    area: 'category',
    phase: 2,
    useCases: ['UC15'],
    requirements: ['B6'],
    endpoints: [],
    designStates: [],
    designFile: 'MH-16-nganh-hang-san-pham-va-ton-kho.html',
    status: 'todo',
  },
  'MH-17': {
    code: 'MH-17',
    title: 'Ngành hàng: hồ sơ sản phẩm',
    path: '/category/products/:productId/edit',
    area: 'category',
    phase: 2,
    useCases: ['UC15'],
    requirements: ['B6'],
    endpoints: [],
    designStates: ['Sửa sản phẩm', 'Thêm sản phẩm mới'],
    designFile: 'MH-17-nganh-hang-ho-so-san-pham.html',
    status: 'todo',
  },
  'MH-18': {
    code: 'MH-18',
    title: 'Tra cứu đánh giá',
    path: '/cs/reviews',
    area: 'cs',
    phase: 2,
    useCases: ['UC16'],
    requirements: ['B2'],
    endpoints: [],
    designStates: [],
    designFile: 'MH-18-cskh-tra-cuu-danh-gia.html',
    status: 'todo',
  },
  'MH-19': {
    code: 'MH-19',
    title: 'CSKH: hàng đợi sàng lọc',
    path: '/cs/moderation',
    area: 'cs',
    phase: 2,
    useCases: ['UC17'],
    requirements: ['B3'],
    endpoints: [],
    designStates: [],
    designFile: 'MH-19-cskh-hang-doi-sang-loc.html',
    status: 'todo',
  },
  'MH-20': {
    code: 'MH-20',
    title: 'CSKH: xử lý yêu cầu hỗ trợ',
    path: '/cs/tickets',
    area: 'cs',
    phase: 2,
    useCases: ['UC18', 'UC28'],
    requirements: ['B5', 'B8'],
    endpoints: [],
    designStates: [],
    designFile: 'MH-20-cskh-xu-ly-yeu-cau-ho-tro.html',
    status: 'todo',
  },
  'MH-21': {
    code: 'MH-21',
    title: 'Hệ thống: tài khoản và phân quyền',
    path: '/admin/accounts',
    area: 'admin',
    phase: 2,
    useCases: ['UC19'],
    requirements: ['S2'],
    endpoints: [],
    designStates: ['Danh sách', 'Đang tạo tài khoản'],
    designFile: 'MH-21-he-thong-tai-khoan-va-phan-quyen.html',
    status: 'todo',
  },
  'MH-22': {
    code: 'MH-22',
    title: 'Hệ thống: mô hình phân tích',
    path: '/admin/models',
    area: 'admin',
    phase: 2,
    useCases: ['UC20'],
    requirements: ['S2'],
    endpoints: [],
    designStates: [],
    designFile: 'MH-22-he-thong-mo-hinh-phan-tich.html',
    status: 'todo',
  },
  'MH-23': {
    code: 'MH-23',
    title: 'Hệ thống: phân tích lại và phê duyệt',
    path: '/admin/runs',
    area: 'admin',
    phase: 2,
    useCases: ['UC21', 'UC22', 'UC23'],
    requirements: ['S5'],
    endpoints: [],
    designStates: ['Chờ duyệt mô hình', 'Đang chạy lại', 'Chờ duyệt công bố', 'Đã công bố'],
    designFile: 'MH-23-he-thong-phan-tich-lai-va-phe-duyet.html',
    status: 'todo',
  },
}
