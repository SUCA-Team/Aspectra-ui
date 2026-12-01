import type { AspectStat } from '@/api'

/** Từ mức này là được khen rõ. */
const GOOD = 0.7

type Counts = Pick<AspectStat, 'n_pos' | 'n_neg' | 'n_total'>

/** Tỉ lệ khen = số lượt khen ÷ tổng lượt nhắc. Chỉ dùng khi khía cạnh đủ dữ liệu. */
export const praiseRatio = (s: Counts) => (s.n_total ? s.n_pos / s.n_total : 0)

/**
 * Màu chữ của tỉ lệ khen, chỉ nhấn thêm cho con số: xanh khi được khen rõ, cam khi lượt chê nhiều hơn
 * lượt khen. Tỉ lệ khen thấp vì nhiều lượt trung tính không phải là bị chê.
 */
export function praiseTone(s: Counts): string {
  if (praiseRatio(s) >= GOOD) return 'text-pos-fg'
  return s.n_neg > s.n_pos ? 'text-neg-fg' : 'text-ink'
}
