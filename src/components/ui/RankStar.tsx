import { starPoints } from '@/lib/star'

const POINTS = starPoints(20, 21, 19, 0.56)

/** Thứ hạng trong ngôi sao (MH-01, MH-03); ba hạng đầu màu vàng. */
export function RankStar({
  rank,
  size = 38,
  prefix = '',
}: {
  rank: number
  size?: number
  prefix?: string
}) {
  return (
    <span
      className={`rank ${rank <= 3 ? 'top' : ''}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <polygon points={POINTS} />
      </svg>
      <span>
        {prefix}
        {rank}
      </span>
    </span>
  )
}
