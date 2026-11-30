import { useState } from 'react'
import { Link } from 'react-router'
import { useRecommendations } from '@/api'
import { PhoneArt } from '@/components/product/PhoneArt'
import { ASPECT_LABELS, type AspectCode } from '@/constants/aspects'
import { formatPercent } from '@/lib/format'
import { starPoints } from '@/lib/star'

const TABS: { aspect: AspectCode; need: string; title: string }[] = [
  { aspect: 'BATTERY', need: 'Pin bền', title: 'Máy nào pin bền thật?' },
  { aspect: 'CAMERA', need: 'Chụp ảnh đẹp', title: 'Máy nào chụp đẹp thật?' },
  { aspect: 'PERFORMANCE', need: 'Chơi game mượt', title: 'Máy nào chơi game mượt?' },
  { aspect: 'PRICE', need: 'Đáng tiền', title: 'Máy nào đáng tiền nhất?' },
]

const STAR = starPoints(200, 210, 200, 0.5)

/** Banner trang chủ: mỗi tab là một nhu cầu, ba máy có điểm khía cạnh cao nhất (GET /recommendations). */
export function HomeBanner() {
  const [index, setIndex] = useState(0)
  const tab = TABS[index]!
  const recs = useRecommendations({ aspects: [tab.aspect], limit: 10 })
  const ranked = recs.data?.items.filter((r) => !r.insufficient_data).slice(0, 3) ?? []
  const lead = ranked[0]
  const stat = lead?.aspect_scores.find((s) => s.aspect === tab.aspect)
  const label = ASPECT_LABELS[tab.aspect].toLowerCase()
  const updating = recs.isPlaceholderData

  return (
    <section
      aria-label="Gợi ý theo nhu cầu"
      className="mt-4 overflow-hidden rounded-blk bg-sun text-on-sun"
    >
      <div className="relative grid min-h-[300px] items-center gap-4 px-5 pt-7 pb-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:px-9 md:pt-5">
        <svg
          viewBox="0 0 400 400"
          aria-hidden="true"
          className="absolute right-4 -bottom-16 h-[380px] text-sun-soft md:-top-10 md:right-16 md:bottom-auto md:h-[420px]"
        >
          <polygon points={STAR} fill="currentColor" opacity=".75" />
        </svg>
        <div className="relative flex flex-col items-start gap-3.5">
          <h2 className="m-0 text-[clamp(28px,4.2vw,var(--text-banner))] leading-[1.12] font-bold tracking-[-0.02em] text-balance text-ink">
            {tab.title}
          </h2>
          <p className="m-0 min-h-[3em] max-w-[36ch] text-base">
            {lead && stat?.enough_data && !updating
              ? `${lead.product.name}: ${formatPercent(stat.n_pos / stat.n_total)} khen ${label} trên ${stat.n_total} lượt nhắc.`
              : 'Xếp theo đánh giá thật của người mua, kèm số lượt nhắc.'}
          </p>
          <Link
            to={`/recommend?aspects=${encodeURIComponent(tab.aspect)}`}
            className="btn btn-pri btn-lg"
          >
            Xem {label} được khen nhất
          </Link>
        </div>
        <div
          className={`relative grid min-h-[200px] grid-cols-[1fr_1.25fr_1fr] items-end transition-opacity md:min-h-[250px] ${updating ? 'opacity-50' : ''}`}
        >
          {[ranked[1], ranked[0], ranked[2]].map(
            (r, i) =>
              r && (
                <Link
                  key={r.product.id}
                  to={`/products/${r.product.id}`}
                  className="flex min-w-0 flex-col items-center gap-2"
                >
                  <PhoneArt
                    productId={r.product.id}
                    name={r.product.name}
                    imageUrl={r.product.image_url}
                    className={
                      i === 1 ? 'h-[150px] w-auto md:h-[214px]' : 'h-[112px] w-auto md:h-[164px]'
                    }
                  />
                  <span className="max-w-full rounded-xl bg-white px-2.5 py-0.5 text-center text-xs leading-tight font-semibold text-ink md:text-[13px] md:leading-normal">
                    {r.product.name}
                  </span>
                </Link>
              ),
          )}
        </div>
      </div>
      <div
        role="group"
        aria-label="Chọn nhu cầu"
        className="relative grid grid-cols-2 bg-white md:grid-cols-4"
      >
        {TABS.map((t, i) => (
          <button
            key={t.aspect}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className={`min-h-[50px] cursor-pointer border-0 border-t-4 font-semibold text-ink ${
              i === index
                ? 'border-primary bg-sun-soft'
                : 'border-transparent bg-white hover:bg-page'
            }`}
          >
            {t.need}
          </button>
        ))}
      </div>
    </section>
  )
}
