/** Định dạng hiển thị theo thiết kế: "6.290.000 ₫", "4,1", "87%". */

const vndFormatter = new Intl.NumberFormat('vi-VN')

export function formatVnd(amount: number): string {
  return `${vndFormatter.format(amount)} ₫`
}

/** Số sao trung bình, 1 chữ số thập phân, dấu phẩy: 4.1 → "4,1". */
export function formatStar(avg: number): string {
  return avg.toFixed(1).replace('.', ',')
}

/** Tỉ lệ 0..1 → "87%". */
export function formatPercent(ratio: number, fractionDigits = 0): string {
  return `${(ratio * 100).toFixed(fractionDigits).replace('.', ',')}%`
}

/** Ngày ISO → "03/11/2026". */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

/** Ngày giờ ISO → "02/11 · 22:41" (dòng thời gian đơn). */
export function formatDayTime(iso: string): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} · ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** Ngày giờ ISO → "02/11/2026 · 22:41". */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} · ${formatDayTime(iso).split(' · ')[1]}`
}
