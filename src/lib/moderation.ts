import { ApiError, describeError, type QueueItem, type QueueReason } from '@/api'
import { ASPECT_LABELS, POLARITY_META, type Polarity } from '@/constants/aspects'
import { QUEUE_REASON_LABELS } from '@/constants/moderation'
import { formatPercent } from './format'

/** "Khen", "Chê", "Trung tính"; null là bình luận không nhắc khía cạnh đó. */
export const polarityName = (p: Polarity | null) => (p ? POLARITY_META[p].label : 'Không nhắc')

/** Một lý do vào hàng đợi, viết thành câu ngắn. */
export function reasonText(reason: QueueReason, item: Pick<QueueItem, 'labels'>): string {
  const label = item.labels.find((l) => l.aspect === reason.aspect)
  if (reason.aspect && label) {
    const name = ASPECT_LABELS[reason.aspect]
    if (reason.code === 'below_tau' && label.confidence !== null)
      return `${name}: tin cậy ${formatPercent(label.confidence)}, dưới ngưỡng`
    if (reason.code === 'author_correction' && label.author_polarity !== undefined)
      return `${name}: người viết sửa ${polarityName(label.model_polarity)} thành ${polarityName(label.author_polarity)}`
  }
  const text = QUEUE_REASON_LABELS[reason.code]
  return reason.detail ? `${text}: ${reason.detail}` : text
}

/** 409 là người khác vừa thao tác (UC17 luồng 3a): báo rồi sang mục kế tiếp. */
export const isConflict = (error: unknown) => error instanceof ApiError && error.status === 409

export function queueErrorText(error: unknown): string {
  if (error instanceof ApiError && error.code === 'ALREADY_REVIEWED')
    return 'Bình luận này vừa được chuyên viên khác xử lý xong.'
  if (isConflict(error)) return 'Chuyên viên khác vừa thao tác trên bình luận này.'
  return describeError(error).message
}
