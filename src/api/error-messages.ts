/**
 * Thông điệp và hướng xử lý theo mã lỗi API (báo cáo mục 5.3.8: "Thông báo lỗi theo mã lỗi của
 * API. Mỗi mã lỗi ở mục 5.3.7 và Phụ lục C có một thông điệp và hướng xử lý tương ứng").
 *
 * Component gọi `describeError(error)` thay vì tự viết chữ, để cùng một lỗi luôn hiện cùng một câu.
 * Thêm mã mới vào đây khi backend bổ sung.
 */
import { ApiError } from './errors'

export type ErrorAction =
  | 'retry_later' // chờ rồi thử lại (dùng retryAfter)
  | 'go_cart' // đưa người mua về giỏ, đánh dấu dòng thiếu hàng
  | 'reload' // tải lại dữ liệu vì trạng thái đã đổi
  | 'login' // đăng nhập lại
  | 'fix_fields' // sửa các trường bị báo lỗi
  | 'none'

export interface ErrorDescription {
  message: string
  action: ErrorAction
}

const BY_CODE: Record<string, ErrorDescription> = {
  // Chung
  VALIDATION_ERROR: {
    message: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra các ô được đánh dấu.',
    action: 'fix_fields',
  },
  UNAUTHORIZED: { message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', action: 'login' },
  FORBIDDEN: {
    message: 'Tài khoản của bạn không có quyền thực hiện thao tác này.',
    action: 'none',
  },
  NOT_FOUND: { message: 'Không tìm thấy dữ liệu.', action: 'none' },
  RATE_LIMITED: {
    message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
    action: 'retry_later',
  },
  // UC06
  TEXT_INVALID: { message: 'Nội dung phải có từ 1 đến 1.000 ký tự.', action: 'fix_fields' },
  // UC07, UC08, UC19
  INVALID_CREDENTIALS: { message: 'Email hoặc mật khẩu không đúng.', action: 'fix_fields' },
  EMAIL_EXISTS: { message: 'Email này đã được sử dụng.', action: 'fix_fields' },
  ACCOUNT_LOCKED: {
    message: 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.',
    action: 'none',
  },
  SELF_CHANGE: {
    message: 'Bạn không thể tự khóa hoặc tự đổi vai trò của chính mình.',
    action: 'none',
  },
  // UC24, UC25
  OUT_OF_STOCK: {
    message: 'Một số sản phẩm không còn đủ hàng. Vui lòng điều chỉnh số lượng trong giỏ.',
    action: 'go_cart',
  },
  PRODUCT_UNAVAILABLE: { message: 'Sản phẩm đã ngừng kinh doanh.', action: 'go_cart' },
  CART_EMPTY: { message: 'Giỏ hàng đang trống.', action: 'go_cart' },
  // UC26
  PAYMENT_ALREADY_PROCESSED: { message: 'Giao dịch này đã được xử lý.', action: 'reload' },
  // UC27, UC28
  INVALID_TRANSITION: {
    message: 'Đơn hàng vừa thay đổi trạng thái nên không thể thực hiện thao tác này.',
    action: 'reload',
  },
  // UC10
  ORDER_NOT_DELIVERED: { message: 'Bạn chỉ có thể đánh giá sau khi đã nhận hàng.', action: 'none' },
  ALREADY_REVIEWED: { message: 'Bạn đã đánh giá sản phẩm này.', action: 'reload' },
  FEEDBACK_EXISTS: { message: 'Bạn đã xác nhận khía cạnh cho đánh giá này.', action: 'reload' },
  // UC15
  SKU_EXISTS: { message: 'Mã sản phẩm đã tồn tại.', action: 'fix_fields' },
  NEGATIVE_STOCK: {
    message: 'Số lượng điều chỉnh vượt quá tồn kho hiện có.',
    action: 'fix_fields',
  },
  // UC21–UC23
  RUN_IN_PROGRESS: {
    message: 'Đang có một lượt phân tích chạy. Vui lòng chờ lượt đó xong.',
    action: 'reload',
  },
  SAMPLE_CHECK_REQUIRED: {
    message: 'Tỉ lệ đảo cực vượt ngưỡng: cần kiểm mẫu và xác nhận trước khi duyệt công bố.',
    action: 'none',
  },
}

const BY_STATUS: Record<number, ErrorDescription> = {
  0: { message: 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.', action: 'none' },
  401: BY_CODE.UNAUTHORIZED!,
  403: BY_CODE.FORBIDDEN!,
  404: BY_CODE.NOT_FOUND!,
  409: { message: 'Dữ liệu vừa thay đổi. Vui lòng tải lại.', action: 'reload' },
  422: BY_CODE.VALIDATION_ERROR!,
  429: BY_CODE.RATE_LIMITED!,
}

const FALLBACK: ErrorDescription = {
  message: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
  action: 'none',
}

export function describeError(error: unknown): ErrorDescription {
  if (!(error instanceof ApiError)) return FALLBACK
  return BY_CODE[error.code] ?? BY_STATUS[error.status] ?? FALLBACK
}
