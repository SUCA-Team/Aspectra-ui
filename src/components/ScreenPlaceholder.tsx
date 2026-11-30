import { SCREENS, type ScreenCode } from '@/app/screens'

/**
 * Khung tạm cho màn hình chưa hiện thực: nhắc lại use case, endpoint, thành phần chính và các
 * trạng thái theo báo cáo Bảng 5.52, cùng chỗ board thiết kế còn lệch. Xóa component này khỏi
 * page khi bắt đầu dựng giao diện thật.
 */
export function ScreenPlaceholder({ code }: { code: ScreenCode }) {
  const s = SCREENS[code]
  return (
    <section
      data-screen={s.code}
      className="blk mt-4 flex flex-col gap-4 border border-dashed border-line-strong"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="tag new">{s.code}</span>
        <h1 className="h1">{s.title}</h1>
        <span className={`tag ${s.phase === 1 ? 'new' : 'out'}`}>Giai đoạn {s.phase}</span>
        <span className="tag low">Chưa hiện thực</span>
      </div>

      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[180px_1fr]">
        <dt className="font-semibold text-ink-2">Use case / yêu cầu</dt>
        <dd>
          {s.useCases.join(', ')} · {s.requirements.join(', ')}
        </dd>
        <dt className="font-semibold text-ink-2">Endpoint</dt>
        <dd>
          <ul className="flex flex-col gap-0.5 font-mono text-[13px]">
            {s.endpoints.map((e) => (
              <li key={e}>/api/v1 · {e}</li>
            ))}
          </ul>
        </dd>
        <dt className="font-semibold text-ink-2">Thành phần chính</dt>
        <dd>{s.components}</dd>
        <dt className="font-semibold text-ink-2">Trạng thái cần làm</dt>
        <dd>
          <ul className="flex flex-wrap gap-1.5">
            {s.states.map((st) => (
              <li key={st} className="pill p-unc">
                {st}
              </li>
            ))}
          </ul>
        </dd>
        {s.designNotes && (
          <>
            <dt className="font-semibold text-ink-2">Board còn lệch</dt>
            <dd>
              <ul className="note warn flex-col gap-1">
                {s.designNotes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </dd>
          </>
        )}
        <dt className="font-semibold text-ink-2">File thiết kế</dt>
        <dd className="font-mono text-[13px]">
          {s.designFile ? `docs/design/screens/${s.designFile}` : 'Chưa có trên board'}
        </dd>
      </dl>
    </section>
  )
}
