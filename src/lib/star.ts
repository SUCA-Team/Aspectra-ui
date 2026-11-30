/** Điểm của ngôi sao năm cánh cho <polygon>; `inner` là tỉ lệ bán kính trong. */
export function starPoints(cx: number, cy: number, r: number, inner = 0.5): string {
  return Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5
    const k = i % 2 ? r * inner : r
    return `${(cx + k * Math.cos(angle)).toFixed(1)},${(cy + k * Math.sin(angle)).toFixed(1)}`
  }).join(' ')
}
