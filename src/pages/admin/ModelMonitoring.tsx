import { useEffect, useState, type KeyboardEvent, type PointerEvent } from 'react'
import {
  useModelMonitoring,
  type ModelVersion,
  type MonitoringPoint,
  type MonitorMetric,
} from '@/api'
import { ErrorNote } from '@/components/ui/ErrorNote'
import {
  flaggedTwiceInRow,
  lowerBound,
  METRIC_INFO,
  MONITOR_METRICS,
  POINT_STATE_LABELS,
  pointState,
  type PointState,
} from '@/constants/monitoring'
import { formatDate } from '@/lib/format'

/**
 * Chỉ số theo dõi của phiên bản qua các lượt batch (UC20 bước 2, Bảng 5.55): mỗi chỉ số một biểu
 * đồ nhỏ vì đơn vị khác nhau (không dùng hai trục), kèm nền, ngưỡng, cờ; xem dạng bảng để đọc từng
 * số không cần rê chuột. Chỉ số có nhãn bật cờ hai lượt liên tiếp là một tình huống mở chu kỳ QT-04.
 */
export function ModelMonitoring(props: {
  model: ModelVersion
  correctedLabels: number
  labelTarget: number
}) {
  const monitoring = useModelMonitoring(props.model.id)
  const [view, setView] = useState<'chart' | 'table'>('chart')

  const series = MONITOR_METRICS.flatMap((m) => {
    const points = monitoring.data?.[m]
    return points?.length ? [{ metric: m, points }] : []
  })
  const runs = [
    ...new Map(series.flatMap((s) => s.points).map((p) => [p.run_id, p])).values(),
  ].sort((a, b) => b.run_id - a.run_id)
  const latest = runs[0]
  const flaggedNow = series.filter((s) => s.points.at(-1)!.flagged)
  const qt04 = series.filter((s) => METRIC_INFO[s.metric].labelled && flaggedTwiceInRow(s.points))

  return (
    <section aria-labelledby="h-mon" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div>
          <h2 id="h-mon" className="h2">
            Chỉ số theo dõi · {props.model.name}
          </h2>
          <p className="mt-0.5 mb-0 text-[13px] text-muted">
            Tính sau mỗi lượt phân tích, so với giá trị nền (Bảng 5.55)
            {runs.length > 0 &&
              ` · ${runs.length} lượt, từ ${formatDate(runs.at(-1)!.run_started_at)} đến ${formatDate(latest!.run_started_at)}`}
          </p>
        </div>
        {series.length > 0 && (
          <div role="group" aria-label="Cách xem" className="flex gap-1.5">
            {(['chart', 'table'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                className={`chip ${view === v ? 'border-sun-strong bg-sun font-bold text-on-sun' : ''}`}
                onClick={() => setView(v)}
              >
                {v === 'chart' ? 'Biểu đồ' : 'Bảng số liệu'}
              </button>
            ))}
          </div>
        )}
      </div>

      {monitoring.isError ? (
        <ErrorNote error={monitoring.error} onRetry={() => void monitoring.refetch()} />
      ) : !monitoring.data ? (
        <div className="blk h-64 animate-pulse" aria-busy="true" />
      ) : series.length === 0 ? (
        <p className="blk m-0 text-muted">
          Phiên bản này chưa có lượt phân tích nào sau khi đưa vào vận hành.
        </p>
      ) : (
        <>
          {qt04.map((s) => (
            <p
              key={s.metric}
              role="alert"
              className="m-0 rounded-blk border-2 border-warn bg-warn-bg px-4 py-3 text-warn-fg"
            >
              <strong>⚠ {METRIC_INFO[s.metric].label} bật cờ hai lượt liên tiếp</strong> (#
              {s.points.at(-2)!.run_id}, #{s.points.at(-1)!.run_id}): đủ một tình huống bắt đầu chu
              kỳ cải thiện (QT-04). Chu kỳ chỉ chạy khi đã có khoảng {props.labelTarget} đánh giá có
              phần người viết sửa (hiện {props.correctedLabels}).
            </p>
          ))}
          <p className="m-0 text-sm">
            Lượt mới nhất <strong>#{latest!.run_id}</strong> ({formatDate(latest!.run_started_at)}
            ):{' '}
            {flaggedNow.length === 0 ? (
              'không chỉ số nào bật cờ.'
            ) : (
              <strong className="text-warn-fg">
                ⚠ {flaggedNow.map((s) => METRIC_INFO[s.metric].label).join(', ')} bật cờ.
              </strong>
            )}
          </p>
          {view === 'chart' ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {series.map((s) => (
                <MetricCard key={s.metric} metric={s.metric} points={s.points} />
              ))}
            </div>
          ) : (
            <MonitoringTable series={series} runs={runs} />
          )}
          {!monitoring.data.label_review_correction_rate && (
            <p className="m-0 text-[13px] text-muted">
              Tỉ lệ nhãn bị CSKH sửa (label_review_correction_rate) có từ Giai đoạn 2, khi có hàng
              đợi rà soát nhãn.
            </p>
          )}
        </>
      )}
    </section>
  )
}

const STATE_TONE: Record<PointState, string> = {
  ok: 'bg-pos-bg text-pos-fg',
  flagged: 'bg-warn-bg text-warn-fg',
  small_sample: 'bg-neu-bg text-neu-fg',
  no_baseline: 'bg-neu-bg text-neu-fg',
}
const STATE_ICON: Record<PointState, string> = {
  ok: '✓',
  flagged: '⚠',
  small_sample: '○',
  no_baseline: '○',
}

function StatePill({ state }: { state: PointState }) {
  return (
    <span
      className={`rounded-md px-2 py-0.5 text-[12px] font-bold whitespace-nowrap ${STATE_TONE[state]}`}
    >
      {STATE_ICON[state]} {POINT_STATE_LABELS[state]}
    </span>
  )
}

/** Ngưỡng của chỉ số bằng lời, lấy từ lượt gần nhất có ngưỡng. */
function ruleText(metric: MonitorMetric, points: readonly MonitoringPoint[]) {
  const info = METRIC_INFO[metric]
  const ref = points.findLast((p) => p.threshold !== null)
  if (!ref) {
    if (metric === 'author_correction_rate' || metric === 'label_review_correction_rate')
      return 'Chưa có nền: cần bốn lượt theo lịch đầu tiên đủ mẫu.'
    if (metric === 'prediction_psi')
      return 'Chưa có phân phối mốc của phiên bản: chỉ ghi giá trị, chưa bật cờ.'
    return 'Chưa lượt nào đủ mẫu để xét.'
  }
  const base = ref.baseline !== null ? `Nền ${info.format(ref.baseline)} · ` : ''
  const lower = lowerBound(metric, ref)
  if (lower !== null)
    return `${base}cờ khi ngoài ${info.format(lower)} – ${info.format(ref.threshold!)}`
  if (metric === 'prediction_psi')
    return `Cờ khi trên ${info.format(ref.threshold!)}; từ 0,100 đến 0,250 chỉ ghi nhận`
  const two = info.labelled ? ' ở hai lượt liên tiếp' : ''
  return `${base}cờ khi ${info.labelled ? 'từ' : 'trên'} ${info.format(ref.threshold!)}${two}`
}

function MetricCard({ metric, points }: { metric: MonitorMetric; points: MonitoringPoint[] }) {
  const info = METRIC_INFO[metric]
  const last = points.at(-1)!
  const state = pointState(metric, last)
  const headingId = `mon-${metric}`
  return (
    <article aria-labelledby={headingId} className="blk flex min-w-0 flex-col gap-2 p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 id={headingId} className="h3 text-[15px]">
          {info.label}
        </h3>
        <StatePill state={state} />
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-[24px] leading-tight font-bold">{info.format(last.value)}</span>
        <span className="text-[13px] text-muted">lượt #{last.run_id}</span>
      </div>
      <p className="m-0 text-[13px] text-ink-2">{ruleText(metric, points)}</p>
      <MetricChart metric={metric} points={points} />
      <p className="m-0 text-[12px] text-muted">
        Mẫu lượt mới nhất: {last.sample_size.toLocaleString('vi-VN')} {info.sampleUnit}
        {state === 'small_sample' && ` (cần từ ${info.minSample.toLocaleString('vi-VN')})`}
      </p>
      {state === 'flagged' && !info.labelled && (
        <p className="m-0 text-[13px] text-warn-fg">
          Chỉ số không cần nhãn: đọc một mẫu đánh giá của lượt #{last.run_id} rồi mới xác nhận, vì
          dữ liệu đổi không nhất thiết làm mô hình kém đi.
        </p>
      )}
    </article>
  )
}

/** Bề rộng thật của khung chứa, để vẽ SVG theo điểm ảnh (nét và chấm không bị kéo giãn). */
function useWidth(fallback: number) {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const [width, setWidth] = useState(fallback)
  useEffect(() => {
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setWidth(Math.round(entry.contentRect.width))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return [setEl, width] as const
}

/** Bước chia trục tròn số (1, 2, 5 × 10ⁿ) cho khoảng giá trị. */
function niceStep(range: number, count: number) {
  const raw = range / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const n = raw / mag
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag
}

function axisLabel(metric: MonitorMetric, v: number, step: number) {
  if (metric === 'prediction_psi') return v.toFixed(step < 0.01 ? 3 : 2).replace('.', ',')
  if (metric === 'mean_length' || metric === 'latency_p95_ms')
    return v.toFixed(step < 1 ? 1 : 0).replace('.', ',')
  const pct = v * 100
  return `${pct.toFixed(step * 100 < 1 ? 1 : 0).replace('.', ',')}%`
}

const PLOT_H = 112
const AXIS_H = 20
/** Lề phải chứa nhãn "nền", "ngưỡng" để không đè lên đường số liệu. */
const PAD = { left: 42, right: 50, top: 8 }
const LABEL_GAP = 12

function MetricChart({ metric, points }: { metric: MonitorMetric; points: MonitoringPoint[] }) {
  const info = METRIC_INFO[metric]
  const [ref, width] = useWidth(320)
  const [active, setActive] = useState<number | null>(null)

  const evaluated = points.flatMap((p, i) => (p.threshold !== null ? [i] : []))
  const ref0 = points.findLast((p) => p.threshold !== null)
  const threshold = ref0?.threshold ?? null
  const lower = ref0 ? lowerBound(metric, ref0) : null
  const baseline = points.findLast((p) => p.baseline !== null)?.baseline ?? null

  const values = points.map((p) => p.value)
  const refs = [threshold, lower, baseline].filter((v): v is number => v !== null)
  let lo = Math.min(...values, ...refs)
  let hi = Math.max(...values, ...refs)
  const span = hi - lo || Math.abs(hi) || 1
  lo -= span * 0.12
  hi += span * 0.12
  if (metric !== 'mean_length' && metric !== 'latency_p95_ms') lo = Math.max(0, lo)
  const step = niceStep(hi - lo, 3)
  const ticks: number[] = []
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-12; t += step) ticks.push(t)

  const plotW = Math.max(60, width - PAD.left - PAD.right)
  const x = (i: number) =>
    PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW)
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * PLOT_H
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`)

  const zoneFrom = evaluated.length ? x(evaluated[0]!) : null
  const zoneTo = evaluated.length ? x(evaluated.at(-1)!) : null

  // Nhãn đường tham chiếu ở lề phải, giãn ra khi hai đường quá gần nhau.
  const labels = [
    baseline !== null && { text: 'nền', y: y(baseline), cls: 'fill-muted' },
    threshold !== null &&
      zoneFrom !== null && { text: 'ngưỡng', y: y(threshold), cls: 'fill-warn-fg' },
    lower !== null && zoneFrom !== null && { text: 'ngưỡng', y: y(lower), cls: 'fill-warn-fg' },
  ]
    .filter((l) => l !== false)
    .sort((a, b) => a.y - b.y)
  for (let i = 1; i < labels.length; i++)
    labels[i]!.y = Math.max(labels[i]!.y, labels[i - 1]!.y + LABEL_GAP)

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const rel = (e.clientX - box.left - PAD.left) / plotW
    setActive(Math.min(points.length - 1, Math.max(0, Math.round(rel * (points.length - 1)))))
  }
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const current = active ?? points.length - 1
    const next =
      e.key === 'ArrowLeft'
        ? current - 1
        : e.key === 'ArrowRight'
          ? current + 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? points.length - 1
              : null
    if (next === null) return
    e.preventDefault()
    setActive(Math.min(points.length - 1, Math.max(0, next)))
  }

  const flaggedCount = points.filter((p) => p.flagged).length
  const summary = `${info.label} qua ${points.length} lượt, lượt mới nhất ${info.format(points.at(-1)!.value)}, ${
    flaggedCount ? `${flaggedCount} lượt bật cờ` : 'không lượt nào bật cờ'
  }. Dùng phím mũi tên để đọc từng lượt.`
  const shown = active !== null ? points[active] : undefined

  return (
    <div ref={ref} className="relative">
      <svg
        width={width}
        height={PAD.top + PLOT_H + AXIS_H}
        role="group"
        aria-roledescription="biểu đồ"
        aria-label={summary}
        tabIndex={0}
        className="block touch-pan-y overflow-visible rounded-ctl outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive(points.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={onKey}
      >
        {/* Vùng bật cờ: từ ngưỡng ra mép biểu đồ, chỉ trên những lượt được xét. */}
        {threshold !== null && zoneFrom !== null && (
          <rect
            x={zoneFrom}
            width={Math.max(1, zoneTo! - zoneFrom)}
            y={PAD.top}
            height={Math.max(0, y(threshold) - PAD.top)}
            className="fill-warn-bg"
          />
        )}
        {lower !== null && zoneFrom !== null && (
          <rect
            x={zoneFrom}
            width={Math.max(1, zoneTo! - zoneFrom)}
            y={y(lower)}
            height={Math.max(0, PAD.top + PLOT_H - y(lower))}
            className="fill-warn-bg"
          />
        )}
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={PAD.left + plotW}
              y1={y(t)}
              y2={y(t)}
              className="stroke-line"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 6}
              y={y(t)}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-muted text-[11px]"
            >
              {axisLabel(metric, t, step)}
            </text>
          </g>
        ))}
        {baseline !== null && (
          <g>
            <line
              x1={PAD.left}
              x2={PAD.left + plotW}
              y1={y(baseline)}
              y2={y(baseline)}
              className="stroke-muted"
              strokeWidth={1}
            />
          </g>
        )}
        {[threshold, lower].map(
          (t, k) =>
            t !== null &&
            zoneFrom !== null && (
              <g key={k}>
                <line
                  x1={zoneFrom}
                  x2={zoneTo!}
                  y1={y(t)}
                  y2={y(t)}
                  className="stroke-warn"
                  strokeWidth={1}
                />
              </g>
            ),
        )}
        {labels.map((l, i) => (
          <text
            key={i}
            x={PAD.left + plotW + 6}
            y={l.y}
            dominantBaseline="middle"
            className={`${l.cls} text-[11px]`}
          >
            {l.text}
          </text>
        ))}
        <path
          d={path.join('')}
          fill="none"
          className="stroke-primary"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((p, i) => {
          const state = pointState(metric, p)
          const isLast = i === points.length - 1
          if (state === 'flagged')
            return (
              <circle
                key={p.run_id}
                cx={x(i)}
                cy={y(p.value)}
                r={4.5}
                className="fill-warn stroke-white"
                strokeWidth={2}
              />
            )
          if (state !== 'ok')
            return (
              <circle
                key={p.run_id}
                cx={x(i)}
                cy={y(p.value)}
                r={3}
                className="fill-white stroke-muted"
                strokeWidth={1.5}
              />
            )
          return isLast ? (
            <circle
              key={p.run_id}
              cx={x(i)}
              cy={y(p.value)}
              r={4.5}
              className="fill-primary stroke-white"
              strokeWidth={2}
            />
          ) : null
        })}
        {active !== null && shown && (
          <g pointerEvents="none">
            <line
              x1={x(active)}
              x2={x(active)}
              y1={PAD.top}
              y2={PAD.top + PLOT_H}
              className="stroke-ink-2"
              strokeWidth={1}
            />
            <circle
              cx={x(active)}
              cy={y(shown.value)}
              r={5}
              className={`${shown.flagged ? 'fill-warn' : 'fill-primary'} stroke-white`}
              strokeWidth={2}
            />
          </g>
        )}
        <text x={PAD.left} y={PAD.top + PLOT_H + 15} className="fill-muted text-[11px]">
          {shortDate(points[0]!.run_started_at)}
        </text>
        <text
          x={PAD.left + plotW}
          y={PAD.top + PLOT_H + 15}
          textAnchor="end"
          className="fill-muted text-[11px]"
        >
          {shortDate(points.at(-1)!.run_started_at)}
        </text>
      </svg>
      {/* Chú thích theo lượt: chuột hoặc phím mũi tên; bảng số liệu chứa cùng thông tin. */}
      <div aria-live="polite" className="sr-only">
        {shown && pointSentence(metric, shown)}
      </div>
      {shown && active !== null && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 z-10 w-max max-w-[220px] rounded-ctl border border-line bg-white px-3 py-2 text-[12px] shadow-md"
          style={
            x(active) > width / 2 ? { right: width - x(active) + 10 } : { left: x(active) + 10 }
          }
        >
          <div className="text-muted">
            Lượt #{shown.run_id} · {formatDate(shown.run_started_at)}
          </div>
          <div className="text-[15px] font-bold text-ink">{info.format(shown.value)}</div>
          {shown.baseline !== null && <div>Nền {info.format(shown.baseline)}</div>}
          {shown.threshold !== null && (
            <div>
              Ngưỡng{' '}
              {lowerBound(metric, shown) !== null
                ? `${info.format(lowerBound(metric, shown)!)} – ${info.format(shown.threshold)}`
                : info.format(shown.threshold)}
            </div>
          )}
          <div className="text-muted">
            Mẫu {shown.sample_size.toLocaleString('vi-VN')} {info.sampleUnit}
          </div>
          <div className="mt-1">
            <StatePill state={pointState(metric, shown)} />
          </div>
        </div>
      )}
    </div>
  )
}

const shortDate = (iso: string) => formatDate(iso).slice(0, 5)

function pointSentence(metric: MonitorMetric, p: MonitoringPoint) {
  const info = METRIC_INFO[metric]
  return `Lượt ${p.run_id}, ${formatDate(p.run_started_at)}: ${info.format(p.value)}, ${POINT_STATE_LABELS[
    pointState(metric, p)
  ].toLowerCase()}.`
}

function MonitoringTable(props: {
  series: { metric: MonitorMetric; points: MonitoringPoint[] }[]
  runs: MonitoringPoint[]
}) {
  const byRun = props.series.map((s) => new Map(s.points.map((p) => [p.run_id, p])))
  return (
    <div className="table-scroll max-h-[520px] overflow-y-auto">
      <table className="w-full min-w-[900px] border-collapse text-sm">
        <caption className="sr-only">Chỉ số theo dõi theo từng lượt, lượt mới nhất trước</caption>
        <thead className="sticky top-0 z-10">
          <tr className="bg-page text-left text-ink-2">
            <th scope="col" className="px-3 py-3">
              Lượt
            </th>
            {props.series.map((s) => (
              <th key={s.metric} scope="col" className="px-3 py-3 font-semibold">
                {METRIC_INFO[s.metric].label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {props.runs.map((run) => (
            <tr key={run.run_id} className="border-t border-line">
              <th scope="row" className="px-3 py-2.5 text-left font-normal whitespace-nowrap">
                <strong>#{run.run_id}</strong>
                <span className="block text-[12px] text-muted">
                  {formatDate(run.run_started_at)}
                </span>
              </th>
              {props.series.map((s, k) => {
                const p = byRun[k]!.get(run.run_id)
                if (!p)
                  return (
                    <td key={s.metric} className="px-3 py-2.5 text-muted">
                      —
                    </td>
                  )
                const state = pointState(s.metric, p)
                return (
                  <td
                    key={s.metric}
                    className={`px-3 py-2.5 whitespace-nowrap ${state === 'flagged' ? 'font-bold text-warn-fg' : ''}`}
                  >
                    {state === 'flagged' && '⚠ '}
                    {METRIC_INFO[s.metric].format(p.value)}
                    {state !== 'ok' && (
                      <span
                        className={`block text-[12px] ${state === 'flagged' ? '' : 'font-normal text-muted'}`}
                      >
                        {POINT_STATE_LABELS[state]}
                      </span>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
