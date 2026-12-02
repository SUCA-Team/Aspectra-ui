/**
 * Kiểu liệt kê của chu trình mua bán — khớp báo cáo Bảng 5.44 và lược đồ trạng thái đơn hàng
 * (Hình 5.23). Backend (OrderService) là nơi duy nhất kiểm tra bước chuyển; các bảng ở đây chỉ
 * để giao diện "chỉ hiện thao tác hợp lệ" (mục 5.3.8).
 */

export const ORDER_STATUSES = [
  'pending_payment',
  'pending_confirmation',
  'confirmed',
  'shipping',
  'delivered',
  'cancelled',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Chờ thanh toán',
  pending_confirmation: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
}

/** Người mua tự hủy khi đơn còn chờ thanh toán hoặc chờ xác nhận (QT-06, UC27 bước 5). */
export const BUYER_CANCELLABLE: readonly OrderStatus[] = ['pending_payment', 'pending_confirmation']

/** Bước tiếp theo nhân viên bán hàng được chọn (UC28 bước 3); không nhảy cóc (luồng 4a). */
export const STAFF_NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending_confirmation: 'confirmed',
  confirmed: 'shipping',
  shipping: 'delivered',
}

/** Nhân viên hủy được khi đơn chưa giao (UC28 luồng 3a). Đơn chờ thanh toán không vào danh sách xử lý. */
export const STAFF_CANCELLABLE: readonly OrderStatus[] = [
  'pending_confirmation',
  'confirmed',
  'shipping',
]

export const PAYMENT_METHODS = ['cod', 'mock_online'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

/**
 * Phí giao hàng cố định theo cấu hình (UC25, quy tắc nghiệp vụ); MH-07 hiện trước khi đặt.
 * [GIẢ ĐỊNH] Báo cáo chưa có điểm cuối trả phí giao trước khi tạo đơn (BS-35) — giá trị theo board.
 */
export const SHIPPING_FEE = 30_000

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: 'Thanh toán khi nhận hàng (COD)',
  mock_online: 'Thanh toán trực tuyến',
}

/**
 * payment_status (Bảng 5.44). Đơn đã thanh toán trực tuyến rồi bị hủy → refund_pending; nhân viên
 * bán hàng hoàn tiền cho khách rồi đánh dấu refunded (QT-06, UC28 luồng 3b).
 */
export const PAYMENT_STATUSES = [
  'pending',
  'succeeded',
  'failed',
  'refund_pending',
  'refunded',
] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Chưa thanh toán',
  succeeded: 'Đã thanh toán',
  failed: 'Thanh toán thất bại',
  refund_pending: 'Cần hoàn tiền',
  refunded: 'Đã hoàn tiền',
}

/** Sắp xếp danh sách đơn của nhân viên (Bảng 5.51: sort). Mặc định chờ lâu nhất trước. */
export const STAFF_ORDER_SORTS = ['waiting_longest', 'newest'] as const
export type StaffOrderSort = (typeof STAFF_ORDER_SORTS)[number]

/** Ngưỡng "sắp hết": tồn kho từ 1 đến 5 chiếc; "hết hàng": bằng 0 (UC15, Bảng C.1). */
export const LOW_STOCK_MAX = 5

/** stock_reason — ba lý do điều chỉnh tay (UC15 bước 4); order, order_cancel do hệ thống ghi. */
export const STOCK_REASONS = ['order', 'order_cancel', 'restock', 'stocktake', 'damage'] as const
export type StockReason = (typeof STOCK_REASONS)[number]
export const MANUAL_STOCK_REASONS = ['restock', 'stocktake', 'damage'] as const
export type ManualStockReason = (typeof MANUAL_STOCK_REASONS)[number]

export const STOCK_REASON_LABELS: Record<StockReason, string> = {
  order: 'Đặt hàng',
  order_cancel: 'Hủy đơn, hoàn kho',
  restock: 'Nhập hàng',
  stocktake: 'Kiểm kê',
  damage: 'Hư hỏng, thất lạc',
}

export const PRODUCT_STATUS_LABELS = {
  active: 'Đang kinh doanh',
  discontinued: 'Ngừng kinh doanh',
} as const
export type ProductStatus = keyof typeof PRODUCT_STATUS_LABELS

// ───────── Chu kỳ cập nhật mô hình (QT-04) ─────────

/**
 * Điều kiện đủ dữ liệu để bắt đầu chu kỳ tinh chỉnh lại: khoảng 780 đánh giá có phần người viết sửa,
 * tức 10% tập huấn luyện 7.786 bình luận (v4.10.9: QT-04 bước 2, mục 5.3.6). MH-22 hiển thị số đã
 * tích lũy so với mốc.
 */
export const RETRAIN_LABEL_TARGET = 780

export const MODEL_STATUS_LABELS = {
  candidate: 'Ứng viên',
  active: 'Đang hoạt động',
  retired: 'Ngừng dùng',
} as const
export type ModelStatus = keyof typeof MODEL_STATUS_LABELS

export const RUN_STATUS_LABELS = {
  running: 'Đang chạy',
  pending_publish: 'Chờ công bố',
  published: 'Đã công bố',
  superseded: 'Đã thay thế',
  rejected: 'Bị từ chối',
  failed: 'Thất bại',
} as const
export type RunStatus = keyof typeof RUN_STATUS_LABELS
