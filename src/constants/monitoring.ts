/**
 * Chỉ số theo dõi mô hình khi vận hành (báo cáo mục 5.3.6, Bảng 5.55). Backend tính sau mỗi lượt
 * batch và ghi vào bảng run_metrics; MH-22 vẽ theo thời gian (UC20 bước 2).
 *
 * Quy ước của backend (Aspectra-core, app/batch/monitor.py):
 * - `threshold` luôn là cận trên. Hai chỉ số xét cả hai phía (tỉ lệ nhãn dưới τ, độ dài trung bình)
 *   bật cờ khi ra ngoài khoảng 2 × nền − threshold đến threshold.
 * - Dưới cỡ mẫu tối thiểu, hoặc chưa có nền, dòng vẫn được ghi với threshold = null, flagged = false.
 * - Cờ xét riêng từng lượt; điều kiện "hai lượt liên tiếp" của QT-04 (chỉ số có nhãn) đọc từ chuỗi
 *   lượt khi hiển thị.
 */
import type { MonitoringPoint, MonitorMetric } from '@/api/types'

export const MONITOR_METRICS = [
  'author_correction_rate',
  'label_review_correction_rate',
  'below_tau_rate',
  'prediction_psi',
  'oov_rate',
  'mean_length',
  'latency_p95_ms',
] as const satisfies readonly MonitorMetric[]

interface MetricInfo {
  /** Tên trong Bảng 5.55. */
  label: string
  /** Chỉ số có nhãn (từ phần người viết hoặc CSKH sửa): cờ phải bật hai lượt liên tiếp (QT-04). */
  labelled: boolean
  twoSided: boolean
  /** Cỡ mẫu tối thiểu để được xét bật cờ, và đơn vị của sample_size. */
  minSample: number
  sampleUnit: string
  /** Mô tả ngưỡng khi lượt có ngưỡng. */
  rule: string
  format: (v: number) => string
}

const comma = (s: string) => s.replace('.', ',')
const percent = (digits: number) => (v: number) => `${comma((v * 100).toFixed(digits))}%`

export const METRIC_INFO: Record<MonitorMetric, MetricInfo> = {
  author_correction_rate: {
    label: 'Tỉ lệ khía cạnh người viết sửa',
    labelled: true,
    twoSided: false,
    minSample: 200,
    sampleUnit: 'khía cạnh',
    rule: 'Cao hơn nền từ 5 điểm phần trăm ở hai lượt liên tiếp',
    format: percent(1),
  },
  label_review_correction_rate: {
    label: 'Tỉ lệ nhãn bị CSKH sửa',
    labelled: true,
    twoSided: false,
    minSample: 200,
    sampleUnit: 'nhãn',
    rule: 'Cao hơn nền từ 5 điểm phần trăm ở hai lượt liên tiếp',
    format: percent(1),
  },
  below_tau_rate: {
    label: 'Tỉ lệ nhãn dưới τ',
    labelled: false,
    twoSided: true,
    minSample: 200,
    sampleUnit: 'khía cạnh',
    rule: 'Ngoài khoảng mục tiêu',
    format: percent(2),
  },
  prediction_psi: {
    label: 'PSI của phân phối dự đoán',
    labelled: false,
    twoSided: false,
    minSample: 500,
    sampleUnit: 'đánh giá',
    rule: 'Lớn hơn ngưỡng; từ 0,10 đến 0,25 chỉ ghi nhận',
    format: (v) => comma(v.toFixed(3)),
  },
  oov_rate: {
    label: 'Tỉ lệ từ ngoài từ vựng',
    labelled: false,
    twoSided: false,
    minSample: 200,
    sampleUnit: 'từ',
    rule: 'Gấp 1,5 lần nền',
    format: percent(2),
  },
  mean_length: {
    label: 'Độ dài trung bình',
    labelled: false,
    twoSided: true,
    minSample: 200,
    sampleUnit: 'đánh giá',
    rule: 'Lệch quá 30% so với nền',
    format: (v) => `${comma(v.toFixed(1))} âm tiết`,
  },
  latency_p95_ms: {
    label: 'Độ trễ P95 của phân tích tức thời',
    labelled: false,
    twoSided: false,
    minSample: 100,
    sampleUnit: 'lần gọi',
    rule: 'Lớn hơn ngưỡng (NF-03)',
    format: (v) => `${comma(v.toFixed(1))} ms`,
  },
}

/**
 * Trạng thái của một lượt: bật cờ, trong ngưỡng, chưa đủ mẫu (giao diện ghi "chưa đủ mẫu", Bảng
 * 5.55), hoặc đủ mẫu nhưng chưa có nền (tỉ lệ người viết sửa cần bốn lượt đầu; PSI cần phân phối
 * mốc của phiên bản).
 */
export type PointState = 'flagged' | 'ok' | 'small_sample' | 'no_baseline'

export const POINT_STATE_LABELS: Record<PointState, string> = {
  flagged: 'Bật cờ',
  ok: 'Trong ngưỡng',
  small_sample: 'Chưa đủ mẫu',
  no_baseline: 'Chưa có nền',
}

export function pointState(metric: MonitorMetric, p: MonitoringPoint): PointState {
  if (p.flagged) return 'flagged'
  if (p.sample_size < METRIC_INFO[metric].minSample) return 'small_sample'
  if (p.threshold === null) return 'no_baseline'
  return 'ok'
}

/** Cận dưới của chỉ số hai phía; null với chỉ số một phía hoặc lượt chưa có ngưỡng. */
export function lowerBound(metric: MonitorMetric, p: MonitoringPoint): number | null {
  if (!METRIC_INFO[metric].twoSided || p.baseline === null || p.threshold === null) return null
  return 2 * p.baseline - p.threshold
}

/** Chỉ số có nhãn bật cờ ở hai lượt gần nhất liên tiếp: một tình huống mở chu kỳ QT-04. */
export function flaggedTwiceInRow(points: readonly MonitoringPoint[]): boolean {
  return points.length >= 2 && points.at(-1)!.flagged && points.at(-2)!.flagged
}
