/**
 * Dữ liệu mẫu của hàng đợi sàng lọc (MH-19). Mục về nhãn trỏ tới đánh giá có sẵn trong kho REVIEWS;
 * bình luận bị giữ là các đánh giá riêng, chưa hiện trên cửa hàng.
 */
import type { QueueEvent, QueueReason, Review } from '@/api/types'
import type { AspectCode, Polarity } from '@/constants/aspects'
import type {
  FeedbackTarget,
  ModerationStatus,
  QueueAction,
  QueueKind,
  QueueRisk,
  QueueStatus,
} from '@/constants/moderation'

export interface MockQueueItem {
  id: number
  kind: QueueKind
  status: QueueStatus
  risk: QueueRisk
  reasons: QueueReason[]
  review_id: number
  product_id: number
  /** Phần người viết sửa, với đánh giá mẫu không nằm trong db.userReviews. */
  author: { aspect: AspectCode; polarity: Polarity | null }[]
  assignee_id: number | null
  claimed_at: string | null
  resolution: {
    action: QueueAction
    target: FeedbackTarget | null
    reason: string | null
    /** Khía cạnh CSKH đã sửa khác mô hình. */
    changed: AspectCode[]
    resolver_id: number
    resolved_at: string
  } | null
  history: QueueEvent[]
  created_at: string
}

type ExtraReview = Review & { product_id: number }
const extra = (
  id: number,
  product_id: number,
  star: number,
  created_at: string | null,
  content: string,
): ExtraReview => ({
  id,
  product_id,
  star,
  content,
  created_at,
  source: created_at ? 'user' : 'visfd',
  aspects: [],
})

/** Đánh giá ngoài kho REVIEWS: bị giữ, không liên quan, hoặc về dịch vụ. */
export const EXTRA_REVIEWS: ExtraReview[] = [
  extra(501, 14, 5, '2026-11-27', 'Mua máy giá rẻ hơn liên hệ zalo 09xx xxx xxx, có trả góp 0%.'),
  extra(502, 9, 1, '2026-11-26', 'Nhân viên ăn nói xấc xược, gọi xác nhận đơn mà như quát khách.'),
  extra(503, 2, 5, null, 'abc test 123'),
  extra(504, 10, 5, '2026-11-25', 'Tốt tốt tốt tốt tốt tốt tốt tốt tốt.'),
  extra(
    505,
    11,
    4,
    '2026-11-28',
    'Săn mã giảm giá sốc tại shop khác, vào link trong trang cá nhân.',
  ),
  extra(506, 7, 1, '2026-11-24', 'Hộp móp hết, shipper quăng hàng trước cửa rồi đi.'),
  extra(507, 14, 5, '2026-11-23', 'Bấm vào đây nhận quà miễn phí, số lượng có hạn.'),
  // Về dịch vụ: hệ thống tự phân loại, hiển thị ngay ở mục riêng, không qua hàng đợi (Bảng 5.8).
  extra(508, 12, 2, '2026-11-18', 'Giao trễ hai ngày so với hẹn, gọi hỏi thì báo kẹt hàng.'),
  extra(509, 12, 5, '2026-11-12', 'Nhân viên tư vấn kỹ, trả lời tin nhắn nhanh, rất nhiệt tình.'),
  extra(510, 12, 3, '2026-11-05', 'Web hay lỗi lúc thanh toán, thử lại ba lần mới đặt được.'),
]

export const seedModeration = () =>
  new Map<number, { status: ModerationStatus; target: FeedbackTarget }>([
    [501, { status: 'held', target: 'irrelevant' }],
    [502, { status: 'held', target: 'seller' }],
    [503, { status: 'held', target: 'irrelevant' }],
    [504, { status: 'held', target: 'product' }],
    [505, { status: 'held', target: 'irrelevant' }],
    [506, { status: 'visible', target: 'shipping' }],
    [507, { status: 'rejected', target: 'irrelevant' }],
    [508, { status: 'visible', target: 'shipping' }],
    [509, { status: 'visible', target: 'seller' }],
    [510, { status: 'visible', target: 'platform' }],
  ])

const TRANG = { id: 3, name: 'Phạm Thu Trang' }
const AN = { id: 7, name: 'Võ Quốc An' }
const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString()

const created = (at: string): QueueEvent => ({
  type: 'created',
  actor: null,
  note: null,
  created_at: at,
})

export function seedQueue(): MockQueueItem[] {
  const base = (
    id: number,
    kind: QueueKind,
    risk: QueueRisk,
    review_id: number,
    product_id: number,
    created_at: string,
    reasons: QueueReason[],
  ): MockQueueItem => ({
    id,
    kind,
    risk,
    review_id,
    product_id,
    created_at,
    reasons,
    status: 'pending',
    author: [],
    assignee_id: null,
    claimed_at: null,
    resolution: null,
    history: [created(created_at)],
  })
  const claimed = (item: MockQueueItem, by: typeof TRANG, at: string): MockQueueItem => ({
    ...item,
    status: 'in_progress',
    assignee_id: by.id,
    claimed_at: at,
    history: [...item.history, { type: 'claimed', actor: by.name, note: null, created_at: at }],
  })
  const resolved = (
    item: MockQueueItem,
    by: typeof TRANG,
    claimedAt: string,
    at: string,
    result: { action: QueueAction; target?: FeedbackTarget; reason?: string },
  ): MockQueueItem => {
    const c = claimed(item, by, claimedAt)
    return {
      ...c,
      status: 'resolved',
      resolution: {
        action: result.action,
        target: result.target ?? null,
        reason: result.reason ?? null,
        changed: [],
        resolver_id: by.id,
        resolved_at: at,
      },
      history: [
        ...c.history,
        { type: 'resolved', actor: by.name, note: result.reason ?? null, created_at: at },
      ],
    }
  }

  return [
    base(1, 'label', 'high', 11, 12, '2026-11-25T03:10:00Z', [
      { code: 'below_tau', aspect: 'BATTERY' },
    ]),
    base(2, 'flagged', 'high', 501, 14, '2026-11-27T08:20:00Z', [
      { code: 'spam', detail: 'Có số điện thoại và lời mời mua hàng' },
    ]),
    base(3, 'flagged', 'high', 502, 9, '2026-11-26T02:05:00Z', [
      { code: 'offensive', detail: 'Từ ngữ nặng; đối tượng: người bán' },
    ]),
    base(4, 'flagged', 'medium', 504, 10, '2026-11-25T09:40:00Z', [
      { code: 'empty', detail: 'Lặp một từ, không có thông tin' },
    ]),
    base(5, 'irrelevant', 'low', 503, 2, '2026-11-24T04:00:00Z', [{ code: 'irrelevant' }]),
    {
      ...claimed(
        base(6, 'label', 'high', 4, 12, '2026-11-26T07:30:00Z', [
          { code: 'author_correction', aspect: 'PERFORMANCE' },
        ]),
        TRANG,
        minutesAgo(12),
      ),
      author: [{ aspect: 'PERFORMANCE', polarity: 'neutral' }],
    },
    claimed(
      base(7, 'flagged', 'high', 505, 11, '2026-11-28T05:15:00Z', [
        { code: 'spam', detail: 'Có lời mời mua ở nơi khác' },
      ]),
      AN,
      minutesAgo(6),
    ),
    resolved(
      base(8, 'flagged', 'high', 507, 14, '2026-11-23T06:00:00Z', [
        { code: 'spam', detail: 'Mời bấm liên kết nhận quà' },
      ]),
      TRANG,
      '2026-11-23T08:00:00Z',
      '2026-11-23T08:02:00Z',
      { action: 'reject', reason: 'Quảng cáo, spam' },
    ),
    resolved(
      base(9, 'flagged', 'high', 506, 7, '2026-11-24T01:30:00Z', [
        { code: 'offensive', detail: 'Từ ngữ nặng; đối tượng: vận chuyển' },
      ]),
      AN,
      '2026-11-24T03:00:00Z',
      '2026-11-24T03:06:00Z',
      { action: 'retarget', target: 'shipping', reason: 'Nhờ kiểm tra khâu giao ở khu vực này' },
    ),
    resolved(
      {
        ...base(10, 'label', 'high', 8, 12, '2026-11-22T02:00:00Z', [
          { code: 'author_correction', aspect: 'CAMERA' },
        ]),
        author: [{ aspect: 'CAMERA', polarity: 'positive' }],
      },
      TRANG,
      '2026-11-22T04:00:00Z',
      '2026-11-22T04:05:00Z',
      { action: 'approve' },
    ),
  ]
}
