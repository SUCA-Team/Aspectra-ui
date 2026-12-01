import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react'
import type { AspectStat } from '@/api'
import { AspectIcon } from '@/components/aspects/AspectIcon'
import { AspectSpotlight } from '@/components/aspects/AspectSpotlight'
import { ASPECT_LABELS, type AspectCode, type Polarity } from '@/constants/aspects'
import { formatPercent } from '@/lib/format'
import { praiseRatio, praiseTone } from '@/lib/praise'
import { usePosition } from '@/lib/use-position'

/**
 * Biểu đồ mười khía cạnh của một sản phẩm (MH-02, UC02, UC03).
 * - Con số luôn kèm số lượt nhắc; tỉ lệ = số lượt khen ÷ tổng lượt nhắc.
 * - Khía cạnh dưới 8 lượt nhắc dùng kiểu "chưa đủ dữ liệu" riêng, không phải thanh rỗng hay số 0.
 * - Bấm một khía cạnh: tấm kính bên phải đọc kỹ khía cạnh đó kèm câu đánh giá thật. Màn hình hẹp hơn
 *   1024px thì tấm kính mở ngay dưới khía cạnh vừa bấm (NF-06), bấm lần nữa để đóng.
 */
export function AspectBreakdown(props: {
  productId: number
  stats: AspectStat[]
  selected: AspectCode | null
  onSelect: (aspect: AspectCode | null) => void
  onShowReviews: (aspect: AspectCode, polarity: Polarity | null) => void
}) {
  const { stats, selected } = props
  const [list, setList] = useState<HTMLElement | null>(null)
  const clicked = useRef(false)
  // Chưa chọn gì thì máy tính đọc sẵn khía cạnh đầu (Đánh giá chung); điện thoại để đóng.
  const shown = stats.find((s) => s.aspect === selected) ?? stats[0]

  // Thanh dài ra một lần khi khối vào màn hình.
  const inView = usePosition(list, (r) => r.top < window.innerHeight - 120)
  const [seen, setSeen] = useState(false)
  if (inView && !seen) setSeen(true)

  // Màn hình hẹp: đưa hàng vừa bấm lên đầu để thấy tấm kính mở bên dưới.
  useEffect(() => {
    if (!clicked.current) return
    clicked.current = false
    if (window.matchMedia?.('(min-width: 1024px)')?.matches) return
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    list
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView?.({ block: 'start', behavior: still ? 'auto' : 'smooth' })
  }, [selected, list])

  return (
    <div
      ref={setList}
      data-seen={seen}
      className="aspect-board flex flex-col gap-1 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-x-5 xl:grid-cols-[minmax(0,1fr)_424px]"
    >
      {stats.map((s, i) => (
        <Fragment key={s.aspect}>
          <AspectRow
            stat={s}
            index={i}
            selected={s.aspect === selected}
            lead={!selected && s === shown}
            onSelect={() => {
              clicked.current = true
              props.onSelect(s.aspect === selected ? null : s.aspect)
            }}
          />
          {s === shown && (
            <AspectSpotlight
              productId={props.productId}
              stat={s}
              className={`lg:col-start-2 lg:row-start-1 ${selected ? 'max-lg:mb-2' : 'max-lg:hidden'}`}
              style={{ gridRowEnd: `span ${stats.length}` }}
              onShowReviews={(polarity) => props.onShowReviews(s.aspect, polarity)}
            />
          )}
        </Fragment>
      ))}
    </div>
  )
}

function AspectRow({
  stat,
  index,
  selected,
  lead,
  onSelect,
}: {
  stat: AspectStat
  index: number
  selected: boolean
  /** Đang được đọc sẵn trên máy tính dù người mua chưa bấm. */
  lead: boolean
  onSelect: () => void
}) {
  const name = ASPECT_LABELS[stat.aspect]
  const ratio = praiseRatio(stat)
  const tile = selected
    ? 'bg-sun text-on-sun'
    : lead
      ? 'bg-primary-soft text-primary lg:bg-sun lg:text-on-sun'
      : 'bg-primary-soft text-primary group-hover:bg-sun group-hover:text-on-sun'
  const frame = selected
    ? 'border-sun-strong bg-sun-soft'
    : lead
      ? 'border-transparent hover:bg-page lg:border-sun-strong lg:bg-sun-soft'
      : 'border-transparent hover:bg-page'
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      style={{ '--i': index } as CSSProperties}
      className={`group grid w-full cursor-pointer scroll-mt-[calc(var(--header,64px)+10px)] grid-cols-[38px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-blk border px-2.5 py-2 text-left text-sm text-ink transition-colors lg:col-start-1 lg:grid-cols-[38px_140px_minmax(0,1fr)_58px] lg:gap-x-3.5 ${frame}`}
    >
      <span
        aria-hidden="true"
        className={`grid size-[38px] place-items-center rounded-[10px] transition-colors ${tile}`}
      >
        <AspectIcon aspect={stat.aspect} size={20} />
      </span>
      <span className="flex min-w-0 flex-col leading-snug">
        <b className="font-semibold">{name}</b>{' '}
        <span className="text-xs text-muted">{stat.n_total} lượt nhắc</span>
      </span>
      {stat.enough_data ? (
        <>
          <span className="flex flex-col items-end leading-none lg:order-last">
            <b className={`text-xl leading-none ${praiseTone(stat)}`}>{formatPercent(ratio)}</b>
            <span className="mt-1 text-xs text-muted">khen</span>
          </span>
          <span className="col-span-3 flex flex-col gap-1.5 lg:col-span-1">
            <AspectBar stat={stat} />
            <span className="flex items-baseline justify-between gap-3 text-xs whitespace-nowrap">
              <span className="text-ink-2">
                <b className="text-pos-fg">{stat.n_pos}</b> khen
              </span>
              <span className="text-ink-2">
                {stat.n_neu > 0 && (
                  <>
                    <b>{stat.n_neu}</b> trung tính<span className="text-muted"> · </span>
                  </>
                )}
                <b className={stat.n_neg > 0 ? 'text-neg-fg' : ''}>{stat.n_neg}</b> chê
              </span>
            </span>
          </span>
        </>
      ) : (
        <span className="insufficient col-span-3 flex min-h-[26px] items-center rounded-full px-3 py-0.5 text-xs font-medium lg:col-span-2">
          Chưa đủ dữ liệu thống kê (cần ít nhất 8 lượt nhắc)
        </span>
      )}
    </button>
  )
}

/** Thanh khen, trung tính, chê: rộng theo số lượt, khe trắng 2px ngăn các phần. */
function AspectBar({ stat }: { stat: AspectStat }) {
  const parts = [
    ['bg-pos', stat.n_pos],
    ['bg-neu', stat.n_neu],
    ['bg-neg', stat.n_neg],
  ] as const
  return (
    <span
      className="aspect-bar"
      role="img"
      aria-label={`${ASPECT_LABELS[stat.aspect]}: ${stat.n_pos} khen, ${stat.n_neu} trung tính, ${stat.n_neg} chê`}
    >
      {parts.map(
        ([color, n]) => n > 0 && <span key={color} className={color} style={{ flexGrow: n }} />,
      )}
    </span>
  )
}

/** Chú giải màu (không dùng màu làm tín hiệu duy nhất — mỗi mục có chữ). */
export function AspectLegend() {
  const swatch = 'h-2.5 w-4 rounded-[3px]'
  return (
    <div aria-label="Chú giải" className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium">
      <span className="flex items-center gap-1.5">
        <span className={`${swatch} bg-pos`} />
        Khen
      </span>
      <span className="flex items-center gap-1.5">
        <span className={`${swatch} bg-neu`} />
        Trung tính
      </span>
      <span className="flex items-center gap-1.5">
        <span className={`${swatch} bg-neg`} />
        Chê
      </span>
      <span className="flex items-center gap-1.5">
        <span className={`${swatch} insufficient`} />
        Chưa đủ dữ liệu
      </span>
    </div>
  )
}
