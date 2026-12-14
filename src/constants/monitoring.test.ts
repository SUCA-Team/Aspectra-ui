/** Cách đọc một dòng run_metrics theo quy ước của backend (Bảng 5.55, app/batch/monitor.py). */
import { describe, expect, it } from 'vitest'
import type { MonitoringPoint } from '@/api/types'
import { flaggedTwiceInRow, lowerBound, pointState } from './monitoring'

const p = (over: Partial<MonitoringPoint>): MonitoringPoint => ({
  run_id: 1,
  run_started_at: '2026-11-23T02:00:00Z',
  value: 0.2,
  baseline: 0.2273,
  threshold: 0.2773,
  sample_size: 800,
  flagged: false,
  ...over,
})

describe('Chỉ số theo dõi mô hình', () => {
  it('trạng thái: bật cờ, chưa đủ mẫu (dưới cỡ tối thiểu riêng của chỉ số), chưa có nền, trong ngưỡng', () => {
    expect(pointState('below_tau_rate', p({ flagged: true }))).toBe('flagged')
    expect(pointState('below_tau_rate', p({ sample_size: 199, threshold: null }))).toBe(
      'small_sample',
    )
    // PSI cần 500 đánh giá, độ trễ cần 100 lần gọi.
    expect(pointState('prediction_psi', p({ sample_size: 499, threshold: null }))).toBe(
      'small_sample',
    )
    expect(pointState('latency_p95_ms', p({ sample_size: 100, value: 120, threshold: 150 }))).toBe(
      'ok',
    )
    // Đủ mẫu nhưng chưa có ngưỡng: tỉ lệ người viết sửa trước bốn lượt đầu.
    expect(
      pointState(
        'author_correction_rate',
        p({ baseline: null, threshold: null, sample_size: 900 }),
      ),
    ).toBe('no_baseline')
    expect(pointState('below_tau_rate', p({}))).toBe('ok')
  })

  it('chỉ số hai phía có cận dưới 2 × nền − threshold; chỉ số một phía thì không', () => {
    expect(lowerBound('below_tau_rate', p({}))).toBeCloseTo(0.1773, 6)
    expect(lowerBound('mean_length', p({ baseline: 36.7, threshold: 47.71 }))).toBeCloseTo(25.69, 6)
    expect(lowerBound('oov_rate', p({ baseline: 0.0174, threshold: 0.0261 }))).toBeNull()
    expect(lowerBound('below_tau_rate', p({ threshold: null }))).toBeNull()
  })

  it('QT-04: chỉ tính khi hai lượt gần nhất cùng bật cờ', () => {
    expect(flaggedTwiceInRow([p({ flagged: true }), p({ flagged: true })])).toBe(true)
    expect(flaggedTwiceInRow([p({ flagged: true }), p({}), p({ flagged: true })])).toBe(false)
    expect(flaggedTwiceInRow([p({ flagged: true })])).toBe(false)
  })
})
