import { describe, expect, it } from 'vitest'
import { praiseRatio, praiseTone } from './praise'

const stat = (n_pos: number, n_neu: number, n_neg: number) => ({
  n_pos,
  n_neg,
  n_total: n_pos + n_neu + n_neg,
})

describe('Màu của tỉ lệ khen', () => {
  it('khen từ 70% là xanh, chê nhiều hơn khen là cam', () => {
    expect(praiseTone(stat(12, 1, 1))).toBe('text-pos-fg')
    expect(praiseTone(stat(12, 2, 15))).toBe('text-neg-fg')
    expect(praiseTone(stat(16, 2, 9))).toBe('text-ink')
  })

  it('tỉ lệ khen thấp vì nhiều lượt trung tính thì không tô màu chê', () => {
    expect(praiseRatio(stat(5, 8, 2))).toBeCloseTo(1 / 3)
    expect(praiseTone(stat(5, 8, 2))).toBe('text-ink')
  })

  it('chưa có lượt nhắc thì không chia cho 0', () => {
    expect(praiseRatio(stat(0, 0, 0))).toBe(0)
  })
})
