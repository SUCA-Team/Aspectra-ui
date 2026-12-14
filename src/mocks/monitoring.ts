/**
 * Chỉ số theo dõi giả lập cho GET /admin/models/{id}/monitoring (Bảng 5.55), theo đúng quy ước
 * của backend (app/batch/monitor.py): threshold là cận trên, chỉ số hai phía bật cờ ngoài khoảng
 * 2 × nền − threshold đến threshold; dưới cỡ mẫu tối thiểu hoặc chưa có nền thì threshold = null.
 *
 * Giá trị sinh theo mã lượt nên cố định giữa các lần chạy. Lượt công bố ban đầu khớp số vận hành
 * của v1.0 (ops). Chuỗi có đủ các trạng thái để trình diễn: lượt 08/11 tỉ lệ từ ngoài từ vựng bật
 * cờ, hai ngày ít đánh giá chưa đủ mẫu cho PSI, ngày 12/11 tiến trình khởi động lại nên độ trễ chưa
 * đủ mẫu, bốn lượt đầu chưa có nền cho tỉ lệ người viết sửa.
 */
import type { MonitorMetric } from '@/api/types'
import type { MonitoringPointWire } from '@/api/wire'
import { METRIC_INFO } from '@/constants/monitoring'
import { BASE_RUN_ID, type MockRun } from './db'

const BELOW_TAU = { baseline: 0.2273, band: 0.05 }
const PSI_THRESHOLD = 0.25
const OOV = { baseline: 0.0174, factor: 1.5 }
const MEAN_LENGTH = { baseline: 36.7, rel: 0.3 }
const LATENCY = { baseline: 121.5, threshold: 150 }
const AUTHOR_DELTA = 0.05

/** Số giả ngẫu nhiên trong [0, 1) theo (mã lượt, kênh), cố định giữa các lần chạy. */
function noise(runId: number, channel: number) {
  let x = Math.imul(runId ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(channel + 1, 0xc2b2ae35)
  x ^= x >>> 15
  x = Math.imul(x, 0x2c1b3c6d)
  x ^= x >>> 12
  return (x >>> 0) / 2 ** 32
}
const around = (center: number, spread: number, runId: number, channel: number) =>
  center + (noise(runId, channel) * 2 - 1) * spread

/** Những lượt có điểm đặc biệt, theo mã lượt (lượt #14 chạy ngày 21/10). */
const OOV_SPIKE_RUN = 32 // 08/11: máy mới ra, nhiều tên gọi và từ lóng mới
const QUIET_RUNS = new Set([20, 41]) // 27/10 và 17/11: ít đánh giá, PSI chưa đủ mẫu
const RESTART_RUN = 36 // 12/11: tiến trình khởi động lại, độ trễ chưa đủ mẫu

interface Row {
  metric: MonitorMetric
  value: number
  baseline: number | null
  threshold: number | null
  sample: number
  flagged: boolean
}

function upper(
  metric: MonitorMetric,
  value: number,
  sample: number,
  baseline: number | null,
  threshold: number | null,
  inclusive = false,
): Row {
  if (threshold === null || sample < METRIC_INFO[metric].minSample)
    return { metric, value, baseline, threshold: null, sample, flagged: false }
  return {
    metric,
    value,
    baseline,
    threshold,
    sample,
    flagged: inclusive ? value >= threshold : value > threshold,
  }
}

function band(
  metric: MonitorMetric,
  value: number,
  sample: number,
  baseline: number,
  half: number,
): Row {
  if (sample < METRIC_INFO[metric].minSample)
    return { metric, value, baseline, threshold: null, sample, flagged: false }
  return {
    metric,
    value,
    baseline,
    threshold: baseline + half,
    sample,
    flagged: Math.abs(value - baseline) > half,
  }
}

function rowsFor(run: MockRun, authorBaseline: number | null): Row[] {
  const id = run.id
  const base = id === BASE_RUN_ID
  const reviews = QUIET_RUNS.has(id)
    ? Math.round(around(430, 30, id, 1))
    : Math.round(around(640, 90, id, 1))
  const aspects = Math.round(reviews * around(1.9, 0.15, id, 2))
  const words = reviews * 31
  const calls = id === RESTART_RUN ? 37 : Math.round(around(260, 120, id, 3))

  const author = base ? 0.06 : around(0.052, 0.009, id, 4)
  const belowTau = base ? 0.21 : around(0.218, 0.014, id, 5)
  const psi = id === OOV_SPIKE_RUN ? 0.138 : around(0.055, 0.03, id, 6)
  const oov = id === OOV_SPIKE_RUN ? 0.0291 : OOV.baseline * around(1.12, 0.1, id, 7)
  const length = around(MEAN_LENGTH.baseline, 3.2, id, 8)
  const latency = base ? LATENCY.baseline : around(123, 8, id, 9)

  return [
    upper(
      'author_correction_rate',
      author,
      aspects,
      authorBaseline,
      authorBaseline === null ? null : authorBaseline + AUTHOR_DELTA,
      true,
    ),
    band('below_tau_rate', belowTau, aspects, BELOW_TAU.baseline, BELOW_TAU.band),
    upper('prediction_psi', psi, reviews, null, PSI_THRESHOLD),
    upper('oov_rate', oov, words, OOV.baseline, OOV.baseline * OOV.factor),
    band(
      'mean_length',
      length,
      reviews,
      MEAN_LENGTH.baseline,
      MEAN_LENGTH.baseline * MEAN_LENGTH.rel,
    ),
    upper('latency_p95_ms', latency, calls, LATENCY.baseline, LATENCY.threshold),
  ]
}

const round = (v: number) => Math.round(v * 10_000) / 10_000

/**
 * Lượt chỉ gồm đánh giá mới đã chạy xong của phiên bản, lượt cũ trước. Nền của tỉ lệ người viết sửa
 * là trung bình bốn lượt theo lịch đầu tiên đủ mẫu; chưa đủ bốn lượt thì chưa có ngưỡng.
 */
export function monitoringFor(modelId: number, runs: readonly MockRun[]): MonitoringPointWire[] {
  const done = runs
    .filter(
      (r) => r.model_id === modelId && !r.full_rerun && r.finished_at && r.status !== 'failed',
    )
    .sort((a, b) => a.id - b.id)
  const firstAuthor: number[] = []
  let authorBaseline: number | null = null
  const out: MonitoringPointWire[] = []
  for (const run of done) {
    for (const row of rowsFor(run, authorBaseline)) {
      out.push({
        run_id: run.id,
        run_started_at: run.started_at,
        metric_code: row.metric,
        value: round(row.value),
        baseline: row.baseline === null ? null : round(row.baseline),
        threshold: row.threshold === null ? null : round(row.threshold),
        sample_size: row.sample,
        flagged: row.flagged,
      })
      if (row.metric === 'author_correction_rate' && authorBaseline === null && row.sample >= 200) {
        firstAuthor.push(row.value)
        if (firstAuthor.length === 4) authorBaseline = firstAuthor.reduce((s, v) => s + v, 0) / 4
      }
    }
  }
  return out
}
