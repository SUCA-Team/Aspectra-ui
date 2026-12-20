import { useState } from 'react'
import { Link } from 'react-router'
import {
  describeError,
  useModels,
  useRestoreModel,
  type ModelVersion,
  type ModelsOverview,
} from '@/api'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { SortableTh } from '@/components/ui/SortableTh'
import { SortBar } from '@/components/ui/SortBar'
import { ASPECT_CODES, ASPECT_LABELS } from '@/constants/aspects'
import { MODEL_STATUS_LABELS } from '@/constants/orders'
import { formatDate, formatPercent } from '@/lib/format'
import type { SortColumn, SortValue } from '@/lib/sort'
import { pageRows, useListParams } from '@/lib/use-list'
import { ModelMonitoring } from './ModelMonitoring'

/**
 * MH-22 · Hệ thống: mô hình phân tích — UC20 (Bảng 5.52).
 * Phiên bản đang hoạt động; chỉ số vận hành; F1 nhận diện từng khía cạnh (Bảng 7.2); tham số T, τ (theo phiên bản) và C
 * (theo khía cạnh, bảng aspect_priors); biểu đồ các chỉ số theo dõi qua các lượt batch, mỗi chỉ số
 * kèm nền, ngưỡng và cờ (Bảng 5.55, ModelMonitoring.tsx); tiến độ dữ liệu cho chu kỳ kế tiếp (số
 * nhãn đã hiệu chỉnh so với mốc 780, số ngày kể từ lần huấn luyện trước, QT-04); bảng phiên bản,
 * khôi phục phiên bản cũ (về ứng viên rồi duyệt như mô hình mới). Trạng thái riêng: chỉ số ngoài
 * ngưỡng được đánh dấu (độ trễ vượt NF-03, tỉ lệ nhãn dưới ngưỡng ngoài 17,73–27,73%).
 */

/** NF-03: P95 suy luận dưới 150 ms. */
const LATENCY_LIMIT_MS = 150
/** Bảng 5.55: nền 22,73% (tập kiểm định, τ = 0,80), cờ khi ra ngoài 17,73–27,73%. */
const BELOW_TAU_RANGE: [number, number] = [0.1773, 0.2773]
const F1_WARN = 0.6
/** QT-04: quá 90 ngày kể từ lần huấn luyện trước là một tình huống bắt đầu chu kỳ. */
const RETRAIN_MAX_DAYS = 90

/** Phiên bản chưa có số đo (mô hình giả) hiện gạch ngang. */
const num = (n: number | undefined, digits = 2) =>
  n === undefined ? '—' : n.toFixed(digits).replace('.', ',')

export default function ModelsPage() {
  const models = useModels()
  if (models.isError) {
    return (
      <div data-screen="MH-22">
        <ErrorNote error={models.error} onRetry={() => void models.refetch()} />
      </div>
    )
  }
  if (!models.data)
    return <div data-screen="MH-22" className="blk h-96 animate-pulse" aria-busy="true" />
  return <ModelsView data={models.data} />
}

function ModelsView({ data }: { data: ModelsOverview }) {
  const active = data.items.find((m) => m.status === 'active')
  const candidate = data.items.find((m) => m.status === 'candidate')
  const ops = active?.ops

  return (
    <div data-screen="MH-22" className="flex flex-col gap-5.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="title-page">Mô hình phân tích</h1>
          {active && (
            <p className="mt-0.5 mb-0 text-ink-2">
              Đang hoạt động: <strong>{active.name}</strong> · tạo ngày{' '}
              {formatDate(active.created_at)}
            </p>
          )}
        </div>
        {candidate && (
          <Link to="/admin/runs" className="btn btn-pri">
            {candidate.name} đang chờ duyệt →
          </Link>
        )}
      </div>

      {ops && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {ops.analyze_latency_p95_ms !== undefined && (
            <Kpi
              label="Độ trễ phân tích tức thời"
              value={`${num(ops.analyze_latency_p95_ms, Number.isInteger(ops.analyze_latency_p95_ms) ? 0 : 1)} ms`}
              note={`Phân vị 95 · mục tiêu dưới ${LATENCY_LIMIT_MS} ms (NF-03)`}
              outOfRange={ops.analyze_latency_p95_ms > LATENCY_LIMIT_MS}
            />
          )}
          {ops.below_tau_ratio !== undefined && (
            <Kpi
              label="Nhãn dưới ngưỡng tin cậy"
              value={formatPercent(ops.below_tau_ratio)}
              note="Khoảng mục tiêu 17,73–27,73%"
              outOfRange={
                ops.below_tau_ratio < BELOW_TAU_RANGE[0] || ops.below_tau_ratio > BELOW_TAU_RANGE[1]
              }
            />
          )}
          {ops.author_correction_ratio !== undefined && (
            <Kpi
              label="Người mua sửa nhãn"
              value={formatPercent(ops.author_correction_ratio)}
              note="Trên số đánh giá có xác nhận khía cạnh"
            />
          )}
          <Kpi
            label="Đánh giá có phần người viết sửa"
            value={`${data.corrected_labels} / ${data.label_target}`}
            note="Mốc đủ dữ liệu cho chu kỳ kế tiếp"
          />
        </div>
      )}

      <div className="flex flex-wrap items-start gap-5.5">
        {active && <AspectF1 model={active} />}
        <section
          aria-labelledby="h-param"
          className="blk flex min-w-0 flex-[1_1_320px] flex-col gap-3 p-6"
        >
          <h2 id="h-param" className="h2">
            Tham số vận hành
          </h2>
          {active && (
            <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-[15px]">
              <dt className="text-muted">Nhiệt độ hiệu chuẩn T</dt>
              <dd className="m-0 font-bold">{num(active.params.temperature)}</dd>
              <dt className="text-muted">Ngưỡng rà soát τ</dt>
              <dd className="m-0 font-bold">{num(active.params.tau)}</dd>
              {active.params.other_threshold !== undefined && (
                <>
                  <dt className="text-muted">Ngưỡng nhãn “Đánh giá khác”</dt>
                  <dd className="m-0 font-bold">{num(active.params.other_threshold)}</dd>
                </>
              )}
              <dt className="text-muted">Tham số làm mịn C</dt>
              <dd className="m-0 font-bold">{smoothingText(data)}</dd>
            </dl>
          )}
          <p className="m-0 text-[13px] text-muted">
            T và τ gắn với từng phiên bản, được chọn lại mỗi khi có mô hình mới. C lưu theo từng
            khía cạnh (bảng aspect_priors).
          </p>
          <h3 className="h3 mt-1">Dữ liệu cho chu kỳ cải thiện kế tiếp</h3>
          <div
            className="sent h-2.5"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={data.label_target}
            aria-valuenow={data.corrected_labels}
            aria-label="Số đánh giá có phần người viết sửa"
          >
            <span
              className="bg-primary"
              style={{
                width: `${Math.min(100, (data.corrected_labels / data.label_target) * 100)}%`,
              }}
            />
          </div>
          <span className="text-sm">
            <strong>
              {data.corrected_labels} / {data.label_target}
            </strong>{' '}
            đánh giá có phần người viết sửa. Đủ khoảng {data.label_target} là điều kiện để bắt đầu
            chu kỳ tinh chỉnh lại (QT-04); chu kỳ được kích hoạt khi quản trị viên yêu cầu, quá 90
            ngày từ lần huấn luyện trước, số đánh giá có phần sửa đạt mốc, hoặc chỉ số theo dõi bật
            cờ.
          </span>
          {active && <TrainingAge since={active.created_at} />}
        </section>
      </div>

      {active && (
        <ModelMonitoring
          model={active}
          correctedLabels={data.corrected_labels}
          labelTarget={data.label_target}
        />
      )}

      <VersionsTable versions={data.items} />
    </div>
  )
}

function TrainingAge({ since }: { since: string }) {
  // Mốc thời gian chốt một lần khi hiện trang.
  const [now] = useState(() => Date.now())
  const days = Math.max(0, Math.floor((now - Date.parse(since)) / 86_400_000))
  const over = days > RETRAIN_MAX_DAYS
  return (
    <span className={`text-sm ${over ? 'font-bold text-warn-fg' : ''}`}>
      {over && '⚠ '}
      <strong>{days} ngày</strong> kể từ lần huấn luyện trước (mốc {RETRAIN_MAX_DAYS} ngày).
    </span>
  )
}

function smoothingText(data: ModelsOverview) {
  const values = [...new Set(data.aspect_priors.map((p) => p.c))]
  return values.length === 1 ? `${values[0]} (mọi khía cạnh)` : values.join(' – ')
}

function Kpi(props: { label: string; value: string; note: string; outOfRange?: boolean }) {
  return (
    <div
      className={`rounded-blk px-5 py-4 shadow-[0_1px_2px_rgb(27_53_101/0.06)] ${
        props.outOfRange ? 'border-2 border-warn bg-warn-bg' : 'bg-white'
      }`}
    >
      <div className="mb-1 text-sm text-muted">{props.label}</div>
      <div className="text-[26px] leading-tight font-bold">{props.value}</div>
      <div className={`text-[13px] ${props.outOfRange ? 'font-bold text-warn-fg' : 'text-muted'}`}>
        {props.outOfRange ? `⚠ Ngoài ngưỡng · ${props.note}` : props.note}
      </div>
    </div>
  )
}

function AspectF1({ model }: { model: ModelVersion }) {
  const f1 = model.metrics.per_aspect_f1 ?? {}
  const rows = ASPECT_CODES.filter((a) => f1[a] !== undefined)
  return (
    <section
      aria-labelledby="h-f1"
      className="blk flex min-w-0 flex-[1.4_1_420px] flex-col gap-2.5 p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="h-f1" className="h2">
          F1 nhận diện theo khía cạnh · {model.name}
        </h2>
        <span className="text-[13px] text-muted">Đo trên tập kiểm thử cố định</span>
      </div>
      {rows.length === 0 ? (
        <p className="m-0 text-muted">Phiên bản này chưa có số đo theo khía cạnh.</p>
      ) : (
        rows.map((a) => {
          const v = f1[a]!
          const low = v < F1_WARN
          return (
            <div key={a} className="grid grid-cols-[150px_1fr_48px] items-center gap-3 text-sm">
              <span>{ASPECT_LABELS[a]}</span>
              <span className="sent h-2">
                <span className={low ? 'bg-neg' : 'bg-primary'} style={{ width: `${v * 100}%` }} />
              </span>
              <strong className={`text-right ${low ? 'text-neg-fg' : ''}`}>
                {num(v)}
                {low && <span className="sr-only"> (thấp)</span>}
              </strong>
            </div>
          )
        })
      )}
      <p className="m-0 text-[13px] text-muted">
        F1 khía cạnh {num(model.metrics.aspect_macro_f1)} · F1 cảm xúc{' '}
        {num(model.metrics.sentiment_macro_f1)}
        {model.metrics.sentiment_macro_f1_note && ` (${model.metrics.sentiment_macro_f1_note})`}
        {model.metrics.ece !== undefined && ` · ECE ${num(model.metrics.ece, 3)}`}
      </p>
    </section>
  )
}

type VersionColumn =
  'name' | 'created_at' | 'status' | 'f1_aspect' | 'f1_sentiment' | 'ece' | 't' | 'tau'
const VERSION_COLUMNS: SortColumn<VersionColumn>[] = [
  { key: 'name', label: 'Phiên bản', kind: 'text' },
  { key: 'created_at', label: 'Ngày tạo', kind: 'date' },
  { key: 'status', label: 'Trạng thái', kind: 'number', ends: ['ứng viên', 'ngừng dùng'] },
  { key: 'f1_aspect', label: 'F1 khía cạnh', kind: 'number' },
  { key: 'f1_sentiment', label: 'F1 cảm xúc', kind: 'number' },
  { key: 'ece', label: 'ECE', kind: 'number' },
  { key: 't', label: 'T', kind: 'number' },
  { key: 'tau', label: 'τ', kind: 'number' },
]
const VERSION_STATUSES = Object.keys(MODEL_STATUS_LABELS)
const VERSION_VALUES: Record<VersionColumn, (m: ModelVersion) => SortValue> = {
  name: (m) => m.name,
  created_at: (m) => m.created_at,
  status: (m) => VERSION_STATUSES.indexOf(m.status),
  f1_aspect: (m) => m.metrics.aspect_macro_f1,
  f1_sentiment: (m) => m.metrics.sentiment_macro_f1,
  ece: (m) => m.metrics.ece,
  t: (m) => m.params.temperature,
  tau: (m) => m.params.tau,
}

function VersionsTable({ versions }: { versions: ModelVersion[] }) {
  const paging = useListParams({ defaultSize: 10, columns: VERSION_COLUMNS })
  const newestFirst = [...versions].sort((a, b) => b.created_at.localeCompare(a.created_at))
  return (
    <section aria-labelledby="h-ver" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 id="h-ver" className="h2">
          Các phiên bản
        </h2>
        <SortBar list={paging} columns={VERSION_COLUMNS} initial="Mới nhất trước" />
      </div>
      <div className="table-scroll">
        <table className="w-full min-w-[900px] border-collapse">
          <thead>
            <tr className="bg-page text-left text-ink-2">
              {/* Ngày tạo nằm chung ô với tên phiên bản, sắp xếp bằng ô chọn. */}
              {VERSION_COLUMNS.filter((c) => c.key !== 'created_at').map((c) => (
                <SortableTh key={c.key} list={paging} column={c} />
              ))}
              <th scope="col" className="px-3 py-3">
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pageRows(newestFirst, paging, VERSION_VALUES).map((m) => (
              <VersionRow key={m.id} model={m} />
            ))}
          </tbody>
        </table>
        <ListFooter inTable list={paging} total={versions.length} noun="phiên bản" />
      </div>
    </section>
  )
}

function VersionRow({ model }: { model: ModelVersion }) {
  const restore = useRestoreModel()
  const [confirming, setConfirming] = useState(false)
  const tone =
    model.status === 'active'
      ? 'bg-pos-bg text-pos-fg'
      : model.status === 'candidate'
        ? 'bg-warn-bg text-warn-fg'
        : 'bg-neu-bg text-neu-fg'
  return (
    <>
      <tr className="border-t border-line">
        <td className="px-3 py-3">
          <strong className="block">{model.name}</strong>
          <span className="text-[13px] text-muted">Tạo ngày {formatDate(model.created_at)}</span>
        </td>
        <td className="px-3 py-3">
          <span
            className={`rounded-md px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap ${tone}`}
          >
            {MODEL_STATUS_LABELS[model.status]}
          </span>
        </td>
        <td className="px-3 py-3">{num(model.metrics.aspect_macro_f1)}</td>
        <td className="px-3 py-3">
          {num(model.metrics.sentiment_macro_f1)}
          {model.metrics.sentiment_macro_f1_note && (
            <span className="block text-xs text-muted">
              {model.metrics.sentiment_macro_f1_note}
            </span>
          )}
        </td>
        <td className="px-3 py-3">
          {model.metrics.ece !== undefined ? num(model.metrics.ece, 3) : '—'}
        </td>
        <td className="px-3 py-3">{num(model.params.temperature)}</td>
        <td className="px-3 py-3">{num(model.params.tau)}</td>
        <td className="px-3 py-2.5 text-right whitespace-nowrap">
          {model.status === 'candidate' && (
            <Link to="/admin/runs" className="btn btn-pri btn-sm">
              Duyệt ở trang phê duyệt
            </Link>
          )}
          {model.status === 'retired' && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setConfirming(true)}
            >
              Khôi phục
            </button>
          )}
        </td>
      </tr>
      {confirming && (
        <tr>
          <td colSpan={8} className="px-3 pb-3">
            <div
              role="alertdialog"
              aria-label={`Khôi phục ${model.name}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-blk border-2 border-warn bg-warn-bg px-4 py-3 text-warn-fg"
            >
              <span>
                <strong>Khôi phục {model.name}?</strong> Phiên bản trở về ứng viên và phải qua đúng
                hai điểm duyệt như một mô hình mới trước khi số liệu công khai thay đổi.
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  className="btn border-0 bg-warn text-white"
                  disabled={restore.isPending}
                  onClick={() =>
                    restore.mutate({ id: model.id }, { onSuccess: () => setConfirming(false) })
                  }
                >
                  Xác nhận khôi phục
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setConfirming(false)}
                >
                  Hủy
                </button>
              </span>
            </div>
            {restore.error && (
              <p className="ferr mt-1.5 mb-0">{describeError(restore.error).message}</p>
            )}
          </td>
        </tr>
      )}
    </>
  )
}
