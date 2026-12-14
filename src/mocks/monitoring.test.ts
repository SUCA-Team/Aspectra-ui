/** Dữ liệu giả của chỉ số theo dõi phải đúng quy ước backend, để giao diện được thử như thật. */
import { describe, expect, it } from 'vitest'
import { lowerBound, METRIC_INFO } from '@/constants/monitoring'
import { BASE_RUN_ID, db } from './db'
import { monitoringFor } from './monitoring'

describe('Chỉ số theo dõi giả lập', () => {
  const points = monitoringFor(2, db.runs)
  const at = (run: number, metric: string) =>
    points.find((p) => p.run_id === run && p.metric_code === metric)!

  it('mỗi lượt theo lịch có sáu chỉ số Giai đoạn 1; lượt chạy lại toàn bộ không tính', () => {
    expect(new Set(points.map((p) => p.run_id)).size).toBe(34)
    expect(points.some((p) => p.run_id === 13)).toBe(false)
    expect(points.some((p) => p.metric_code === 'label_review_correction_rate')).toBe(false)
    expect(points.length).toBe(34 * 6)
  })

  it('cờ khớp ngưỡng: một phía so với cận trên, hai phía so với cả hai cận; không ngưỡng thì không cờ', () => {
    for (const p of points) {
      const info = METRIC_INFO[p.metric_code]
      if (p.threshold === null) {
        expect(p.flagged).toBe(false)
        continue
      }
      expect(p.sample_size).toBeGreaterThanOrEqual(info.minSample)
      const point = { ...p, baseline: p.baseline ?? null }
      const lower = lowerBound(p.metric_code, point)
      const out =
        lower !== null
          ? p.value < lower || p.value > p.threshold
          : info.labelled
            ? p.value >= p.threshold
            : p.value > p.threshold
      expect(p.flagged, `${p.metric_code} #${p.run_id}`).toBe(out)
    }
  })

  it('lượt công bố ban đầu khớp số vận hành của v1.0; có đủ các trạng thái để trình diễn', () => {
    const ops = db.models.find((m) => m.status === 'active')!.ops!
    expect(at(BASE_RUN_ID, 'latency_p95_ms').value).toBe(ops.analyze_latency_p95_ms)
    expect(at(BASE_RUN_ID, 'below_tau_rate').value).toBe(ops.below_tau_ratio)
    expect(at(BASE_RUN_ID, 'author_correction_rate').value).toBe(ops.author_correction_ratio)
    // Bốn lượt đầu chưa có nền cho tỉ lệ người viết sửa, lượt thứ năm có.
    expect([14, 15, 16, 17].map((r) => at(r, 'author_correction_rate').threshold)).toEqual([
      null,
      null,
      null,
      null,
    ])
    expect(at(18, 'author_correction_rate').threshold).not.toBeNull()
    expect(at(32, 'oov_rate').flagged).toBe(true)
    expect(at(20, 'prediction_psi').threshold).toBeNull()
    expect(at(36, 'latency_p95_ms').threshold).toBeNull()
    expect(points.filter((p) => p.flagged).map((p) => `${p.metric_code} #${p.run_id}`)).toEqual([
      'oov_rate #32',
    ])
  })
})
