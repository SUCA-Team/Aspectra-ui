import { BACKEND } from '@/config/backend'
import { useState } from 'react'
import {
  ApiError,
  describeError,
  useCreateRun,
  useModelDecision,
  useModels,
  useRunDecision,
  useRunDiff,
  useRuns,
  useRunSchedule,
  useUpdateRunSchedule,
  type AnalysisRun,
  type ModelVersion,
  type RunDiffReport,
  type RunSchedule,
} from '@/api'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { SortableTh } from '@/components/ui/SortableTh'
import { SortBar } from '@/components/ui/SortBar'
import { ASPECT_CODES, ASPECT_LABELS, POLARITY_META } from '@/constants/aspects'
import { RUN_STATUS_LABELS, type RunStatus } from '@/constants/orders'
import { formatDateTime, formatPercent } from '@/lib/format'
import type { SortColumn } from '@/lib/sort'
import { pageRows, useListParams, useListState } from '@/lib/use-list'

/**
 * MH-23 · Hệ thống: phân tích lại và phê duyệt — UC21, UC22, UC23 (Bảng 5.52).
 * Chạy phân tích ngay; đặt lịch chạy hằng ngày (bật, tắt, đổi giờ); tiến trình bốn bước của chu kỳ
 * cập nhật mô hình (QT-04): điểm duyệt 1 so sánh chỉ số → chạy lại toàn bộ (tiến độ) → điểm duyệt 2
 * với báo cáo khác biệt, mẫu đảo cực và xác nhận đã kiểm tay → đã công bố; lịch sử lượt chạy.
 * Duyệt mô hình và duyệt công bố đều có bước xác nhận. Trạng thái riêng: chờ duyệt mô hình, đang
 * chạy lại, chờ duyệt công bố, đã công bố.
 */

/** Phiên bản chưa có số đo (mô hình giả) hiện gạch ngang. */
const num = (n: number | undefined, digits = 2) =>
  n === undefined ? '—' : n.toFixed(digits).replace('.', ',')

type Step = 0 | 1 | 2 | 3

export default function AnalysisRunsPage() {
  // Backend chưa có danh sách phiên bản (BE-23): bỏ điểm duyệt 1, tên mô hình lấy từ lượt chạy.
  const models = useModels(BACKEND.models)
  const runs = useRuns()

  if ((BACKEND.models && models.isError) || runs.isError) {
    return (
      <div data-screen="MH-23">
        <ErrorNote error={models.error ?? runs.error} onRetry={() => void runs.refetch()} />
      </div>
    )
  }
  if ((BACKEND.models && !models.data) || !runs.data) {
    return <div data-screen="MH-23" className="blk h-96 animate-pulse" aria-busy="true" />
  }

  const items = models.data?.items ?? []
  const active = items.find((m) => m.status === 'active')
  const candidate = items.find((m) => m.status === 'candidate')
  const running = runs.data.find((r) => r.status === 'running')
  const pending = runs.data.find((r) => r.status === 'pending_publish')
  const latestFull = runs.data.filter((r) => r.full_rerun).sort((a, b) => b.id - a.id)[0]
  const step: Step | null = candidate
    ? 0
    : running?.full_rerun
      ? 1
      : pending
        ? 2
        : latestFull?.status === 'published'
          ? 3
          : null
  const cycleRun = running ?? pending ?? latestFull
  const modelName = (id: number) =>
    items.find((m) => m.id === id)?.name ??
    runs.data.find((r) => r.model_id === id && r.model_name)?.model_name ??
    `#${id}`

  return (
    <div data-screen="MH-23" className="flex flex-col gap-5.5">
      <Header running={running} />

      <section aria-labelledby="h-cycle" className="blk flex flex-col gap-4.5 p-6">
        <h2 id="h-cycle" className="h2">
          {step === 0 && candidate && active
            ? `Cập nhật mô hình ${active.name} → ${candidate.name}`
            : cycleRun && step !== null
              ? `Chu kỳ cập nhật mô hình ${modelName(cycleRun.model_id)}`
              : 'Chu kỳ cập nhật mô hình'}
        </h2>
        {step === null ? (
          <p className="m-0 text-ink-2">
            Không có chu kỳ cập nhật nào đang chờ. Khi có phiên bản ứng viên mới, điểm duyệt 1 hiện
            ở đây.
          </p>
        ) : (
          <>
            <CycleSteps step={step} runId={cycleRun?.id} />
            {step === 0 && candidate && active && <Gate1 active={active} candidate={candidate} />}
            {step === 1 && running && (
              <Running run={running} onRefresh={() => void runs.refetch()} />
            )}
            {step === 2 && pending && <Gate2 run={pending} />}
            {step === 3 && latestFull && (
              <p role="status" className="note ok m-0">
                ✓ Đã công bố lượt #{latestFull.id}. Cửa hàng, bảng tổng quan và gợi ý đang dùng số
                liệu của {modelName(latestFull.model_id)}. Lượt trước được giữ lại để có thể quay
                lại.
              </p>
            )}
          </>
        )}
      </section>

      <RunHistory runs={runs.data} modelName={modelName} />
    </div>
  )
}

function Header({ running }: { running?: AnalysisRun }) {
  const create = useCreateRun()
  const [scope, setScope] = useState<'new' | 'all'>('new')
  const [done, setDone] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="title-page">Phân tích lại và phê duyệt</h1>
          <ScheduleEditor />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="run-scope">
            Phạm vi
          </label>
          <select
            id="run-scope"
            className="inp w-auto"
            value={scope}
            onChange={(e) => setScope(e.target.value as 'new' | 'all')}
          >
            <option value="new">Đánh giá mới</option>
            <option value="all">Toàn bộ dữ liệu</option>
          </select>
          <button
            type="button"
            className="btn btn-pri"
            disabled={create.isPending}
            onClick={() => {
              setDone(null)
              create.mutate(
                { scope },
                {
                  onSuccess: (run) =>
                    setDone(
                      run.status === 'published'
                        ? `Đã chạy và công bố lượt #${run.id} cho các đánh giá mới.`
                        : `Đã tạo lượt #${run.id}; kết quả cần duyệt công bố trước khi hiển thị.`,
                    ),
                },
              )
            }}
          >
            Chạy phân tích ngay
          </button>
        </div>
      </div>
      {done && (
        <p role="status" className="note ok m-0">
          {done}
        </p>
      )}
      {create.error && (
        <p role="alert" className="note err m-0">
          {create.error instanceof ApiError && create.error.code === 'RUN_IN_PROGRESS' && running
            ? `Đang có lượt #${running.id} chạy (${formatPercent(running.progress)}). Vui lòng chờ lượt đó xong.`
            : describeError(create.error).message}
        </p>
      )}
    </div>
  )
}

const cycleText = (days: number) => (days === 1 ? 'hằng ngày' : `${days} ngày một lần`)

/** Lịch chạy (UC21): bật, tắt, chu kỳ theo ngày, giờ chạy; lượt theo lịch chỉ gồm đánh giá mới. */
function ScheduleEditor() {
  const schedule = useRunSchedule()
  const save = useUpdateRunSchedule()
  const [editing, setEditing] = useState<RunSchedule | null>(null)
  if (!schedule.data) return null
  const s = schedule.data
  if (!editing) {
    return (
      <p className="mt-0.5 mb-0 text-sm text-muted">
        {s.enabled
          ? `Lịch tự động: ${s.run_time}, ${cycleText(s.interval_days)}, phân tích đánh giá mới bằng mô hình đang hoạt động.${s.next_run_at ? ` Lần kế tiếp: ${formatDateTime(s.next_run_at)}.` : ''}`
          : 'Lịch tự động đang tắt.'}{' '}
        <button
          type="button"
          className="link cursor-pointer border-0 bg-transparent p-0"
          onClick={() => setEditing(s)}
        >
          Đổi lịch
        </button>
      </p>
    )
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2.5 text-sm">
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={editing.enabled}
          onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
        />
        Chạy tự động, cứ
      </label>
      <input
        type="number"
        min={1}
        max={365}
        aria-label="Chu kỳ (ngày)"
        className="inp w-20"
        value={editing.interval_days}
        disabled={!editing.enabled}
        onChange={(e) => setEditing({ ...editing, interval_days: Number(e.target.value) })}
      />
      <span>ngày một lần, lúc</span>
      <input
        type="time"
        aria-label="Giờ chạy"
        className="inp w-auto"
        value={editing.run_time}
        disabled={!editing.enabled}
        onChange={(e) => setEditing({ ...editing, run_time: e.target.value })}
      />
      <button
        type="button"
        className="btn btn-pri btn-sm"
        disabled={save.isPending}
        onClick={() => save.mutate(editing, { onSuccess: () => setEditing(null) })}
      >
        Lưu lịch
      </button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
        Hủy
      </button>
      {save.error && <span className="ferr">{describeError(save.error).message}</span>}
    </div>
  )
}

function CycleSteps({ step, runId }: { step: Step; runId?: number }) {
  const labels: [string, string][] = [
    ['Duyệt mô hình mới', 'Điểm duyệt 1'],
    ['Chạy lại toàn bộ dữ liệu', runId && step >= 1 ? `Lượt #${runId}` : 'Sau điểm duyệt 1'],
    ['Duyệt công bố', 'Điểm duyệt 2'],
    ['Đã công bố', 'Cập nhật cửa hàng'],
  ]
  return (
    <ol
      aria-label="Tiến trình"
      className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 md:grid-cols-4"
    >
      {labels.map(([label, meta], i) => {
        const done = i < step || step === 3
        const cur = i === step && step < 3
        return (
          <li key={label} className="flex flex-col gap-2" aria-current={cur ? 'step' : undefined}>
            <span
              className={`h-1.5 rounded-full ${done ? 'bg-pos' : cur ? 'bg-primary' : 'bg-line'}`}
            />
            <span className={`text-[15px] ${done || cur ? 'font-bold text-ink' : 'text-muted'}`}>
              {done ? '✓ ' : ''}
              {label}
            </span>
            <span className="text-[13px] text-muted">{meta}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** Điểm duyệt 1 (UC22): so sánh chỉ số trên tập kiểm thử giữa phiên bản hiện hành và ứng viên. */
function Gate1({ active, candidate }: { active: ModelVersion; candidate: ModelVersion }) {
  const decide = useModelDecision()
  const [note, setNote] = useState('')
  const [confirm, setConfirm] = useState<'approve' | 'reject' | null>(null)
  const rows: [string, number | undefined, number | undefined, boolean][] = [
    ['F1 khía cạnh', active.metrics.aspect_macro_f1, candidate.metrics.aspect_macro_f1, true],
    [
      active.metrics.sentiment_macro_f1_note
        ? `F1 cảm xúc (${active.name}: ${active.metrics.sentiment_macro_f1_note})`
        : 'F1 cảm xúc',
      active.metrics.sentiment_macro_f1,
      candidate.metrics.sentiment_macro_f1,
      true,
    ],
    ['ECE sau hiệu chuẩn', active.metrics.ece, candidate.metrics.ece, false],
    ...ASPECT_CODES.filter(
      (a) =>
        active.metrics.per_aspect_f1?.[a] !== undefined &&
        candidate.metrics.per_aspect_f1?.[a] !== undefined,
    ).map(
      (a) =>
        [
          `F1 nhận diện · ${ASPECT_LABELS[a]}`,
          active.metrics.per_aspect_f1![a],
          candidate.metrics.per_aspect_f1![a],
          true,
        ] as [string, number, number, boolean],
    ),
  ]
  return (
    <div className="flex flex-col gap-3.5 rounded-blk border border-line p-5">
      <h3 className="h3">Điểm duyệt 1 · So sánh trên tập kiểm thử</h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-sm">
          <thead>
            <tr className="bg-page text-left text-ink-2">
              <th scope="col" className="px-3.5 py-2.5 font-bold">
                Chỉ số
              </th>
              <th scope="col" className="px-3.5 py-2.5 text-right font-bold">
                {active.name} hiện hành
              </th>
              <th scope="col" className="px-3.5 py-2.5 text-right font-bold">
                {candidate.name} mới
              </th>
              <th scope="col" className="px-3.5 py-2.5 text-right font-bold">
                Chênh lệch
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, a, b, higherBetter]) => {
              if (a === undefined || b === undefined) return null
              const d = b - a
              const better = higherBetter ? d >= 0 : d <= 0
              const digits = label.startsWith('ECE') ? 3 : 2
              return (
                <tr key={label} className="border-t border-line">
                  <td className="px-3.5 py-2.5">{label}</td>
                  <td className="px-3.5 py-2.5 text-right">{num(a, digits)}</td>
                  <td className="px-3.5 py-2.5 text-right">{num(b, digits)}</td>
                  <td
                    className={`px-3.5 py-2.5 text-right font-bold ${better ? 'text-pos-fg' : 'text-neg-fg'}`}
                  >
                    {d > 0 ? '+' : d < 0 ? '−' : '±'}
                    {num(Math.abs(d), digits)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <label className="field">
        <span className="text-[13px] font-semibold text-ink-2">Ghi chú duyệt</span>
        <input
          className="inp"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ví dụ: cải thiện cảm xúc, Giá cả giảm nhẹ trong biên dao động"
        />
      </label>
      {confirm ? (
        <div
          role="alertdialog"
          aria-label="Xác nhận điểm duyệt 1"
          className="flex flex-wrap items-center justify-between gap-3 rounded-blk border-2 border-warn bg-warn-bg px-4 py-3 text-warn-fg"
        >
          <span>
            {confirm === 'approve' ? (
              <>
                <strong>Duyệt đưa {candidate.name} vào vận hành?</strong> Hệ thống chạy lại toàn bộ
                đánh giá bằng {candidate.name}; cửa hàng vẫn dùng số liệu đang công bố cho tới điểm
                duyệt 2.
              </>
            ) : (
              <>
                <strong>
                  Giữ {active.name}, từ chối {candidate.name}?
                </strong>{' '}
                Ứng viên chuyển sang ngừng dùng.
              </>
            )}
          </span>
          <span className="flex gap-2">
            <button
              type="button"
              className="btn border-0 bg-warn text-white"
              disabled={decide.isPending}
              onClick={() =>
                decide.mutate(
                  {
                    id: candidate.id,
                    approve: confirm === 'approve',
                    note: note.trim() || undefined,
                  },
                  { onSettled: () => setConfirm(null) },
                )
              }
            >
              Xác nhận
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(null)}>
              Hủy
            </button>
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          <button type="button" className="btn btn-pri" onClick={() => setConfirm('approve')}>
            Duyệt đưa vào vận hành
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirm('reject')}>
            Giữ mô hình hiện hành
          </button>
        </div>
      )}
      {decide.error && <ErrorNote error={decide.error} />}
      <p className="m-0 text-[13px] text-muted">
        Sau khi duyệt, hệ thống chạy lại toàn bộ đánh giá bằng mô hình mới. Cửa hàng vẫn dùng số
        liệu đã công bố cho tới điểm duyệt 2.
      </p>
    </div>
  )
}

function Running({ run, onRefresh }: { run: AnalysisRun; onRefresh: () => void }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-blk border border-line p-5">
      <h3 className="h3">Lượt #{run.id} đang chạy lại toàn bộ dữ liệu</h3>
      <div
        className="sent h-3"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(run.progress * 100)}
        aria-label="Tiến độ chạy lại"
      >
        <span className="bg-primary" style={{ width: `${run.progress * 100}%` }} />
      </div>
      <span className="text-sm text-ink-2">
        {formatPercent(run.progress)} · bắt đầu lúc {formatDateTime(run.started_at)}
      </span>
      <button type="button" className="btn btn-ghost self-start" onClick={onRefresh}>
        Làm mới
      </button>
    </div>
  )
}

/** Điểm duyệt 2 (UC23): báo cáo khác biệt; đảo cực vượt ngưỡng thì bắt buộc xác nhận đã kiểm tay. */
function Gate2({ run }: { run: AnalysisRun }) {
  const diff = useRunDiff(run.id)
  const decide = useRunDecision()
  const [checked, setChecked] = useState(false)
  const [confirm, setConfirm] = useState<'publish' | 'reject' | null>(null)
  // Mỗi khía cạnh một dòng (tối đa mười) nên không cần chia trang.
  const changes = useListState<ChangeColumn>({ defaultSize: 50 })
  if (diff.isError) return <ErrorNote error={diff.error} onRetry={() => void diff.refetch()} />
  if (!diff.data) return <div className="h-48 animate-pulse rounded-ctl bg-page" />
  const d = diff.data
  const entered = d.enough_data_changes.filter((c) => c.entered).length
  const left = d.enough_data_changes.length - entered
  const mustCheck = d.sample_check_required

  return (
    <div className="flex flex-col gap-4 rounded-blk border border-line p-5">
      <h3 className="h3">Điểm duyệt 2 · Báo cáo khác biệt so với số liệu đang công bố</h3>
      <div className="grid gap-3 md:grid-cols-3">
        <DiffCard
          label="Sản phẩm đổi hạng"
          value={String(d.rank_changes)}
          note={`Biên độ lớn nhất: ${d.max_rank_shift} bậc`}
        />
        <DiffCard
          label="Bình luận đảo cực cảm xúc"
          value={formatPercent(d.polarity_flip_ratio, 1)}
          note={mustCheck ? '⚠ Vượt ngưỡng · cần kiểm tay mẫu' : 'Trong ngưỡng'}
          warn={mustCheck}
        />
        <DiffCard
          label="Đổi trạng thái đủ dữ liệu"
          value={String(d.enough_data_changes.length)}
          note={`${entered} vào, ${left} ra khỏi “chưa đủ dữ liệu”`}
        />
      </div>
      {d.top_changes.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-sm">
            <caption className="mb-1.5 text-left font-bold">
              Thay đổi sản phẩm đứng đầu theo khía cạnh
            </caption>
            <thead>
              <tr className="bg-page text-left text-ink-2">
                {CHANGE_COLUMNS.map((c) => (
                  <SortableTh key={c.key} list={changes} column={c} />
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows(d.top_changes, changes, {
                aspect: (t) => ASPECT_LABELS[t.aspect],
                before: (t) => t.before,
                after: (t) => t.after,
              }).map((t) => (
                <tr key={t.aspect} className="border-t border-line">
                  <td className="px-3.5 py-2.5">{ASPECT_LABELS[t.aspect]}</td>
                  <td className="px-3.5 py-2.5">{t.before}</td>
                  <td
                    className={`px-3.5 py-2.5 ${t.before !== t.after ? 'font-bold text-warn-fg' : ''}`}
                  >
                    {t.after}
                    {t.before !== t.after && ' · thay đổi'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {d.flip_samples.length > 0 && (
        <div className="flex flex-col gap-2 rounded-ctl bg-page-staff p-4">
          <FlipSamples samples={d.flip_samples} />
          {mustCheck && (
            <label className="mt-1 flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              Tôi đã kiểm tay mẫu ngẫu nhiên, kết quả mới hợp lý
            </label>
          )}
        </div>
      )}
      {confirm ? (
        <div
          role="alertdialog"
          aria-label="Xác nhận điểm duyệt 2"
          className="flex flex-wrap items-center justify-between gap-3 rounded-blk border-2 border-warn bg-warn-bg px-4 py-3 text-warn-fg"
        >
          <span>
            {confirm === 'publish' ? (
              <>
                <strong>Duyệt công bố lượt #{run.id}?</strong> Cửa hàng, bảng tổng quan và gợi ý
                chuyển sang số liệu mới.
              </>
            ) : (
              <>
                <strong>Từ chối lượt #{run.id}?</strong> Số liệu công khai giữ nguyên lượt đang công
                bố.
              </>
            )}
          </span>
          <span className="flex gap-2">
            <button
              type="button"
              className="btn border-0 bg-warn text-white"
              disabled={decide.isPending}
              onClick={() =>
                decide.mutate(
                  { id: run.id, publish: confirm === 'publish', sample_checked: checked },
                  { onSettled: () => setConfirm(null) },
                )
              }
            >
              Xác nhận
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(null)}>
              Hủy
            </button>
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            className="btn btn-pri"
            disabled={mustCheck && !checked}
            onClick={() => setConfirm('publish')}
          >
            Duyệt công bố
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirm('reject')}>
            Từ chối lượt này
          </button>
          {mustCheck && !checked && (
            <span className="self-center text-[13px] text-muted">
              Nút duyệt mở khi bạn xác nhận đã kiểm mẫu.
            </span>
          )}
        </div>
      )}
      {decide.error && <ErrorNote error={decide.error} />}
    </div>
  )
}

type ChangeColumn = 'aspect' | 'before' | 'after'
const CHANGE_COLUMNS: SortColumn<ChangeColumn>[] = [
  { key: 'aspect', label: 'Khía cạnh', kind: 'text' },
  { key: 'before', label: 'Đang công bố', kind: 'text' },
  { key: 'after', label: 'Sau khi chạy lại', kind: 'text' },
]
type FlipColumn = 'content' | 'aspect' | 'before' | 'after'
const FLIP_COLUMNS: SortColumn<FlipColumn>[] = [
  { key: 'aspect', label: 'Khía cạnh', kind: 'text' },
  { key: 'before', label: 'Cực trước', kind: 'text' },
  { key: 'after', label: 'Cực sau', kind: 'text' },
  { key: 'content', label: 'Nội dung', kind: 'text' },
]

function FlipSamples({ samples }: { samples: RunDiffReport['flip_samples'] }) {
  const paging = useListState<FlipColumn>({ defaultSize: 10 })
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <strong>Mẫu bình luận đảo cực để kiểm tay</strong>
        <SortBar list={paging} columns={FLIP_COLUMNS} initial="Mặc định" />
      </div>
      {pageRows(samples, paging, {
        content: (f) => f.content,
        aspect: (f) => ASPECT_LABELS[f.aspect],
        before: (f) => POLARITY_META[f.before].label,
        after: (f) => POLARITY_META[f.after].label,
      }).map((f) => (
        <div
          key={`${f.review_id}-${f.aspect}`}
          className="flex flex-wrap justify-between gap-2 text-sm"
        >
          <span>“{f.content}”</span>
          <span className="whitespace-nowrap">
            {ASPECT_LABELS[f.aspect]}:{' '}
            <span className="text-muted">{POLARITY_META[f.before].label}</span> →{' '}
            <b>{POLARITY_META[f.after].label}</b>
          </span>
        </div>
      ))}
      <ListFooter
        list={paging}
        total={samples.length}
        noun="bình luận"
        label="Phân trang mẫu đảo cực"
      />
    </>
  )
}

function DiffCard(props: { label: string; value: string; note: string; warn?: boolean }) {
  return (
    <div
      className={`rounded-blk px-4 py-3.5 ${props.warn ? 'border-2 border-warn bg-warn-bg' : 'bg-page-staff'}`}
    >
      <div className="text-sm text-muted">{props.label}</div>
      <div className="text-2xl font-bold">{props.value}</div>
      <div className={`text-[13px] ${props.warn ? 'font-bold text-warn-fg' : 'text-muted'}`}>
        {props.note}
      </div>
    </div>
  )
}

const RUN_TONE: Record<RunStatus, string> = {
  running: 'bg-primary-soft text-primary-strong',
  pending_publish: 'bg-warn-bg text-warn-fg',
  published: 'bg-pos-bg text-pos-fg',
  superseded: 'bg-neu-bg text-neu-fg',
  rejected: 'bg-neg-bg text-neg-fg',
  failed: 'bg-neg-bg text-neg-fg',
}

type RunColumn = 'id' | 'model' | 'started_at' | 'scope' | 'status'
const RUN_COLUMNS: SortColumn<RunColumn>[] = [
  { key: 'id', label: 'Lượt', kind: 'number' },
  { key: 'model', label: 'Mô hình', kind: 'text' },
  { key: 'started_at', label: 'Khởi tạo', kind: 'date' },
  { key: 'scope', label: 'Phạm vi', kind: 'number', ends: ['đánh giá mới', 'toàn bộ'] },
  { key: 'status', label: 'Trạng thái', kind: 'number', ends: ['đang chạy', 'thất bại'] },
]
const RUN_STATUSES = Object.keys(RUN_STATUS_LABELS)

function RunHistory({
  runs,
  modelName,
}: {
  runs: AnalysisRun[]
  modelName: (id: number) => string
}) {
  const paging = useListParams({ defaultSize: 10, columns: RUN_COLUMNS })
  return (
    <section aria-labelledby="h-runs" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 id="h-runs" className="h2">
          Lịch sử lượt phân tích
        </h2>
        <SortBar list={paging} columns={RUN_COLUMNS} initial="Mới nhất trước" />
      </div>
      <div className="table-scroll">
        <table className="w-full min-w-[760px] border-collapse">
          <thead>
            <tr className="bg-page text-left text-ink-2">
              {RUN_COLUMNS.map((c) => (
                <SortableTh key={c.key} list={paging} column={c} />
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows(runs, paging, {
              id: (r) => r.id,
              model: (r) => modelName(r.model_id),
              started_at: (r) => r.started_at,
              scope: (r) => r.full_rerun,
              status: (r) => RUN_STATUSES.indexOf(r.status),
            }).map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="px-3 py-3 font-bold">#{r.id}</td>
                <td className="px-3 py-3">{modelName(r.model_id)}</td>
                <td className="px-3 py-3 text-ink-2">{formatDateTime(r.started_at)}</td>
                <td className="px-3 py-3">
                  {r.full_rerun ? 'Toàn bộ dữ liệu' : 'Đánh giá mới'}
                  {r.scheduled && <span className="text-muted"> · tự động theo lịch</span>}
                </td>
                <td className="px-3 py-3">
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-[13px] font-bold ${RUN_TONE[r.status]}`}
                  >
                    {RUN_STATUS_LABELS[r.status]}
                    {r.status === 'running' && ` · ${formatPercent(r.progress)}`}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ListFooter
          inTable
          list={paging}
          total={runs.length}
          noun="lượt"
          label="Phân trang lượt phân tích"
        />
      </div>
    </section>
  )
}
