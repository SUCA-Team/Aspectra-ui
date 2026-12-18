import { env } from './env'

/**
 * Backend thật (Aspectra-core) đã có những phần nào. Mã BE-xx khớp `DOI_CHIEU_BACKEND.md` của repo
 * Aspectra-ui-context.
 *
 * Dữ liệu giả (MSW) làm đủ mọi phần theo hợp đồng frontend đề xuất, nên chạy mock thì mọi cờ đều
 * bật. Nối backend thật thì phần chưa có tự ẩn khỏi giao diện (nút, mục điều hướng, trang), để
 * không gửi yêu cầu sai hay gặp lỗi 404. Backend làm xong mã nào thì đổi `false` ở dòng đó thành
 * `true`.
 *
 * Phần backend đã có (danh mục, gợi ý, phân tích tức thời, tài khoản, giỏ hàng, đặt cả giỏ, thanh
 * toán, đơn của tôi, quản lý tài khoản, lượt chạy, lịch chạy) không cần cờ.
 *
 * Từ 18/12/2026 backend có đủ Giai đoạn 1 (Aspectra-core `9988e3f`): mọi cờ Giai đoạn 1 bật. Ba cờ
 * còn tắt là phần Giai đoạn 2 backend chưa làm (liên hệ, hàng đợi sàng lọc, phản hồi dịch vụ).
 */
const REAL_BACKEND = {
  /** BE-01: `POST /orders` nhận `items` — Mua ngay, Đặt lại đơn. Chưa có thì backend đặt cả giỏ. */
  directOrder: true,
  /** BE-17: viết đánh giá, xác nhận khía cạnh (UC10, MH-11). */
  writeReview: true,
  /** BE-16: khu bán hàng (UC28, MH-12, MH-13). */
  salesOrders: true,
  /** BE-29: đánh dấu đã hoàn tiền (MH-13). */
  refund: true,
  /** BE-21: bảng điều khiển phản hồi (UC12, MH-15). */
  dashboard: true,
  /** BE-14, BE-18: sản phẩm và tồn kho (UC15, MH-16, MH-17). */
  productAdmin: true,
  /** BE-19, BE-20: tra cứu đánh giá (UC16, MH-18). */
  reviewSearch: true,
  /** BE-22: nhật ký thao tác ở MH-21. */
  auditLogs: true,
  /** BE-23 → BE-25: phiên bản mô hình, duyệt mô hình (UC20, UC22, MH-22, điểm duyệt 1 ở MH-23). */
  models: true,
  /** BE-12: `sort_by`, `order` của danh sách nhân viên (bấm tiêu đề cột để sắp xếp). */
  columnSort: true,
  /** BE-26: gửi email ở trang Liên hệ. */
  contact: false,
  /** BE-27: hàng đợi sàng lọc MH-19 và nút chuyển vào hàng đợi ở MH-18. */
  moderation: false,
  /** BE-27: tham số `target` của danh sách đánh giá (mục phản hồi dịch vụ ở MH-02). */
  serviceFeedback: false,
}

export type BackendFeature = keyof typeof REAL_BACKEND

export const BACKEND: Record<BackendFeature, boolean> = env.mocks
  ? (Object.fromEntries(Object.keys(REAL_BACKEND).map((k) => [k, true])) as Record<
      BackendFeature,
      boolean
    >)
  : REAL_BACKEND
