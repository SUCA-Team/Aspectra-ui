/**
 * Thông điệp và cách giao diện xử lý từng mã lỗi — theo báo cáo Bảng C.2 "Danh mục mã lỗi"
 * (nguyên tắc ở mục 5.3.8: mỗi mã lỗi có một thông điệp và hướng xử lý tương ứng).
 *
 * Component gọi `describeError(error)` thay vì tự viết chữ, để cùng một lỗi luôn hiện cùng một câu,
 * rồi làm theo `action`. Thêm mã mới vào đây khi Bảng C.2 bổ sung.
 */
import { ApiError } from './errors'

export type ErrorAction =
  /** Báo lỗi ngay dưới từng trường (dùng `fieldErrors`), giữ nguyên dữ liệu đã nhập. */
  | 'fix_fields'
  /** Chuyển tới trang đăng nhập; đăng nhập xong quay lại trang đang mở. */
  | 'login'
  /** Báo không có quyền, đưa về trang chính của vai trò (ROLE_HOME). */
  | 'go_home'
  /** Trang không tìm thấy, kèm liên kết quay lại. */
  | 'not_found'
  /** Đưa người mua về giỏ, đánh dấu dòng thiếu hàng. */
  | 'go_cart'
  /** Chuyển tới trang kết quả đặt hàng với trạng thái hiện tại (MH-09). */
  | 'go_result'
  /** Thao tác không còn hợp lệ: tải lại trạng thái mới. */
  | 'reload'
  /** Mở bản đã có (đánh giá đã viết) thay vì tạo mới. */
  | 'open_existing'
  /** Khóa nút thao tác (ví dụ Thêm vào giỏ với sản phẩm ngừng bán). */
  | 'disable_action'
  /** Chờ rồi thử lại sau `retryAfter` giây. */
  | 'retry_later'
  /** Chỉ hiện thông điệp. */
  | 'none'

export interface ErrorDescription {
  message: string
  action: ErrorAction
}

/**
 * Bảng C.2 đề xuất (BS-10), mã đúng như backend trả (core/errors.py và các service). Giữ thứ tự
 * theo mã trạng thái để dễ đối chiếu.
 */
export const ERROR_CATALOG: Record<string, ErrorDescription & { status: number }> = {
  VALIDATION_ERROR: {
    status: 422,
    message: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra các ô được đánh dấu.',
    action: 'fix_fields',
  },
  TEXT_INVALID: {
    status: 422,
    message: 'Nội dung phải có từ 1 đến 1.000 ký tự.',
    action: 'fix_fields',
  },
  SELF_CHANGE: {
    status: 422,
    message: 'Bạn không được tự khóa hoặc tự đổi vai trò của chính mình.',
    action: 'none',
  },
  ROLE_NOT_ALLOWED: {
    status: 422,
    message: 'Người mua tự đăng ký; quản trị viên chỉ tạo tài khoản nhân viên.',
    action: 'fix_fields',
  },
  UNAUTHORIZED: {
    status: 401,
    message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    action: 'login',
  },
  INVALID_CREDENTIALS: {
    status: 401,
    // Một thông điệp chung, không nêu trường nào sai.
    message: 'Email hoặc mật khẩu không đúng.',
    action: 'none',
  },
  ACCOUNT_LOCKED: {
    status: 401,
    message: 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị hệ thống.',
    action: 'none',
  },
  FORBIDDEN: {
    status: 403,
    message: 'Tài khoản của bạn không có quyền thực hiện thao tác này.',
    action: 'go_home',
  },
  NOT_FOUND: { status: 404, message: 'Không tìm thấy nội dung bạn cần.', action: 'not_found' },
  PRODUCT_UNAVAILABLE: {
    status: 409,
    message: 'Sản phẩm đã ngừng bán.',
    action: 'disable_action',
  },
  EMAIL_EXISTS: { status: 409, message: 'Email này đã được sử dụng.', action: 'fix_fields' },
  OUT_OF_STOCK: {
    status: 409,
    message: 'Một số sản phẩm không còn đủ hàng.',
    action: 'go_cart',
  },
  CART_EMPTY: { status: 409, message: 'Giỏ hàng đang trống.', action: 'go_cart' },
  PAYMENT_ALREADY_PROCESSED: {
    status: 409,
    message: 'Giao dịch này đã được xử lý.',
    action: 'go_result',
  },
  INVALID_TRANSITION: {
    status: 409,
    message: 'Thao tác không còn hợp lệ vì trạng thái vừa thay đổi. Đang tải lại.',
    action: 'reload',
  },
  ORDER_NOT_DELIVERED: {
    status: 409,
    message: 'Bạn chỉ đánh giá được sau khi đã nhận hàng.',
    action: 'none',
  },
  ALREADY_REVIEWED: {
    status: 409,
    message: 'Bạn đã đánh giá sản phẩm này.',
    action: 'open_existing',
  },
  FEEDBACK_EXISTS: {
    status: 409,
    message: 'Phần xác nhận khía cạnh của bạn đã được lưu.',
    action: 'none',
  },
  SKU_EXISTS: { status: 409, message: 'Mã sản phẩm đã tồn tại.', action: 'fix_fields' },
  NEGATIVE_STOCK: {
    status: 409,
    message: 'Số lượng điều chỉnh làm tồn kho bị âm.',
    action: 'fix_fields',
  },
  RUN_IN_PROGRESS: {
    status: 409,
    message: 'Đang có một lượt phân tích chạy. Vui lòng chờ lượt đó xong.',
    action: 'reload',
  },
  PUBLISH_PENDING: {
    status: 409,
    message:
      'Đang có lượt chạy lại toàn bộ chờ duyệt công bố. Hãy duyệt hoặc từ chối lượt đó trước.',
    action: 'reload',
  },
  NO_ACTIVE_MODEL: {
    status: 409,
    message: 'Chưa có mô hình đang hoạt động.',
    action: 'none',
  },
  SAMPLE_CHECK_REQUIRED: {
    status: 409,
    message: 'Cần kiểm mẫu và xác nhận đã kiểm trước khi duyệt công bố.',
    action: 'none',
  },
  TOO_MANY_REQUESTS: {
    status: 429,
    message: 'Bạn đã thao tác quá nhiều lần.',
    action: 'retry_later',
  },
  INTERNAL_ERROR: {
    status: 500,
    message: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
    action: 'none',
  },
  CHECKOUT_RETRY: {
    status: 503,
    message: 'Chưa tạo được đơn hàng. Vui lòng bấm đặt hàng lại; bạn sẽ không bị đặt trùng.',
    action: 'none',
  },
}

/** Khi backend trả mã chưa có trong Bảng C.2: xử lý theo mã trạng thái. */
const BY_STATUS: Record<number, ErrorDescription> = {
  0: { message: 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.', action: 'none' },
  401: ERROR_CATALOG.UNAUTHORIZED!,
  403: ERROR_CATALOG.FORBIDDEN!,
  404: ERROR_CATALOG.NOT_FOUND!,
  409: { message: 'Dữ liệu vừa thay đổi. Vui lòng tải lại.', action: 'reload' },
  422: ERROR_CATALOG.VALIDATION_ERROR!,
  429: ERROR_CATALOG.TOO_MANY_REQUESTS!,
}

const FALLBACK: ErrorDescription = {
  message: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
  action: 'none',
}

export function describeError(error: unknown): ErrorDescription {
  if (!(error instanceof ApiError)) return FALLBACK
  const known = ERROR_CATALOG[error.code]
  const base: ErrorDescription = known
    ? { message: known.message, action: known.action }
    : (BY_STATUS[error.status] ?? FALLBACK)
  // TOO_MANY_REQUESTS: báo thử lại sau số giây trong Retry-After.
  if (base.action === 'retry_later' && error.retryAfter) {
    return { ...base, message: `${base.message} Vui lòng thử lại sau ${error.retryAfter} giây.` }
  }
  return base
}
