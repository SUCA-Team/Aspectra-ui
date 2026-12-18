import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useBrands, useDashboard, type DashboardCell, type DashboardResponse } from '@/api'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { SortableTh } from '@/components/ui/SortableTh'
import { SortBar } from '@/components/ui/SortBar'
import {
  ASPECT_CODES,
  ASPECT_LABELS,
  ASPECT_SHORT_LABELS,
  DASHBOARD_PERIODS,
  DASHBOARD_PERIOD_LABELS,
  type AspectCode,
  type DashboardPeriod,
} from '@/constants/aspects'
import { formatDate, formatPercent } from '@/lib/format'
import type { SortColumn, SortValue } from '@/lib/sort'
import { pageRows, useListParams } from '@/lib/use-list'

/**
 * MH-15 · Ngành hàng: tổng quan phản hồi — UC12 (Bảng 5.52), bản Giai đoạn 1.
 * Bộ lọc thời gian, hãng; thẻ chỉ số (số đánh giá, số sản phẩm, tỉ lệ chê chung); ma trận điểm chê
 * theo sản phẩm × khía cạnh, ô dưới 8 lượt nhắc dùng kiểu "chưa đủ dữ liệu"; chi tiết ô được chọn
 * với phân bố khen, chê, trung tính và trung vị điểm chê của khía cạnh. Bấm một ô dẫn tới các
 * đánh giá tạo nên con số (UC16). Cảnh báo bất thường, hàng rào IQR và kết xuất là Giai đoạn 2.
 */

type Row = DashboardResponse['rows'][number]
type MatrixColumn = 'product' | AspectCode
const COLUMNS: SortColumn<MatrixColumn>[] = [
  { key: 'product', label: 'Sản phẩm', kind: 'text' },
  ...ASPECT_CODES.map((a): SortColumn<MatrixColumn> => ({
    key: a,
    label: ASPECT_SHORT_LABELS[a],
    kind: 'number',
    align: 'center',
  })),
]
/** Ô chưa đủ dữ liệu không phải điểm thấp: để trống nên luôn xếp cuối. */
const aspectValue = (a: AspectCode) => (row: Row) => {
  const cell = row.cells.find((c) => c.aspect === a)
  return cell?.enough_data ? cell.smoothed_negative : null
}
const VALUES = {
  product: (row: Row) => row.product.name,
  ...Object.fromEntries(ASPECT_CODES.map((a) => [a, aspectValue(a)])),
} as Record<MatrixColumn, (row: Row) => SortValue>

function heat(v: number) {
  if (v >= 0.55) return 'bg-heat-4'
  if (v >= 0.4) return 'bg-heat-3'
  if (v >= 0.25) return 'bg-heat-2'
  return 'bg-heat-1'
}

type Selected = { productId: number; aspect: AspectCode }

export default function FeedbackOverviewPage() {
  const [params, setParams] = useSearchParams()
  const periodParam = params.get('period')
  const period: DashboardPeriod = DASHBOARD_PERIODS.find((p) => p === periodParam) ?? 'all'
  const brandId = Number(params.get('brand_id')) || undefined
  const { data: brands } = useBrands()
  const dashboard = useDashboard({ period, brand_id: brandId })
  const [picked, setPicked] = useState<Selected | null>(null)
  const paging = useListParams({ defaultSize: 20, columns: COLUMNS })

  const update = (key: string, value: string | undefined) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(key, value)
      else next.delete(key)
      next.delete('page')
      return next
    })

  const data = dashboard.data
  const selected = picked ?? (data ? defaultSelection(data) : null)

  return (
    <div data-screen="MH-15" className="flex flex-col gap-5.5">
      <div className="flex flex-wrap items-end justify-between gap-3.5">
        <div>
          <h1 className="title-page">Tổng quan phản hồi</h1>
          {data && (
            <p className="mt-0.5 mb-0 text-sm text-muted">
              Số liệu của lượt phân tích đã công bố #{data.run_id}
              {/* Khoảng 7, 30, 90 ngày tính lùi từ ngày đăng mới nhất (DACN_03 mục 36). */}
              {period !== 'all' && data.as_of && ` · tính đến ngày ${formatDate(data.as_of)}`}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-2 text-sm text-ink-2">
            Thời gian
            <select
              className="inp w-auto font-semibold"
              value={period}
              onChange={(e) =>
                update('period', e.target.value === 'all' ? undefined : e.target.value)
              }
            >
              {[...DASHBOARD_PERIODS].reverse().map((p) => (
                <option key={p} value={p}>
                  {p === 'all' ? 'Toàn bộ' : `${DASHBOARD_PERIOD_LABELS[p]} qua`}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-2">
            Hãng
            <select
              className="inp w-auto font-semibold"
              value={brandId ?? ''}
              onChange={(e) => update('brand_id', e.target.value || undefined)}
            >
              <option value="">Tất cả</option>
              {brands?.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {dashboard.isError ? (
        <ErrorNote error={dashboard.error} onRetry={() => void dashboard.refetch()} />
      ) : !data ? (
        <div className="blk h-96 animate-pulse" aria-busy="true" />
      ) : (
        <>
          <Kpis data={data} />
          <section aria-labelledby="h-map" className="blk flex flex-col gap-3.5 px-6 py-5.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <h2 id="h-map" className="h2">
                Điểm chê theo sản phẩm và khía cạnh
              </h2>
              <SortBar list={paging} columns={COLUMNS} initial="Mặc định" />
              <div className="flex w-full flex-wrap gap-3.5 text-[13px] text-ink-2">
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-3.5 rounded-[3px] bg-heat-1" />
                  Thấp
                </span>
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-3.5 rounded-[3px] bg-heat-4" />
                  Cao
                </span>
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="insufficient size-3.5 rounded-[3px]" />
                  Dưới 8 lượt nhắc
                </span>
              </div>
            </div>
            {data.rows.length === 0 ? (
              <p className="m-0 py-6 text-center text-ink-2">Không có sản phẩm nào khớp bộ lọc.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1060px] border-separate border-spacing-1 text-sm">
                  <thead>
                    <tr>
                      {COLUMNS.map((c) => (
                        <SortableTh key={c.key} compact list={paging} column={c} />
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows(data.rows, paging, VALUES).map((row) => (
                      <tr key={row.product.id}>
                        <th
                          scope="row"
                          className="px-2 py-1.5 text-left font-bold whitespace-nowrap"
                        >
                          {row.product.name}
                        </th>
                        {ASPECT_CODES.map((a) => {
                          const cell = row.cells.find((c) => c.aspect === a)
                          if (!cell) return <td key={a} />
                          const on = selected?.productId === row.product.id && selected.aspect === a
                          return (
                            <td key={a} className="p-0">
                              <button
                                type="button"
                                aria-pressed={on}
                                aria-label={`${row.product.name}, ${ASPECT_LABELS[a]}: ${
                                  cell.enough_data
                                    ? `điểm chê ${formatPercent(cell.smoothed_negative)}, ${cell.n_total} lượt nhắc`
                                    : `chưa đủ dữ liệu, ${cell.n_total} lượt nhắc`
                                }`}
                                onClick={() => setPicked({ productId: row.product.id, aspect: a })}
                                className={`min-h-11 w-full min-w-[76px] cursor-pointer rounded-ctl p-1 text-sm ${
                                  cell.enough_data
                                    ? `${heat(cell.smoothed_negative)} border border-transparent font-bold text-ink`
                                    : 'insufficient font-semibold'
                                } ${on ? 'outline-3 outline-offset-1 outline-primary' : ''}`}
                              >
                                {cell.enough_data
                                  ? formatPercent(cell.smoothed_negative)
                                  : `${cell.n_total} lượt`}
                              </button>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <ListFooter
              list={paging}
              total={data.rows.length}
              noun="sản phẩm"
              stale={dashboard.isPlaceholderData}
            />
            <p className="m-0 text-[13px] text-muted">
              Điểm chê đã làm mịn theo số lượt nhắc. Bấm vào một ô để xem chi tiết, bấm tên cột để
              sắp xếp.
            </p>
          </section>
          {selected && <CellDetail data={data} selected={selected} />}
        </>
      )}
    </div>
  )
}

/** Mặc định chọn ô có điểm chê cao nhất trong các ô đủ dữ liệu. */
function defaultSelection(data: DashboardResponse): Selected | null {
  let best: (Selected & { v: number }) | null = null
  for (const row of data.rows) {
    for (const c of row.cells) {
      if (c.enough_data && (!best || c.smoothed_negative > best.v)) {
        best = { productId: row.product.id, aspect: c.aspect, v: c.smoothed_negative }
      }
    }
  }
  return best && { productId: best.productId, aspect: best.aspect }
}

function Kpis({ data }: { data: DashboardResponse }) {
  const worst = [...data.aspect_medians].sort((a, b) => b.median_negative - a.median_negative)[0]
  const cards: [string, string, string, string?][] = [
    [
      'Số đánh giá',
      data.summary.review_count.toLocaleString('vi-VN'),
      'Đã phân tích ở lượt đang công bố',
    ],
    ['Số sản phẩm', String(data.summary.product_count), 'Đang kinh doanh, có đánh giá'],
    [
      'Tỉ lệ chê chung',
      formatPercent(data.summary.negative_rate),
      'Trên mọi lượt nhắc khía cạnh',
      'text-neg-fg',
    ],
  ]
  if (worst) {
    cards.push([
      'Bị chê nhiều nhất',
      ASPECT_LABELS[worst.aspect],
      `Điểm chê trung vị ${formatPercent(worst.median_negative)}`,
      'text-neg-fg',
    ])
  }
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map(([label, value, note, tone]) => (
        <div
          key={label}
          className="rounded-blk bg-white px-5 py-4 shadow-[0_1px_2px_rgb(27_53_101/0.06)]"
        >
          <div className="mb-1 text-sm text-muted">{label}</div>
          <div className={`text-[26px] leading-tight font-bold ${tone ?? 'text-ink'}`}>{value}</div>
          <div className="text-[13px] text-muted">{note}</div>
        </div>
      ))}
    </div>
  )
}

function CellDetail({ data, selected }: { data: DashboardResponse; selected: Selected }) {
  const row = data.rows.find((r) => r.product.id === selected.productId)
  const cell: DashboardCell | undefined = row?.cells.find((c) => c.aspect === selected.aspect)
  if (!row || !cell) return null
  const median = data.aspect_medians.find((m) => m.aspect === selected.aspect)?.median_negative
  const w = (n: number) => `${cell.n_total ? (n / cell.n_total) * 100 : 0}%`
  const reviewsUrl = `/category/reviews?product_id=${row.product.id}&aspect=${encodeURIComponent(selected.aspect)}${
    cell.enough_data ? '&polarity=negative' : ''
  }`

  return (
    <section
      aria-labelledby="h-detail"
      aria-live="polite"
      className="flex flex-wrap gap-x-8 gap-y-4.5 rounded-blk border-2 border-sun-strong bg-white px-6 py-5.5"
    >
      <div className="flex flex-[1_1_280px] flex-col gap-1.5">
        <h2 id="h-detail" className="h2">
          {row.product.name} · {ASPECT_LABELS[selected.aspect]}
        </h2>
        <span className="text-ink-2">
          {cell.enough_data
            ? 'Điểm chê đã làm mịn theo số lượt nhắc của khía cạnh này.'
            : 'Chưa đủ dữ liệu: dưới 8 lượt nhắc nên chưa hiện tỉ lệ.'}
        </span>
        <div
          className="sent mt-1.5 h-3.5"
          role="img"
          aria-label={`${cell.n_pos} khen, ${cell.n_neu} trung tính, ${cell.n_neg} chê`}
        >
          <span className="bg-pos" style={{ width: w(cell.n_pos) }} />
          <span className="bg-neu" style={{ width: w(cell.n_neu) }} />
          <span className="bg-neg" style={{ width: w(cell.n_neg) }} />
        </div>
        <span className="text-sm text-ink-2">
          {cell.n_total} lượt nhắc · {cell.n_pos} khen · {cell.n_neu} trung tính · {cell.n_neg} chê
        </span>
      </div>
      <dl className="m-0 grid flex-[1_1_280px] grid-cols-[max-content_1fr] content-start gap-x-4.5 gap-y-1.5 text-[15px]">
        <dt className="text-muted">Điểm chê đã làm mịn</dt>
        <dd className="m-0 font-bold">
          {cell.enough_data ? formatPercent(cell.smoothed_negative) : '—'}
        </dd>
        <dt className="text-muted">Trung vị các sản phẩm</dt>
        <dd className="m-0 font-bold">{median !== undefined ? formatPercent(median) : '—'}</dd>
      </dl>
      <div className="flex flex-[1_1_200px] flex-col justify-center gap-2">
        <Link to={reviewsUrl} className="btn btn-pri">
          {cell.enough_data ? `Xem ${cell.n_neg} đánh giá chê` : `Xem ${cell.n_total} đánh giá`}
        </Link>
        <Link to={`/category/products/${row.product.id}/edit`} className="btn btn-ghost">
          Mở hồ sơ sản phẩm
        </Link>
      </div>
    </section>
  )
}
