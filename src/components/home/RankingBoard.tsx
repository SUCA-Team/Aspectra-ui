import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useRecommendations } from '@/api'
import { BatteryIcon, CameraIcon, ChipIcon } from '@/components/icons'
import { PhoneArt } from '@/components/product/PhoneArt'
import { RankStar } from '@/components/ui/RankStar'
import { ASPECT_LABELS, type AspectCode } from '@/constants/aspects'
import { formatVnd } from '@/lib/format'

const COLUMNS: [AspectCode, ReactNode][] = [
  ['BATTERY', <BatteryIcon key="b" size={22} />],
  ['CAMERA', <CameraIcon key="c" size={22} />],
  ['PERFORMANCE', <ChipIcon key="p" size={22} />],
]

/** Bảng xếp hạng theo khía cạnh: điểm đã làm mịn kèm số lượt nhắc (GET /recommendations). */
export function RankingBoard() {
  return (
    <section aria-labelledby="h-rank" className="rounded-blk bg-primary-tint p-4 md:p-5">
      <div className="mb-3.5 flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
        <h2 id="h-rank" className="title-page">
          Bảng xếp hạng người mua khen
        </h2>
        <span className="text-ink-2">Xếp theo điểm từ đánh giá thật, kèm số lượt nhắc</span>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {COLUMNS.map(([aspect, icon]) => (
          <RankColumn key={aspect} aspect={aspect} icon={icon} />
        ))}
      </div>
    </section>
  )
}

function RankColumn({ aspect, icon }: { aspect: AspectCode; icon: ReactNode }) {
  const recs = useRecommendations({ aspects: [aspect], limit: 10 })
  const items = recs.data?.items.filter((r) => !r.insufficient_data).slice(0, 5)
  const name = ASPECT_LABELS[aspect]
  return (
    <div className="flex min-w-0 flex-col rounded-[10px] bg-white px-3.5 pb-2">
      <div className="flex items-center justify-between gap-2 py-3">
        <h3 className="m-0 flex items-center gap-2 text-base font-bold">
          <span className="text-primary">{icon}</span>
          {name}
        </h3>
        <Link
          to={`/recommend?aspects=${encodeURIComponent(aspect)}`}
          className="link py-1 text-[13px]"
          aria-label={`Xem tất cả máy xếp theo ${name}`}
        >
          Xem tất cả
        </Link>
      </div>
      {recs.isError ? (
        <p className="m-0 border-t border-line py-4 text-[13px] text-muted">
          Chưa tải được bảng xếp hạng này.
        </p>
      ) : !items ? (
        <div className="mb-2 h-80 animate-pulse rounded-ctl bg-page" aria-busy="true" />
      ) : (
        <ol className="m-0 list-none p-0">
          {items.map((r, i) => {
            const stat = r.aspect_scores.find((s) => s.aspect === aspect)
            return (
              <li key={r.product.id} className="border-t border-line">
                <Link
                  to={`/products/${r.product.id}`}
                  className="grid grid-cols-[38px_42px_minmax(0,1fr)_auto] items-center gap-2.5 py-2 hover:bg-page"
                >
                  <RankStar rank={i + 1} />
                  <PhoneArt
                    productId={r.product.id}
                    name={r.product.name}
                    imageUrl={r.product.image_url}
                    className="h-12 w-auto justify-self-center"
                  />
                  <span className="min-w-0 leading-[1.3]">
                    <span className="block font-semibold">{r.product.name}</span>
                    <span className="price">{formatVnd(r.product.price)}</span>
                  </span>
                  <span className="text-right leading-[1.15]">
                    <b className="text-xl">{Math.round(r.score * 100)}</b>
                    <small className="block text-xs text-muted">{stat?.n_total ?? 0} lượt</small>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
