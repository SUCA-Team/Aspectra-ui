import type { AspectStat } from '@/api'
import type { AspectCode } from '@/constants/aspects'
import { MAX_COMPARE } from '@/stores/compare-store'

export const comparePath = (ids: readonly number[]) => `/compare?ids=${ids.join(',')}`

/** Đọc ?ids=: bỏ phần sai, trùng và phần quá số máy tối đa. */
export function parseCompareIds(value: string | null): number[] {
  const ids = (value ?? '')
    .split(',')
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
  return [...new Set(ids)].slice(0, MAX_COMPARE)
}

/**
 * Máy có điểm khía cạnh cao nhất trong các máy đủ dữ liệu; null khi dưới hai máy đủ dữ liệu hoặc bằng
 * điểm. So bằng điểm đã làm mịn (như MH-03) nên máy ít lượt nhắc không thắng nhờ may mắn.
 */
export function bestIndex(
  stats: readonly (readonly AspectStat[] | undefined)[],
  aspect: AspectCode,
): number | null {
  const scores = stats.map((list) => {
    const s = list?.find((x) => x.aspect === aspect)
    return s?.enough_data ? Math.round(s.smoothed_score * 100) : null
  })
  const valid = scores.filter((s): s is number => s !== null)
  if (valid.length < 2) return null
  const top = Math.max(...valid)
  return valid.filter((s) => s === top).length === 1 ? scores.indexOf(top) : null
}

/** Tên thông số của các máy, giữ thứ tự gặp trước. */
export function specKeys(specs: readonly Record<string, string>[]): string[] {
  return [...new Set(specs.flatMap((s) => Object.keys(s)))]
}

export const specDiffers = (specs: readonly Record<string, string>[], key: string) =>
  new Set(specs.map((s) => s[key] ?? '')).size > 1
