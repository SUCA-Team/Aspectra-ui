import type { CSSProperties } from 'react'
import { useReviewQuotes, type AspectStat, type Review } from '@/api'
import { AspectIcon } from '@/components/aspects/AspectIcon'
import {
  ASPECT_LABELS,
  MIN_MENTIONS_FOR_STATS,
  POLARITY_META,
  type Polarity,
} from '@/constants/aspects'
import { formatDate, formatPercent } from '@/lib/format'
import { trackGlare } from '@/lib/glare'
import { praiseRatio } from '@/lib/praise'
import { starPoints } from '@/lib/star'

const STAR = starPoints(200, 210, 200, 0.5)

/**
 * Tấm kính soi một khía cạnh (MH-02): vòng tỉ lệ khen, ba nút mở đúng các đánh giá khen, trung tính,
 * chê và hai câu đánh giá thật mới nhất. Dưới 8 lượt nhắc thì không có tỉ lệ, vẫn xem được đánh giá.
 */
export function AspectSpotlight(props: {
  productId: number
  stat: AspectStat
  className: string
  style: CSSProperties
  onShowReviews: (polarity: Polarity | null) => void
}) {
  const { stat } = props
  const name = ASPECT_LABELS[stat.aspect]
  const counts = { positive: stat.n_pos, neutral: stat.n_neu, negative: stat.n_neg }
  return (
    <section
      aria-label={`Chi tiết khía cạnh ${name}`}
      onPointerMove={trackGlare}
      style={props.style}
      className={`sunlit aspect-spot flex rounded-blk border border-sun p-2 sm:p-3 ${props.className}`}
    >
      <svg
        viewBox="0 0 400 400"
        aria-hidden="true"
        className="absolute -right-24 -bottom-20 -z-1 h-[420px] text-white"
      >
        <polygon points={STAR} fill="currentColor" opacity=".6" />
      </svg>
      <div className="glass flex min-w-0 flex-1 flex-col gap-4 p-3 sm:p-5">
        <div className="flex items-center gap-4 sm:gap-5">
          <PraiseRing stat={stat} />
          <div className="flex min-w-0 flex-col gap-1.5">
            <h3 className="h2 flex items-center gap-2">
              <AspectIcon aspect={stat.aspect} size={21} className="flex-none text-primary" />
              {name}
            </h3>
            <p className="m-0 text-[13px] leading-snug text-ink-2">
              {stat.enough_data ? (
                <>
                  <b className="text-ink">{stat.n_pos}</b> trong{' '}
                  <b className="text-ink">{stat.n_total}</b> lượt nhắc là khen.
                </>
              ) : stat.n_total === 0 ? (
                'Chưa có đánh giá nào nhắc tới khía cạnh này.'
              ) : (
                <>
                  Chưa đủ dữ liệu: mới có {stat.n_total} lượt nhắc, cần ít nhất{' '}
                  {MIN_MENTIONS_FOR_STATS} lượt để tính tỉ lệ.
                </>
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['positive', 'neutral', 'negative'] as const).map((p) => (
            <button
              key={p}
              type="button"
              disabled={counts[p] === 0}
              onClick={() => props.onShowReviews(p)}
              className="flex min-h-touch cursor-pointer flex-col items-center justify-center gap-0.5 rounded-ctl border border-line-strong bg-white/75 px-0.5 py-2 transition-colors enabled:hover:border-sun-strong enabled:hover:bg-sun disabled:cursor-not-allowed disabled:opacity-60"
            >
              <b className="text-lg leading-none">{counts[p]}</b>
              <span className="flex items-center gap-1 text-xs whitespace-nowrap text-ink-2 sm:gap-1.5">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${POLARITY_META[p].barClass}`}
                />
                {POLARITY_META[p].label}
              </span>
              {/* Tên đọc bắt đầu bằng đúng chữ trên nút (WCAG 2.5.3), phần còn lại chỉ đọc. */}
              <span className="sr-only">
                : xem các lượt {POLARITY_META[p].verb} về {name}
              </span>
            </button>
          ))}
        </div>

        <Quotes productId={props.productId} stat={stat} />

        <button
          type="button"
          className="btn btn-pri mt-auto w-full"
          disabled={stat.n_total === 0}
          onClick={() => props.onShowReviews(null)}
        >
          {stat.aspect === 'GENERAL' ? 'Xem mọi đánh giá chung' : `Xem mọi đánh giá về ${name}`}
        </button>
      </div>
    </section>
  )
}

/** Hai câu đánh giá mới nhất: một khen, một chê; cực nào không có thì lấy thêm của cực kia. */
function Quotes({ productId, stat }: { productId: number; stat: AspectStat }) {
  const pos = useReviewQuotes(productId, stat.aspect, 'positive', stat.n_pos > 0)
  const neg = useReviewQuotes(productId, stat.aspect, 'negative', stat.n_neg > 0)
  if (pos.isLoading || neg.isLoading) {
    return (
      <div aria-hidden="true" className="flex flex-1 animate-pulse flex-col gap-3">
        <span className="min-h-[92px] flex-1 rounded-ctl bg-white/60" />
        <span className="min-h-[92px] flex-1 rounded-ctl bg-white/60" />
      </div>
    )
  }
  const praised = pos.data ?? []
  const criticized = neg.data ?? []
  return (
    <div className="flex flex-1 flex-col gap-3">
      {praised.slice(0, criticized.length > 0 ? 1 : 2).map((r) => (
        <Quote key={r.id} polarity="positive" review={r} />
      ))}
      {criticized.slice(0, praised.length > 0 ? 1 : 2).map((r) => (
        <Quote key={r.id} polarity="negative" review={r} />
      ))}
    </div>
  )
}

function Quote({ polarity, review }: { polarity: Polarity; review: Review }) {
  const meta = POLARITY_META[polarity]
  return (
    <figure className="m-0 flex flex-col gap-2 rounded-ctl bg-white/70 px-3.5 py-3 lg:max-h-[190px] lg:flex-1">
      <figcaption className="flex items-center justify-between gap-2 text-xs text-ink-2">
        <span className={`pill ${meta.pillClass}`}>
          {meta.symbol} {meta.label}
        </span>
        <span className="text-right">
          {review.source === 'user' ? 'Đã mua hàng' : 'Đánh giá lịch sử'}
          {review.created_at && ` · ${formatDate(review.created_at)}`}
        </span>
      </figcaption>
      <blockquote className="m-0 line-clamp-3 text-sm leading-relaxed">
        “{review.content}”
      </blockquote>
    </figure>
  )
}

const R = 52
const ROUND = 2 * Math.PI * R
/** Khe giữa các cung, px trên vòng. */
const GAP = 3

/** Vòng khen, trung tính, chê: độ dài cung theo số lượt; chữ giữa là tỉ lệ khen. */
function PraiseRing({ stat }: { stat: AspectStat }) {
  const parts = (
    [
      ['stroke-pos', stat.n_pos],
      ['stroke-neu', stat.n_neu],
      ['stroke-neg', stat.n_neg],
    ] as const
  ).filter(([, n]) => n > 0)
  const gap = parts.length > 1 ? GAP : 0
  const arcs = parts.map(([color, n], i) => {
    const before = parts.slice(0, i).reduce((sum, [, m]) => sum + m, 0)
    return {
      color,
      from: (before / stat.n_total) * ROUND + gap / 2,
      length: Math.max((n / stat.n_total) * ROUND - gap, 1),
    }
  })
  return (
    <span className="relative grid size-[112px] flex-none place-items-center sm:size-[128px]">
      <svg
        viewBox="0 0 128 128"
        aria-hidden="true"
        className="absolute inset-0 size-full -rotate-90"
      >
        {stat.enough_data ? (
          arcs.map((a, i) => (
            <circle
              key={a.color}
              cx="64"
              cy="64"
              r={R}
              fill="none"
              strokeWidth="15"
              className={`aspect-arc ${a.color}`}
              strokeDasharray={`${a.length} ${ROUND}`}
              strokeDashoffset={-a.from}
              style={{ '--i': i } as CSSProperties}
            />
          ))
        ) : (
          <circle
            cx="64"
            cy="64"
            r={R}
            fill="none"
            strokeWidth="2"
            strokeDasharray="5 5"
            className="stroke-disabled"
          />
        )}
      </svg>
      <span className="relative flex flex-col items-center leading-none">
        <b className="text-[28px] leading-none sm:text-[32px]">
          {stat.enough_data ? formatPercent(praiseRatio(stat)) : stat.n_total}
        </b>
        <span className="mt-1.5 text-xs text-ink-2">{stat.enough_data ? 'khen' : 'lượt nhắc'}</span>
      </span>
    </span>
  )
}
