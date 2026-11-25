/**
 * Mã QR minh họa cho trang thanh toán giả lập (MH-08). Chỉ là hình vẽ sinh từ nội dung chuyển
 * khoản, KHÔNG mã hóa dữ liệu thanh toán thật — trang có nhãn môi trường giả lập (mục 5.3.8).
 */
const N = 21

function hash(text: string) {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    return (h >>> 0) / 4294967296
  }
}

function isFinder(x: number, y: number) {
  const inBox = (bx: number, by: number) => x >= bx && x < bx + 7 && y >= by && y < by + 7
  return inBox(0, 0) || inBox(N - 7, 0) || inBox(0, N - 7)
}

function finderCell(x: number, y: number) {
  const lx = x % (N - 7) === x ? x : x - (N - 7)
  const ly = y % (N - 7) === y ? y : y - (N - 7)
  const ring = Math.max(Math.abs(lx - 3), Math.abs(ly - 3))
  return ring !== 2
}

export function MockQr({ value, size = 148 }: { value: string; size?: number }) {
  const rand = hash(value)
  const cells: [number, number][] = []
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const on = isFinder(x, y) ? finderCell(x, y) : rand() > 0.52
      if (on) cells.push([x, y])
    }
  }
  return (
    <svg
      role="img"
      aria-label="Mã QR minh họa"
      width={size}
      height={size}
      viewBox={`-1 -1 ${N + 2} ${N + 2}`}
      shapeRendering="crispEdges"
    >
      <rect x="-1" y="-1" width={N + 2} height={N + 2} fill="#FFFFFF" />
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="var(--color-ink)" />
      ))}
    </svg>
  )
}
