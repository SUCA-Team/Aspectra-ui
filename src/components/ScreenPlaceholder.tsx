import { SCREENS, type ScreenCode } from '@/app/screens'

/**
 * Khung tạm cho màn hình chưa hiện thực: nhắc lại use case, endpoint và các trạng thái
 * mà thiết kế đã vẽ. Xóa component này khỏi page khi bắt đầu dựng giao diện thật.
 */
export function ScreenPlaceholder({ code }: { code: ScreenCode }) {
  const s = SCREENS[code]
  return (
    <section className="blk mt-4 flex flex-col gap-4 border border-dashed border-line-strong">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rk top">{s.code}</span>
        <h1 className="h1">{s.title}</h1>
        <span className={`tag ${s.phase === 1 ? 'new' : 'out'}`}>Giai đoạn {s.phase}</span>
        <span className="tag low">Chưa hiện thực</span>
      </div>

      <dl className="grid grid-cols-[160px_1fr] gap-x-4 gap-y-2 text-[13px]">
        <dt className="font-semibold text-ink-2">Use case / yêu cầu</dt>
        <dd>
          {s.useCases.join(', ')} · {s.requirements.join(', ')}
        </dd>
        <dt className="font-semibold text-ink-2">Endpoint</dt>
        <dd>
          {s.endpoints.length > 0 ? (
            <ul className="flex flex-col gap-0.5 font-mono text-xs">
              {s.endpoints.map((e) => (
                <li key={e}>/api/v1 · {e}</li>
              ))}
            </ul>
          ) : (
            <span className="text-muted">Chờ đặc tả Giai đoạn 2 (báo cáo Phụ lục C)</span>
          )}
        </dd>
        <dt className="font-semibold text-ink-2">Trạng thái thiết kế</dt>
        <dd>
          {s.designStates.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {s.designStates.map((st) => (
                <li key={st} className="pill p-unc">
                  {st}
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-muted">Một trạng thái</span>
          )}
        </dd>
        <dt className="font-semibold text-ink-2">File thiết kế</dt>
        <dd className="font-mono text-xs">docs/design/screens/{s.designFile}</dd>
      </dl>
    </section>
  )
}
