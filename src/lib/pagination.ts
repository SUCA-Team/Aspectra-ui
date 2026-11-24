/** Tiện ích phân trang dùng chung cho các màn có danh sách. */

/** Các số trang cần hiện; null là chỗ rút gọn. */
export function pageWindow(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const set = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages))
  const sorted = [...set].sort((a, b) => a - b)
  const out: (number | null)[] = []
  for (const n of sorted) {
    const prev = out.at(-1)
    if (typeof prev === 'number' && n - prev > 1) out.push(null)
    out.push(n)
  }
  return out
}

/** "Hiển thị 1–20 trong 23 sản phẩm". */
export function rangeText(page: number, size: number, total: number, noun = 'sản phẩm') {
  if (total === 0) return `0 ${noun}`
  const from = (page - 1) * size + 1
  const to = Math.min(page * size, total)
  return `Hiển thị ${from}–${to} trong ${total} ${noun}`
}
