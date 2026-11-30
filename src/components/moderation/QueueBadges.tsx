import {
  QUEUE_RISK_LABELS,
  QUEUE_STATUS_LABELS,
  type QueueRisk,
  type QueueStatus,
} from '@/constants/moderation'

const STATUS_TONE: Record<QueueStatus, string> = {
  pending: 'bg-warn-bg text-warn-fg',
  in_progress: 'bg-primary-tint text-primary-strong',
  resolved: 'bg-pos-bg text-pos-fg',
}
const RISK_TONE: Record<QueueRisk, string> = {
  high: 'bg-neg-bg text-neg-fg',
  medium: 'bg-warn-bg text-warn-fg',
  low: 'bg-neu-bg text-neu-fg',
}
const CLASS = 'rounded-md px-2 py-0.5 text-xs font-bold whitespace-nowrap'

export function QueueStatusBadge({ status }: { status: QueueStatus }) {
  return <span className={`${CLASS} ${STATUS_TONE[status]}`}>{QUEUE_STATUS_LABELS[status]}</span>
}

export function QueueRiskBadge({ risk }: { risk: QueueRisk }) {
  return <span className={`${CLASS} ${RISK_TONE[risk]}`}>{QUEUE_RISK_LABELS[risk]}</span>
}
