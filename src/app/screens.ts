/**
 * Danh mục màn hình — nguồn chuẩn là báo cáo Bảng 5.52 "Danh sách màn hình" (mục 5.3.8);
 * giao diện chi tiết xem board thiết kế (docs/design/aspectra-ui-board.html).
 *
 * Mỗi mục nối: mã màn hình (MH) ↔ đường dẫn ↔ use case / yêu cầu ↔ endpoint (Bảng 5.51, C.1) ↔
 * các trạng thái cần thiết kế riêng (cột cuối Bảng 5.52). `designNotes` ghi chỗ board còn lệch
 * báo cáo (chi tiết ở docs/DESIGN-SYNC.md). Khi hiện thực xong một màn, cập nhật `status`.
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
  /** Trang tĩnh Điều khoản sử dụng — Bảng 5.52 ghi mã "-". */
  | 'TERMS'
  /** Trang liên hệ, chưa có trong Bảng 5.52 (BS-47). */
  | 'CONTACT'
  /** Sản phẩm đã lưu, chưa có trong Bảng 5.52 (BS-48). */
  | 'SAVED'
  /** So sánh sản phẩm (UC05), Bảng 5.52 chưa có mã màn (BS-49). */
  | 'COMPARE'

export interface ScreenMeta {
  code: ScreenCode
  title: string
  /** Đường dẫn chính; `altPaths` cho các route dùng chung màn hình. */
  path: string
  altPaths?: string[]
  area: AreaId
  /** Giai đoạn hiện thực (Bảng 5.52, cột GĐ). */
  phase: 1 | 2
  useCases: string[]
  requirements: string[]
  /** Endpoint (tiền tố /api/v1). */
  endpoints: string[]
  /** Thành phần chính (Bảng 5.52). */
  components: string
  /** Trạng thái cần thiết kế riêng (Bảng 5.52) — mỗi trạng thái cần được hiện thực. */
  states: string[]
  /** Chỗ board thiết kế còn lệch báo cáo — làm theo báo cáo, chờ board cập nhật. */
  designNotes?: string[]
  /** Tên file trong docs/design/screens/ sau khi chạy `npm run design:extract`; null nếu board chưa vẽ. */
  designFile: string | null
  status: 'todo' | 'in-progress' | 'done'
}

export const SCREENS: Record<ScreenCode, ScreenMeta> = {
  // ───────── Khu mua sắm ─────────
  'MH-01': {
    code: 'MH-01',
    title: 'Trang chủ và danh mục',
    path: '/',
    area: 'shop',
    phase: 1,
    useCases: ['UC01'],
    requirements: ['C1'],
    endpoints: ['GET /products', 'GET /brands', 'GET /recommendations'],
    components:
      'Ô tìm kiếm; bộ lọc hãng, khoảng giá; sắp xếp; thẻ sản phẩm gồm ảnh, tên, giá, số sao, số đánh giá; phân trang 20 sản phẩm mỗi trang',
    states: ['Không có kết quả: gợi ý bỏ bớt bộ lọc'],
    designNotes: [
      'Theme Sao vàng (30/11) thay bộ màu của board trên mọi màn; màu đã đổi so với Bảng D.1 ghi ở mục A của DESIGN-SYNC',
      'Thêm banner theo nhu cầu, bảng xếp hạng người mua khen, gợi ý theo túi tiền; chỉ hiện khi chưa tìm hay lọc',
      'Thẻ có nhãn khía cạnh được khen nhất, dòng "Hay bị chê", nút Thêm vào giỏ; cần GET /products trả thêm dữ liệu (BS-38)',
      'Dừng chuột 1 giây trên thẻ thì thả xuống tỉ lệ khen mười khía cạnh (GET /products/{id}/aspects); màn cảm ứng có nút mở',
      'Mọi danh sách trong hệ thống cho chọn số dòng mỗi trang; khu nhân viên sắp xếp hai chiều theo mọi cột (BS-42)',
    ],
    designFile: 'MH-01-trang-chu-va-danh-muc.html',
    status: 'done',
  },
  'MH-02': {
    code: 'MH-02',
    title: 'Chi tiết sản phẩm',
    path: '/products/:productId',
    area: 'shop',
    phase: 1,
    useCases: ['UC02', 'UC03', 'UC24'],
    requirements: ['C2', 'C3', 'C8'],
    endpoints: [
      'GET /products/{id}',
      'GET /products/{id}/aspects',
      'GET /products/{id}/reviews',
      'POST /cart/items',
    ],
    components:
      'Ảnh, giá, thông số, số lượng còn, nút Thêm vào giỏ; biểu đồ mười khía cạnh kèm số lượt nhắc; danh sách đánh giá lọc theo khía cạnh và cực, không hiện tên người viết, đánh giá của người mua trên hệ thống có nhãn Đã mua hàng',
    states: ['Khía cạnh chưa đủ dữ liệu', 'Sản phẩm mới chưa có đánh giá', 'Hết hàng'],
    designNotes: [
      'Board hiện tên người viết đánh giá ("Trần Minh K.") — Bảng 5.52: không hiện tên người viết',
      'Nhãn trên board là "✓ Đã mua tại Aspectra" — Bảng 5.52 ghi nhãn "Đã mua hàng"',
      'Thêm mục "Phản hồi về dịch vụ" theo Bảng 5.8 (hành động B); Bảng 5.52 và API chưa có (BS-44)',
      'Biểu đồ mười khía cạnh có thêm tấm kính đọc kỹ khía cạnh đang chọn (BS-51)',
    ],
    designFile: 'MH-02-chi-tiet-san-pham.html',
    status: 'done',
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
    components:
      'Chọn khía cạnh ưu tiên, khoảng giá; danh sách xếp hạng kèm điểm phù hợp và câu giải thích; vị trí dành cho sản phẩm mới',
    states: ['Chưa chọn khía cạnh', 'Sản phẩm chưa đủ dữ liệu', 'Khoảng giá không có sản phẩm'],
    designNotes: [
      'Board ghi mọi câu giải thích là "Xếp hạng như vậy vì…"; nhóm chốt 29/11: hạng đầu ghi "Được xếp cao vì…" (UC04 bước 6), khía cạnh thiếu dữ liệu nêu riêng (luồng 6a)',
      'Khoảng giá trên board chồng nhau (dưới 4, 4–7, dưới 9 triệu) và áp dụng ngay khi rời ô; code dùng bốn mức của MH-01 kèm nút Áp dụng khoảng giá',
      'Board chưa vẽ khổ điện thoại: khoảng giá thu gọn, thanh "Xem N máy phù hợp"; cách tính điểm nằm trong mục mở ra',
    ],
    designFile: 'MH-03-goi-y-theo-khia-canh.html',
    status: 'done',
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
    components:
      'Ô nhập có bộ đếm 1.000 ký tự, văn bản mẫu; kết quả từng khía cạnh với cực và độ tin cậy; khía cạnh không được nhắc',
    states: [
      'Văn bản không hợp lệ',
      'Vượt giới hạn số lượt',
      'Kết quả chưa chắc chắn',
      'Không có khía cạnh',
      'Văn bản bị cắt',
    ],
    designNotes: [
      'Dữ liệu mẫu trên board dùng τ = 70%; báo cáo chốt τ = 0,80 và Phụ lục D yêu cầu dùng đúng giá trị này',
    ],
    designFile: 'MH-04-phan-tich-tuc-thoi.html',
    status: 'done',
  },
  'MH-05': {
    code: 'MH-05',
    title: 'Đăng ký, đăng nhập',
    path: '/login',
    altPaths: ['/register'],
    area: 'shop',
    phase: 1,
    useCases: ['UC07', 'UC08'],
    requirements: ['S1'],
    endpoints: ['POST /auth/register', 'POST /auth/login', 'POST /auth/logout', 'GET /auth/me'],
    components: 'Biểu mẫu email, mật khẩu, họ tên; chuyển qua lại giữa đăng nhập và đăng ký',
    states: ['Lỗi theo trường', 'Sai thông tin đăng nhập'],
    designFile: 'MH-05-dang-ky-dang-nhap.html',
    status: 'done',
  },

  TERMS: {
    code: 'TERMS',
    title: 'Điều khoản sử dụng',
    path: '/terms',
    area: 'shop',
    phase: 1,
    useCases: [],
    requirements: [],
    endpoints: [],
    components:
      'Tính chất mô phỏng của danh mục sản phẩm và của thanh toán trực tuyến; nguồn dữ liệu đánh giá và quyền riêng tư của người viết (mục 4.1.4); liên kết từ chân trang và bước đặt hàng',
    states: [],
    designNotes: ['Board chưa vẽ trang này'],
    designFile: null,
    status: 'done',
  },

  COMPARE: {
    code: 'COMPARE',
    title: 'So sánh sản phẩm',
    path: '/compare',
    area: 'shop',
    phase: 2,
    useCases: ['UC05'],
    requirements: ['C5'],
    endpoints: ['GET /products/{id}', 'GET /products/{id}/aspects', 'Dự kiến: GET /compare?ids='],
    components:
      'Tối đa ba máy trên đường dẫn; mười khía cạnh kèm điểm, tỉ lệ khen, số lượt nhắc, đánh dấu máy cao nhất; giá, sao, tồn kho; thông số, lọc chỗ khác nhau; ô thêm máy; khung chọn máy ở đáy màn hình',
    states: ['Chưa chọn máy nào', 'Khía cạnh chưa đủ dữ liệu', 'Máy không còn trong danh mục'],
    designNotes: ['Bảng 5.52 chưa có màn cho UC05; board chưa vẽ (BS-49)'],
    designFile: null,
    status: 'done',
  },
  SAVED: {
    code: 'SAVED',
    title: 'Sản phẩm đã lưu',
    path: '/saved',
    area: 'shop',
    phase: 1,
    useCases: [],
    requirements: [],
    endpoints: ['GET /products/{id}'],
    components:
      'Lưới sản phẩm đã bấm trái tim, phân trang; lưu trên trình duyệt nên không cần đăng nhập',
    states: ['Chưa lưu sản phẩm nào'],
    designNotes: ['Báo cáo và board chưa có tính năng lưu sản phẩm (BS-48)'],
    designFile: null,
    status: 'done',
  },
  CONTACT: {
    code: 'CONTACT',
    title: 'Liên hệ',
    path: '/contact',
    area: 'shop',
    phase: 1,
    useCases: [],
    requirements: [],
    endpoints: ['POST /contact (BE-26, Giai đoạn 2)'],
    components:
      'MH-26. Hotline, Zalo, email, giờ làm việc; lối tắt trợ giúp. Biểu mẫu gửi email (họ tên, email, chủ đề, mã đơn, nội dung) là Giai đoạn 2, cờ PHASE2.contactForm',
    states: ['Giai đoạn 2: lỗi theo trường, đã gửi email'],
    designNotes: ['Board chưa có trang này (BS-47); báo cáo v4.10.13 đánh số MH-26'],
    designFile: null,
    status: 'done',
  },

  // ───────── Khu tài khoản người mua ─────────
  'MH-06': {
    code: 'MH-06',
    title: 'Giỏ hàng',
    path: '/cart',
    area: 'account',
    phase: 1,
    useCases: ['UC24'],
    requirements: ['C8'],
    endpoints: ['GET /cart', 'PATCH /cart/items/{product_id}', 'DELETE /cart/items/{product_id}'],
    components:
      'Thanh tiến trình ba bước; các dòng sản phẩm, tăng giảm số lượng, xóa; tạm tính; nút Đặt hàng',
    states: ['Giỏ rỗng', 'Dòng hết hàng hoặc ngừng bán, khóa nút Đặt hàng'],
    designNotes: ['Board chỉ vẽ dòng "hết hàng", chưa có dòng "ngừng bán"'],
    designFile: 'MH-06-gio-hang.html',
    status: 'done',
  },
  'MH-07': {
    code: 'MH-07',
    title: 'Đặt hàng',
    path: '/checkout',
    area: 'account',
    phase: 1,
    useCases: ['UC25'],
    requirements: ['C9'],
    endpoints: ['POST /orders (tiêu đề Idempotency-Key)'],
    components:
      'Thanh tiến trình; thông tin người nhận; chọn COD hoặc thanh toán trực tuyến; tóm tắt đơn và phí giao',
    states: ['Lỗi theo trường', 'Hết hàng lúc đặt'],
    designNotes: [
      'Board có ô danh xưng (Anh/Chị), email, chọn phường/xã từ danh sách và "Lưu địa chỉ" — POST /orders chỉ nhận recipient_name, phone, address, note, payment_method; code nhập phường/xã dạng chữ và ghép thành address',
      'Mua ngay và đặt lại đơn chỉ đặt đúng các sản phẩm đó (/checkout?buy=…), giỏ hàng giữ nguyên; cần POST /orders nhận items (BS-45)',
      'Board gắn nhãn "Giả lập" và câu "Ở đồ án đây là cổng giả lập" ở phương thức thanh toán — v4.10.9 mục 4.1.4 không cho ghi giả lập trên màn nghiệp vụ (Q4)',
      'Nối backend thật: Mua ngay, Đặt lại đơn ẩn tới khi POST /orders nhận items (BE-01, cờ directOrder)',
    ],
    designFile: 'MH-07-dat-hang.html',
    status: 'done',
  },
  'MH-08': {
    code: 'MH-08',
    title: 'Thanh toán trực tuyến',
    path: '/payment/:paymentId',
    area: 'account',
    phase: 1,
    useCases: ['UC26'],
    requirements: ['C10'],
    endpoints: ['GET /mock-pay/{payment_id}', 'POST /mock-pay/{payment_id}'],
    components:
      'Thanh tiến trình; mã QR, số tiền, nội dung chuyển khoản; tóm tắt đơn; nút Xác nhận đã thanh toán và Hủy giao dịch (không ghi giả lập, Q4)',
    states: ['Đơn đã thanh toán'],
    designNotes: [
      'Board có "Giữ hàng đến … (15 phút)" — báo cáo không có thời hạn giữ đơn chờ thanh toán (UC26 luồng 7b)',
      'Board có nhãn môi trường giả lập và nút Thanh toán thành công / thất bại — v4.10.9 không ghi giả lập, nút Xác nhận đã thanh toán / Hủy giao dịch (Q4)',
      'Backend trả redirect_url /thanh-toan/{payment_id}; route này mở cùng màn (BE-02)',
    ],
    designFile: 'MH-08-thanh-toan-gia-lap.html',
    status: 'done',
  },
  'MH-09': {
    code: 'MH-09',
    title: 'Kết quả đặt hàng',
    path: '/checkout/result/:orderId',
    area: 'account',
    phase: 1,
    useCases: ['UC25', 'UC26'],
    requirements: ['C9', 'C10'],
    endpoints: ['GET /me/orders/{id}'],
    components: 'Mã đơn, trạng thái đơn và thanh toán, tổng tiền, liên kết tới đơn hàng',
    states: ['Thanh toán thất bại, đơn đã hủy'],
    designNotes: [
      'Board ghi "gửi thông báo qua email" — GĐ1 chưa có chức năng gửi email (UC19, Bảng 8.2)',
    ],
    designFile: 'MH-09-ket-qua-dat-hang.html',
    status: 'done',
  },
  'MH-10': {
    code: 'MH-10',
    title: 'Đơn hàng của tôi',
    path: '/account/orders',
    altPaths: ['/account/orders/:orderId'],
    area: 'account',
    phase: 1,
    useCases: ['UC27'],
    requirements: ['C11'],
    endpoints: ['GET /me/orders', 'GET /me/orders/{id}', 'POST /me/orders/{id}/cancel'],
    components:
      'Danh sách đơn lọc theo trạng thái; chi tiết đơn với dòng thời gian trạng thái; nút Hủy đơn có bước xác nhận; nút Viết đánh giá từng dòng',
    states: ['Đơn không còn hủy được', 'Đơn đã hủy kèm lý do', 'Dòng đã đánh giá'],
    designNotes: [
      'Tab lọc trên board thiếu "Chờ thanh toán" và "Đã xác nhận" (order_status có 6 giá trị)',
    ],
    designFile: 'MH-10-don-hang-cua-toi.html',
    status: 'done',
  },
  'MH-11': {
    code: 'MH-11',
    title: 'Viết đánh giá',
    path: '/account/order-items/:orderItemId/review',
    area: 'account',
    phase: 1,
    useCases: ['UC10'],
    requirements: ['C6', 'A1'],
    endpoints: ['POST /order-items/{id}/review', 'PUT /reviews/{id}/aspect-feedback'],
    components:
      'Thẻ sản phẩm của dòng đơn; chọn số sao; chip khía cạnh gợi ý khi viết; ô nội dung; sau khi gửi: khía cạnh hệ thống nhận ra, chọn lại Khen / Trung tính / Chê hoặc bỏ, thêm khía cạnh bị sót; nút Xác nhận và Bỏ qua',
    states: ['Không nhận ra khía cạnh nào', 'Hoàn tất'],
    designNotes: [
      'Board ghi "Đánh giá hiển thị công khai với tên viết tắt của bạn (Minh N.)" — mục 4.1.4, Bảng 5.52: không hiển thị thông tin định danh người viết',
    ],
    designFile: 'MH-11-viet-danh-gia.html',
    status: 'done',
  },
  'MH-14': {
    code: 'MH-14',
    title: 'Gửi yêu cầu hỗ trợ',
    path: '/support',
    area: 'account',
    phase: 2,
    useCases: ['UC11'],
    requirements: ['C7'],
    endpoints: ['POST /support-tickets', 'GET /me/support-tickets'],
    components:
      'Chọn đơn và sản phẩm liên quan, chủ đề, mô tả, email nhận phản hồi; danh sách yêu cầu của tôi',
    states: ['Đã gửi: mã yêu cầu và thông báo đã gửi xác nhận'],
    designFile: 'MH-14-gui-yeu-cau-ho-tro.html',
    status: 'todo',
  },

  // ───────── Khu bán hàng ─────────
  'MH-12': {
    code: 'MH-12',
    title: 'Bán hàng: danh sách đơn',
    path: '/sales/orders',
    area: 'sales',
    phase: 1,
    useCases: ['UC28'],
    requirements: ['B7'],
    endpoints: ['GET /admin/orders'],
    components:
      'Thẻ đếm theo trạng thái và số đơn cần hoàn tiền; bảng đơn lọc theo trạng thái, tìm theo mã, sắp theo thời gian chờ; nhãn cần hoàn tiền; phân trang',
    states: ['Không có đơn chờ xử lý'],
    designFile: 'MH-12-ban-hang-danh-sach-don.html',
    status: 'done',
  },
  'MH-13': {
    code: 'MH-13',
    title: 'Bán hàng: chi tiết đơn',
    path: '/sales/orders/:orderId',
    area: 'sales',
    phase: 1,
    useCases: ['UC28'],
    requirements: ['B7'],
    endpoints: [
      'GET /admin/orders/{id}',
      'PATCH /admin/orders/{id}/status',
      'PATCH /admin/orders/{id}/payment',
    ],
    components:
      'Thông tin nhận hàng, dòng đơn, thanh toán, lịch sử; nút bước tiếp theo hợp lệ; hủy đơn bắt buộc nhập lý do; ghi nhận đã thu tiền COD khi giao; đánh dấu cần hoàn tiền khi hủy đơn đã thanh toán; đánh dấu đã hoàn tiền sau khi hoàn cho khách',
    states: ['Đơn COD', 'Đơn vừa được người khác cập nhật'],
    designNotes: ['Board chưa có nút "Đánh dấu đã hoàn tiền" kèm ghi chú (UC28 luồng 3b)'],
    designFile: 'MH-13-ban-hang-chi-tiet-don.html',
    status: 'done',
  },

  // ───────── Khu quản lý ngành hàng ─────────
  'MH-15': {
    code: 'MH-15',
    title: 'Ngành hàng: tổng quan phản hồi',
    path: '/category/overview',
    area: 'category',
    phase: 1,
    useCases: ['UC12', 'UC13 (GĐ2)', 'UC14 (GĐ2)'],
    requirements: ['B1', 'B4 (GĐ2)', 'S3 (GĐ2)'],
    endpoints: ['GET /dashboard/aspects', 'GĐ2: GET /dashboard/anomalies, GET /dashboard/export'],
    components:
      'Bộ lọc thời gian, hãng; thẻ chỉ số (số đánh giá, số sản phẩm, tỉ lệ chê chung); ma trận điểm chê theo sản phẩm và khía cạnh; chi tiết ô được chọn với phân bố khen, chê, trung tính và trung vị điểm chê của khía cạnh. GĐ2 thêm cảnh báo chê / tốt bất thường, hàng rào IQR và kết xuất CSV, PDF',
    states: ['Ô dưới 8 lượt nhắc', 'GĐ2: cảnh báo, kết xuất (board thứ hai)'],
    designNotes: [
      'Thẻ chỉ số trên board là "tỉ lệ khen chung" và "ô chưa đủ dữ liệu" — Bảng 5.52 ghi số đánh giá, số sản phẩm, tỉ lệ chê chung',
      'Board có "Số liệu cập nhật lúc …" và "So với lần cập nhật trước" — GET /dashboard/aspects chỉ trả run_id, không có thời điểm hay số liệu lượt trước',
    ],
    designFile: 'MH-15-nganh-hang-tong-quan-phan-hoi.html',
    status: 'done',
  },
  'MH-16': {
    code: 'MH-16',
    title: 'Ngành hàng: sản phẩm và tồn kho',
    path: '/category/products',
    area: 'category',
    phase: 1,
    useCases: ['UC15'],
    requirements: ['B6', 'B8'],
    endpoints: ['GET /admin/products'],
    components:
      'Bảng sản phẩm với giá, tồn kho, số sao, trạng thái; lọc theo hãng, sắp hết, hết hàng, ngừng kinh doanh; nút sửa và điều chỉnh tồn',
    states: ['Không có sản phẩm khớp bộ lọc'],
    designNotes: ['Board chưa vẽ trạng thái "Không có sản phẩm khớp bộ lọc"'],
    designFile: 'MH-16-nganh-hang-san-pham-va-ton-kho.html',
    status: 'done',
  },
  'MH-17': {
    code: 'MH-17',
    title: 'Ngành hàng: hồ sơ sản phẩm',
    path: '/category/products/:productId/edit',
    altPaths: ['/category/products/new'],
    area: 'category',
    phase: 1,
    useCases: ['UC15'],
    requirements: ['B6', 'B8'],
    endpoints: [
      'GET, POST /admin/products',
      'PUT /admin/products/{id}',
      'PATCH /admin/products/{id}/status',
      'GET, POST /admin/products/{id}/stock-movements',
    ],
    components:
      'Thông tin cơ bản, ảnh, thông số; khung tồn kho với loại điều chỉnh, số lượng, ghi chú và lịch sử thay đổi; tóm tắt phản hồi khách hàng; ngừng kinh doanh có bước xác nhận',
    states: ['Thêm sản phẩm mới: nhãn sản phẩm mới, điểm khởi đầu theo mức trung bình'],
    designNotes: [
      'Board có nút "Tải ảnh" — Bảng C.1 nhận images là danh sách đường dẫn, chưa có điểm cuối tải tệp; code nhập đường dẫn ảnh',
    ],
    designFile: 'MH-17-nganh-hang-ho-so-san-pham.html',
    status: 'done',
  },

  // ───────── Khu chăm sóc khách hàng ─────────
  'MH-18': {
    code: 'MH-18',
    title: 'CSKH: tra cứu đánh giá',
    path: '/cs/reviews',
    altPaths: ['/category/reviews'],
    area: 'cs',
    phase: 1,
    useCases: ['UC16'],
    requirements: ['B2'],
    endpoints: ['GET /reviews/search', 'GET /reviews/{id}/order'],
    components:
      'Lọc theo từ khóa, sản phẩm, khía cạnh, cực, độ tin cậy, nguồn; đánh giá kèm nhãn và độ tin cậy, đánh dấu nhãn dưới ngưỡng; mở tóm tắt đơn liên quan, không gồm thông tin nhận hàng',
    states: ['Không có kết quả'],
    designNotes: [
      'Liên kết "mở đơn liên quan" trên board dẫn tới MH-13 (khu bán hàng) — báo cáo: mở tóm tắt đơn (mã đơn, trạng thái, ngày giao, thanh toán) ngay trên MH-18; đánh giá UIT-ViSFD không có liên kết',
      'Board có ô "Sắp xếp" (mới nhất, độ tin cậy thấp trước, số sao thấp trước) — GET /reviews/search chưa có tham số sắp xếp',
    ],
    designFile: 'MH-18-cskh-tra-cuu-danh-gia.html',
    status: 'done',
  },
  'MH-19': {
    code: 'MH-19',
    title: 'CSKH: hàng đợi sàng lọc',
    path: '/cs/moderation',
    area: 'cs',
    phase: 2,
    useCases: ['UC17'],
    requirements: ['B3'],
    endpoints: [
      'GET, POST /review-queue',
      'GET /review-queue/{id}',
      'POST /review-queue/{id}/claim',
      'POST /review-queue/{id}/release',
      'POST /review-queue/{id}/resolve',
    ],
    components:
      'Ba trạng thái cần xử lý, đang xử lý, đã xử lý; nhận, trả lại, nhận thay; ba nhóm: nhãn chờ xác nhận (gồm nhãn người viết đã sửa), nội dung bị gắn cờ, không liên quan; xếp theo rủi ro; bốn thao tác duyệt, sửa rồi duyệt, chuyển bộ phận, từ chối kèm lý do',
    states: ['Hết mục trong nhóm'],
    designNotes: [
      'Nhóm thêm ba trạng thái xử lý và bước nhận mục (30/11); báo cáo mới có bốn thao tác, đặc tả bổ sung ở BS-43',
    ],
    designFile: 'MH-19-cskh-hang-doi-sang-loc.html',
    status: 'done',
  },
  'MH-20': {
    code: 'MH-20',
    title: 'CSKH: xử lý yêu cầu hỗ trợ',
    path: '/cs/tickets',
    area: 'cs',
    phase: 2,
    useCases: ['UC18'],
    requirements: ['B5'],
    endpoints: [
      'GET /support-tickets',
      'GET, PATCH /support-tickets/{id}',
      'POST /support-tickets/{id}/replies',
    ],
    components:
      'Danh sách lọc theo trạng thái, khía cạnh; khách, đơn, nội dung, khía cạnh tự gắn; đánh giá cùng khía cạnh; chọn cá biệt hoặc lặp lại; soạn phản hồi từ mẫu; đóng yêu cầu; lịch sử',
    states: ['Không có yêu cầu ở trạng thái đang lọc'],
    designFile: 'MH-20-cskh-xu-ly-yeu-cau-ho-tro.html',
    status: 'todo',
  },

  // ───────── Khu quản trị hệ thống ─────────
  'MH-21': {
    code: 'MH-21',
    title: 'Hệ thống: tài khoản và phân quyền',
    path: '/admin/accounts',
    area: 'admin',
    phase: 1,
    useCases: ['UC19'],
    requirements: ['S2'],
    endpoints: ['GET, POST /admin/users', 'PATCH /admin/users/{id}', 'GET /admin/audit-logs'],
    components:
      'Bảng tài khoản lọc theo vai trò; tạo tài khoản nhân viên với mật khẩu ban đầu; khóa, mở khóa, đổi vai trò; nhật ký thao tác',
    states: ['Không thao tác được trên tài khoản của chính mình'],
    designNotes: [
      'Board có nút "Tạo và gửi lời mời" — báo cáo: GĐ1 quản trị viên đặt mật khẩu ban đầu (tối thiểu 8 ký tự); lời mời qua email là GĐ2',
      'Board có ô tìm theo tên hoặc email và tab "Nhân viên" gộp nhiều vai trò — GET /admin/users chỉ lọc theo một vai trò, chưa có tham số tìm kiếm',
    ],
    designFile: 'MH-21-he-thong-tai-khoan-va-phan-quyen.html',
    status: 'done',
  },
  'MH-22': {
    code: 'MH-22',
    title: 'Hệ thống: mô hình phân tích',
    path: '/admin/models',
    area: 'admin',
    phase: 1,
    useCases: ['UC20'],
    requirements: ['S2'],
    endpoints: [
      'GET /admin/models',
      'GET /admin/models/{id}',
      'GET /admin/models/{id}/monitoring',
      'POST /admin/models/{id}/restore',
    ],
    components:
      'Phiên bản đang hoạt động; chỉ số vận hành; F1 theo khía cạnh; tham số T, τ, C; biểu đồ các chỉ số theo dõi qua các lượt batch, mỗi chỉ số kèm nền, ngưỡng, cờ, có dạng bảng (Bảng 5.55); tiến độ dữ liệu cho chu kỳ kế tiếp (số đánh giá có phần người viết sửa so với mốc 780, số ngày kể từ lần huấn luyện trước, QT-04); bảng phiên bản, khôi phục phiên bản cũ',
    states: [
      'Chỉ số ngoài ngưỡng được đánh dấu',
      'Lượt chưa đủ mẫu hoặc chưa có nền',
      'Chỉ số có nhãn bật cờ hai lượt liên tiếp (tình huống mở chu kỳ QT-04)',
    ],
    designNotes: [
      'Board ghi τ = 0,70; báo cáo chốt τ = 0,80 và Phụ lục D yêu cầu dùng đúng giá trị này',
      'Board chưa vẽ trạng thái "chỉ số ngoài ngưỡng được đánh dấu" (P95 trên 150 ms, tỉ lệ nhãn dưới ngưỡng ngoài 17,73–27,73%; Bảng 5.55)',
      'Board ghi "412 / 500 khía cạnh" — v4.10.9 chốt mốc khoảng 780 đánh giá có phần người viết sửa (Q5)',
      'Board chưa vẽ biểu đồ chỉ số theo dõi; giao diện làm theo UC20 bước 2 và Bảng 5.55: mỗi chỉ số một biểu đồ nhỏ (đơn vị khác nhau), nền, vùng bật cờ, chú thích theo lượt, dạng bảng (N-06, 14/12)',
      'Nối backend thật: màn ẩn tới khi có GET /admin/models (BE-23, cờ models)',
      'Board có cột "Dữ liệu huấn luyện" và thẻ "Đánh giá mới chờ phân tích" — GET /admin/models chưa trả hai số liệu này',
    ],
    designFile: 'MH-22-he-thong-mo-hinh-phan-tich.html',
    status: 'done',
  },
  'MH-23': {
    code: 'MH-23',
    title: 'Hệ thống: phân tích lại và phê duyệt',
    path: '/admin/runs',
    area: 'admin',
    phase: 1,
    useCases: ['UC21', 'UC22', 'UC23'],
    requirements: ['S5'],
    endpoints: [
      'POST, GET /admin/runs',
      'GET, PUT /admin/runs/schedule',
      'GET /admin/runs/{id}/diff',
      'POST /admin/models/{id}/approve | reject',
      'POST /admin/runs/{id}/publish | reject',
    ],
    components:
      'Chạy phân tích ngay; đặt lịch chạy hằng ngày; tiến trình bốn bước của chu kỳ cập nhật; điểm duyệt 1 so sánh chỉ số; tiến độ chạy lại; điểm duyệt 2 với báo cáo khác biệt, mẫu đảo cực và xác nhận đã kiểm tay; lịch sử lượt chạy',
    states: ['Chờ duyệt mô hình', 'Đang chạy lại', 'Chờ duyệt công bố', 'Đã công bố'],
    designNotes: [
      'Board chỉ hiển thị "Lịch tự động: 02:00 hằng ngày" — UC21: quản trị viên bật, tắt hoặc đổi giờ chạy',
      'Bảng lịch sử trên board có cột "Người duyệt" — GET /admin/runs chưa trả người duyệt (có trong nhật ký thao tác)',
    ],
    designFile: 'MH-23-he-thong-phan-tich-lai-va-phe-duyet.html',
    status: 'done',
  },
}
