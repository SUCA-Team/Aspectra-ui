/** Nghiệp vụ hàng đợi sàng lọc của mock (UC17): nguồn đánh giá, nhãn có hiệu lực, dựng phản hồi. */
import type {
  QueueItem,
  QueueItemDetail,
  QueueLabel,
  QueueReason,
  Review,
  ReviewAspectLabel,
} from '@/api/types'
import { ASPECT_CODES, type AspectCode, type Polarity } from '@/constants/aspects'
import type { FeedbackTarget, ModerationStatus, QueueKind, QueueRisk } from '@/constants/moderation'
import { REVIEWS } from './data/catalog'
import { EXTRA_REVIEWS, type MockQueueItem } from './data/queue'
import type { MockUser } from './data/users'
import { db, nextId, nowIso } from './db'

/** Người giữ để quá thời hạn này thì chuyên viên khác nhận thay được (nhóm chốt 1 tiếng, BS-43). */
export const CLAIM_TTL_MINUTES = 60

export type SourceReview = Review & { product_id: number | null; order_item_id: number | null }

/** Mọi đánh giá, nhãn gốc của mô hình. REVIEWS là kho mẫu dùng chung nên không gắn sản phẩm. */
export function allReviews(): SourceReview[] {
  return [
    ...db.userReviews.map((r) => ({
      id: r.id,
      star: r.star,
      content: r.content,
      source: 'user' as const,
      created_at: r.created_at,
      aspects: r.aspects as ReviewAspectLabel[],
      product_id: r.product_id,
      order_item_id: r.order_item_id,
    })),
    ...EXTRA_REVIEWS.map((r) => ({ ...r, order_item_id: null })),
    ...REVIEWS.map((r) => ({ ...r, product_id: null, order_item_id: null })),
  ]
}

export const moderationOf = (reviewId: number) =>
  db.moderation.get(reviewId) ?? {
    status: 'visible' as ModerationStatus,
    target: 'product' as FeedbackTarget,
  }

/** Đánh giá đang hiển thị, nhãn CSKH đã chốt thay cho nhãn của mô hình. */
export const visibleReviews = () =>
  allReviews()
    .filter((r) => moderationOf(r.id).status === 'visible')
    .map((r) => ({
      ...r,
      aspects: db.settledLabels.get(r.id) ?? r.aspects,
      feedback_target: moderationOf(r.id).target,
    }))

/** Phần người viết sửa: của đánh giá thật, hoặc của dữ liệu mẫu. */
function authorEdits(item: MockQueueItem): Map<AspectCode, Polarity | null> {
  const written = db.userReviews.find((r) => r.id === item.review_id)?.feedback
  if (written) {
    return new Map(
      written.filter((f) => f.differs_from_model).map((f) => [f.aspect_code, f.polarity]),
    )
  }
  return new Map(item.author.map((a) => [a.aspect, a.polarity]))
}

export function labelsOf(item: MockQueueItem): QueueLabel[] {
  const review = allReviews().find((r) => r.id === item.review_id)!
  const author = authorEdits(item)
  const settled = db.settledLabels.get(item.review_id)
  return ASPECT_CODES.flatMap((aspect) => {
    const model = review.aspects.find((a) => a.aspect === aspect)
    if (!model && !author.has(aspect)) return []
    const asked = item.reasons.some((r) => r.aspect === aspect)
    const changed = item.resolution?.changed.includes(aspect)
    const label: QueueLabel = {
      aspect,
      model_polarity: model?.polarity ?? null,
      confidence: model?.confidence ?? null,
      below_tau: Boolean(model?.below_tau),
      polarity: settled
        ? (settled.find((a) => a.aspect === aspect)?.polarity ?? null)
        : (model?.polarity ?? null),
      review_status: changed
        ? 'corrected'
        : asked
          ? item.resolution && item.resolution.action !== 'reject'
            ? 'confirmed'
            : 'pending'
          : null,
    }
    return [author.has(aspect) ? { ...label, author_polarity: author.get(aspect)! } : label]
  })
}

const person = (id: number) => ({
  id,
  full_name: db.users.find((u) => u.id === id)?.full_name ?? 'Nhân viên',
})

export const claimExpired = (item: MockQueueItem) =>
  item.claimed_at !== null && Date.now() - Date.parse(item.claimed_at) > CLAIM_TTL_MINUTES * 60_000

export function queueView(item: MockQueueItem, user: MockUser): QueueItem {
  const review = allReviews().find((r) => r.id === item.review_id)!
  const product = db.products.find((p) => p.id === item.product_id)!
  const { status, target } = moderationOf(item.review_id)
  const mine = item.status === 'in_progress' && item.assignee_id === user.id
  return {
    id: item.id,
    kind: item.kind,
    status: item.status,
    risk: item.risk,
    reasons: item.reasons,
    review: {
      id: review.id,
      star: review.star,
      content: review.content,
      source: review.source,
      created_at: review.created_at,
      product: { id: product.id, name: product.name },
      has_order: db.orders.some((o) => o.items.some((i) => i.id === review.order_item_id)),
      moderation_status: status,
      feedback_target: target,
    },
    labels: labelsOf(item),
    assignee: item.assignee_id === null ? null : person(item.assignee_id),
    claimed_at: item.claimed_at,
    is_mine: mine,
    can_claim:
      item.status === 'pending' || (item.status === 'in_progress' && !mine && claimExpired(item)),
    resolution: item.resolution && {
      action: item.resolution.action,
      target: item.resolution.target,
      reason: item.resolution.reason,
      changed_labels: item.resolution.changed.length,
      resolver: person(item.resolution.resolver_id),
      resolved_at: item.resolution.resolved_at,
    },
    created_at: item.created_at,
    updated_at: item.history.at(-1)!.created_at,
  }
}

export const queueDetail = (item: MockQueueItem, user: MockUser): QueueItemDetail => ({
  ...queueView(item, user),
  history: item.history,
})

/** Mục mới nhất của một đánh giá, cho MH-18. */
export function queueRefOf(reviewId: number) {
  const item = db.queue.filter((q) => q.review_id === reviewId).at(-1)
  return item ? { id: item.id, status: item.status } : null
}

/** Rủi ro minh họa: gắn cờ nặng và người viết sửa nhãn là cao; nhãn rất thiếu chắc chắn là cao. */
function riskOf(kind: QueueKind, reasons: QueueReason[], review: SourceReview): QueueRisk {
  if (kind === 'irrelevant') return 'low'
  if (reasons.some((r) => ['spam', 'offensive', 'author_correction'].includes(r.code)))
    return 'high'
  const doubtful = reasons.some(
    (r) =>
      r.code === 'below_tau' &&
      (review.aspects.find((a) => a.aspect === r.aspect)?.confidence ?? 1) < 0.6,
  )
  return doubtful ? 'high' : 'medium'
}

/** Thêm vào hàng đợi; đã có mục chưa xong thì gộp lý do vào mục đó. */
export function enqueue(
  review: SourceReview,
  productId: number,
  kind: QueueKind,
  reasons: QueueReason[],
  actor: string | null,
): MockQueueItem | null {
  const existing = db.queue.find((q) => q.review_id === review.id && q.status !== 'resolved')
  if (existing) {
    for (const r of reasons) {
      if (!existing.reasons.some((x) => x.code === r.code && x.aspect === r.aspect))
        existing.reasons.push(r)
    }
    existing.risk = riskOf(existing.kind, existing.reasons, review)
    return existing
  }
  // Mỗi nhãn chỉ rà soát một lần.
  if (db.queue.some((q) => q.review_id === review.id)) return null
  const at = nowIso()
  const item: MockQueueItem = {
    id: nextId('queue'),
    kind,
    status: 'pending',
    risk: riskOf(kind, reasons, review),
    reasons,
    review_id: review.id,
    product_id: productId,
    author: [],
    assignee_id: null,
    claimed_at: null,
    resolution: null,
    history: [
      {
        type: 'created',
        actor,
        note: reasons.find((r) => r.code === 'manual')?.detail ?? null,
        created_at: at,
      },
    ],
    created_at: at,
  }
  db.queue.push(item)
  return item
}
