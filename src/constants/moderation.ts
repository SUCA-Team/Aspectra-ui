/**
 * Hàng đợi sàng lọc bình luận (UC17, QT-02 bước 8). Kiểu liệt kê theo Bảng 5.44; ba trạng thái xử lý
 * và mức rủi ro chưa có trong báo cáo (đề xuất BS-43).
 *
 *   pending ──nhận──▶ in_progress ──duyệt · sửa · chuyển · từ chối──▶ resolved
 *      ▲───────────trả lại──────┘
 *
 * Chỉ người đang giữ mục mới xử lý hoặc trả lại được. Mục đã xử lý là trạng thái cuối: mỗi nhãn chỉ
 * rà soát một lần (Bảng B.7).
 */
import type { Polarity } from './aspects'

export const QUEUE_STATUSES = ['pending', 'in_progress', 'resolved'] as const
export type QueueStatus = (typeof QUEUE_STATUSES)[number]
export const QUEUE_STATUS_LABELS: Record<QueueStatus, string> = {
  pending: 'Cần xử lý',
  in_progress: 'Đang xử lý',
  resolved: 'Đã xử lý',
}

/** Ba nhóm của MH-19 (tham số kind ở Bảng C.1). */
export const QUEUE_KINDS = ['label', 'flagged', 'irrelevant'] as const
export type QueueKind = (typeof QUEUE_KINDS)[number]
export const QUEUE_KIND_LABELS: Record<QueueKind, string> = {
  label: 'Nhãn chờ xác nhận',
  flagged: 'Nội dung bị gắn cờ',
  irrelevant: 'Không liên quan',
}

/** Thấp → cao, dùng để xếp thứ tự. */
export const QUEUE_RISKS = ['low', 'medium', 'high'] as const
export type QueueRisk = (typeof QUEUE_RISKS)[number]
export const QUEUE_RISK_LABELS: Record<QueueRisk, string> = {
  high: 'Rủi ro cao',
  medium: 'Rủi ro vừa',
  low: 'Rủi ro thấp',
}

/**
 * Vì sao bình luận vào hàng đợi: hai nguồn rà soát nhãn (label_review_source), luật kiểm duyệt và
 * phân loại đối tượng (UC-A3), hoặc nhân viên chuyển tay từ MH-18 (UC16 bước 4).
 */
export const QUEUE_REASONS = [
  'below_tau',
  'author_correction',
  'spam',
  'offensive',
  'duplicate',
  'empty',
  'irrelevant',
  'manual',
] as const
export type QueueReasonCode = (typeof QUEUE_REASONS)[number]
export const QUEUE_REASON_LABELS: Record<QueueReasonCode, string> = {
  below_tau: 'Nhãn dưới ngưỡng tin cậy',
  author_correction: 'Người viết đã sửa nhãn',
  spam: 'Nghi quảng cáo, spam',
  offensive: 'Ngôn từ không phù hợp',
  duplicate: 'Nghi trùng lặp',
  empty: 'Nội dung rỗng',
  irrelevant: 'Không liên quan tới trải nghiệm',
  manual: 'Nhân viên chuyển tới',
}

/** Bốn thao tác của UC17 bước 3 (tham số action ở Bảng C.1). */
export const QUEUE_ACTIONS = ['approve', 'correct', 'retarget', 'reject'] as const
export type QueueAction = (typeof QUEUE_ACTIONS)[number]
export const QUEUE_ACTION_LABELS: Record<QueueAction, string> = {
  approve: 'Duyệt',
  correct: 'Sửa nhãn rồi duyệt',
  retarget: 'Đổi đối tượng, chuyển bộ phận',
  reject: 'Từ chối',
}

/** Lý do từ chối theo board; người dùng ghi thêm được lý do khác. */
export const REJECT_REASONS = [
  'Quảng cáo, spam',
  'Ngôn từ không phù hợp',
  'Trùng lặp',
  'Không liên quan tới trải nghiệm',
] as const

/** label_review_status (Bảng 5.44). */
export type LabelReviewStatus = 'pending' | 'confirmed' | 'corrected'

/** moderation_status (Bảng 5.44): hiển thị, bị giữ chờ duyệt, bị từ chối. */
export type ModerationStatus = 'visible' | 'held' | 'rejected'
export const MODERATION_STATUS_LABELS: Record<ModerationStatus, string> = {
  visible: 'Đang hiển thị',
  held: 'Đang bị giữ, chưa hiển thị',
  rejected: 'Không hiển thị',
}

/** feedback_target (Bảng 5.7, 5.44) và ba hành động sau phân loại (Bảng 5.8). */
export const FEEDBACK_TARGETS = ['product', 'seller', 'shipping', 'platform', 'irrelevant'] as const
export type FeedbackTarget = (typeof FEEDBACK_TARGETS)[number]
export const FEEDBACK_TARGET_LABELS: Record<FeedbackTarget, string> = {
  product: 'Sản phẩm',
  seller: 'Người bán',
  shipping: 'Vận chuyển',
  platform: 'Nền tảng',
  irrelevant: 'Không liên quan',
}
/** Phản hồi dịch vụ (Bảng 5.8, hành động B): mục riêng trên MH-02, không tính vào điểm sản phẩm. */
export const SERVICE_TARGETS = ['seller', 'shipping', 'platform'] as const
export type ServiceTarget = (typeof SERVICE_TARGETS)[number]
/** Tên gọi với người mua, dễ hiểu hơn nhãn nội bộ của Bảng 5.7. */
export const SERVICE_TARGET_NAMES: Record<ServiceTarget, string> = {
  seller: 'Nhân viên tư vấn',
  shipping: 'Giao hàng, đóng gói',
  platform: 'Website, thanh toán',
}
export const isServiceTarget = (t: FeedbackTarget | undefined): t is ServiceTarget =>
  (SERVICE_TARGETS as readonly (FeedbackTarget | undefined)[]).includes(t)

const SERVICE_EFFECT =
  'Hiện ở phản hồi dịch vụ, không tính vào điểm sản phẩm, chuyển bộ phận phụ trách.'
export const FEEDBACK_TARGET_EFFECTS: Record<FeedbackTarget, string> = {
  product: 'Hiện trên trang sản phẩm; nhãn đạt ngưỡng được tính vào điểm ở lượt phân tích kế tiếp.',
  seller: SERVICE_EFFECT,
  shipping: SERVICE_EFFECT,
  platform: SERVICE_EFFECT,
  irrelevant: 'Không hiển thị và không tính vào điểm.',
}

/** Chọn lại cực của một nhãn; null là bình luận không nhắc khía cạnh này. */
export const LABEL_CHOICES: readonly (Polarity | null)[] = ['positive', 'neutral', 'negative', null]
