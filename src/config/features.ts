/**
 * Cờ tính năng Giai đoạn 2 (báo cáo Bảng 4.6: C5, C7, A3, B3, B4, B5, S3, S4).
 * Khi false: ẩn mọi đường dẫn / nút dẫn tới tính năng đó trên giao diện; route placeholder vẫn
 * còn để dev. Bật lên khi bắt đầu hiện thực Giai đoạn 2.
 */
export const PHASE2 = {
  /** C7, B5 — MH-14 gửi yêu cầu hỗ trợ, MH-20 xử lý yêu cầu. */
  support: false,
  /**
   * B3, A3 — MH-19 hàng đợi sàng lọc, nút chuyển vào hàng đợi trên MH-18 và mục phản hồi dịch vụ
   * trên MH-02 (BS-43, BS-44). Đã hiện thực 30/11; backend chưa có thì tắt.
   */
  moderation: true,
  /** B4, S3 — cảnh báo bất thường và kết xuất trên MH-15. */
  dashboardAlerts: false,
  /** C5, UC05 — so sánh sản phẩm: nút trên thẻ và MH-02, trang /compare. Đã hiện thực 01/12. */
  compare: true,
  /** S4 — xin đồng ý lưu tiêu chí ưu tiên trên MH-03. */
  savePreferences: false,
  /**
   * Biểu mẫu gửi email ở trang Liên hệ (MH-26, `POST /contact`, BE-26). Nhóm chốt 02/12 không làm ở
   * Giai đoạn 1: trang chỉ hiện đường dây nóng, Zalo, email.
   */
  contactForm: false,
} as const
