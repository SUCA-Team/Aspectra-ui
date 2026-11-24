import type { AspectStat } from '@/api'
import { ASPECT_LABELS, type AspectCode } from '@/constants/aspects'
import { formatPercent } from '@/lib/format'

/**
 * Biểu đồ mười khía cạnh của một sản phẩm (MH-02, UC02, UC03).
 * - Con số luôn kèm số lượt nhắc; tỉ lệ = số lượt khen ÷ tổng lượt nhắc.
 * - Khía cạnh dưới 8 lượt nhắc dùng kiểu "chưa đủ dữ liệu" riêng, không phải thanh rỗng hay số 0.
 * - Bấm một khía cạnh để xem đúng các đánh giá tạo nên con số đó.
 * - Màn hình hẹp: mỗi khía cạnh thành một mục danh sách thay cho hàng cột ngang (NF-06).
 */
export function AspectBreakdown(props: {
  stats: AspectStat[]
  selected: AspectCode | null
  onSelect: (aspect: AspectCode) => void
}) {
  return (
    <div className="flex flex-col gap-0.5">
      {props.stats.map((s) => (
        <AspectRow
          key={s.aspect}
          stat={s}
          selected={props.selected === s.aspect}
          onSelect={() => props.onSelect(s.aspect)}
        />
      ))}
    </div>
  )
}

function AspectRow({
  stat,
  selected,
  onSelect,
}: {
  stat: AspectStat
  selected: boolean
  onSelect: () => void
}) {
  const name = ASPECT_LABELS[stat.aspect]
  const w = (n: number) => `${stat.n_total ? (n / stat.n_total) * 100 : 0}%`
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-ctl border-[1.5px] px-3.5 py-2.5 text-left text-sm text-ink md:grid-cols-[170px_1fr_92px_190px_64px] ${
        selected ? 'border-primary bg-primary-soft' : 'border-transparent bg-white hover:bg-page'
      }`}
    >
      <span className="font-semibold">{name}</span>
      <b className="text-right whitespace-nowrap md:order-last">{stat.n_total} lượt</b>
      {stat.enough_data ? (
        <>
          <span
            className="sent col-span-2 md:col-span-1"
            role="img"
            aria-label={`${name}: ${stat.n_pos} khen, ${stat.n_neu} trung tính, ${stat.n_neg} chê`}
          >
            <span className="bg-pos" style={{ width: w(stat.n_pos) }} />
            <span className="bg-neu" style={{ width: w(stat.n_neu) }} />
            <span className="bg-neg" style={{ width: w(stat.n_neg) }} />
          </span>
          <span className="whitespace-nowrap md:text-right">
            <b className="text-pos-fg">{formatPercent(stat.n_pos / stat.n_total)}</b> khen
          </span>
          <span className="text-right text-[13px] whitespace-nowrap text-muted md:text-left">
            {stat.n_pos} khen · {stat.n_neu} trung tính · {stat.n_neg} chê
          </span>
        </>
      ) : (
        <span className="insufficient col-span-2 flex min-h-[22px] items-center rounded-full px-3 py-0.5 text-xs font-medium md:col-span-3">
          Chưa đủ dữ liệu thống kê (cần ít nhất 8 lượt nhắc)
        </span>
      )}
    </button>
  )
}

/** Chú giải màu (không dùng màu làm tín hiệu duy nhất — mỗi mục có chữ). */
export function AspectLegend() {
  const swatch = 'size-3 rounded-[3px]'
  return (
    <div aria-label="Chú giải" className="flex flex-wrap gap-3.5 text-xs font-medium">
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
