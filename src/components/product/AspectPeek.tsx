import type { CSSProperties } from 'react'
import { useProductAspects, type AspectStat } from '@/api'
import { AspectIcon } from '@/components/aspects/AspectIcon'
import { ASPECT_LABELS, ASPECT_SHORT_LABELS } from '@/constants/aspects'
import { formatPercent } from '@/lib/format'

/** Từ mức này là được khen rõ; dưới nửa là bị chê nhiều. Màu chỉ nhấn thêm cho con số. */
const GOOD = 0.7
const BAD = 0.5

/**
 * Ngăn kéo khía cạnh của thẻ sản phẩm: tỉ lệ khen xếp từ cao xuống thấp, kèm số lượt nhắc. Khía cạnh
 * dưới 8 lượt nhắc gom ở cuối, không hiện tỉ lệ. Dữ liệu lấy từ GET /products/{id}/aspects, chỉ gọi
 * khi người mua dừng chuột trên thẻ.
 */
export function AspectPeek(props: { productId: number; hasReviews: boolean }) {
  const stats = useProductAspects(props.productId, props.hasReviews)
  const ratio = (s: AspectStat) => s.n_pos / s.n_total
  const rows = (stats.data ?? [])
    .filter((s) => s.enough_data)
    .sort((a, b) => ratio(b) - ratio(a) || b.n_total - a.n_total)
  const thin = (stats.data ?? []).filter((s) => !s.enough_data)

  return (
    <div className="@container">
      {props.hasReviews && (
        <p className="m-0 flex items-center justify-between gap-2 bg-linear-to-r from-sun to-sun-soft px-3 py-2 text-xs font-bold text-on-sun">
          Tỉ lệ khen
          <span className="font-semibold">Lượt nhắc</span>
        </p>
      )}
      {!props.hasReviews ? (
        <p className="m-0 bg-sun-soft px-3 py-3.5 text-center text-xs text-on-sun">
          Máy mới, chưa có đánh giá.
        </p>
      ) : stats.isError ? (
        <p className="m-0 px-3 py-4 text-center text-xs text-muted">
          Chưa tải được điểm khía cạnh.
        </p>
      ) : !stats.data ? (
        <div className="flex animate-pulse flex-col gap-[13px] px-3 py-3.5" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => (
            <span
              key={i}
              className="h-[13px] rounded bg-page"
              style={{ width: `${100 - i * 5}%` }}
            />
          ))}
        </div>
      ) : (
        <>
          <ul className="m-0 flex list-none flex-col p-1.5">
            {rows.map((s, i) => (
              <PeekRow key={s.aspect} stat={s} index={i} />
            ))}
          </ul>
          {thin.length > 0 && (
            <p className="m-0 border-t border-dashed border-line-strong px-3 py-2 text-[11px] leading-snug text-muted">
              Chưa đủ dữ liệu:{' '}
              {thin.map((s) => `${ASPECT_SHORT_LABELS[s.aspect]} (${s.n_total} lượt)`).join(', ')}
            </p>
          )}
        </>
      )}
    </div>
  )
}

function PeekRow({ stat: s, index }: { stat: AspectStat; index: number }) {
  const w = (n: number) => `${(n / s.n_total) * 100}%`
  const ratio = s.n_pos / s.n_total
  const tone = ratio >= GOOD ? 'text-pos-fg' : ratio < BAD ? 'text-neg-fg' : 'text-ink'
  return (
    <li
      title={`${ASPECT_LABELS[s.aspect]}: ${s.n_pos} khen, ${s.n_neu} trung tính, ${s.n_neg} chê`}
      className="grid h-[27px] grid-cols-[15px_minmax(0,1fr)_34px_18px] items-center gap-x-1.5 rounded-md px-1.5 text-xs hover:bg-page @min-[190px]:grid-cols-[15px_58px_minmax(0,1fr)_34px_18px]"
      style={{ '--i': index } as CSSProperties}
    >
      <AspectIcon aspect={s.aspect} size={15} className={tone} />
      <span className="truncate text-ink">{ASPECT_SHORT_LABELS[s.aspect]}</span>
      <span className="sent hidden h-[5px] gap-px @min-[190px]:flex" aria-hidden="true">
        <span className="bg-pos" style={{ width: w(s.n_pos) }} />
        <span className="bg-neu" style={{ width: w(s.n_neu) }} />
        <span className="bg-neg" style={{ width: w(s.n_neg) }} />
      </span>
      <b className={`text-right ${tone}`}>{formatPercent(ratio)}</b>
      <span className="text-right text-muted">
        {s.n_total}
        <span className="sr-only"> lượt</span>
      </span>
    </li>
  )
}
