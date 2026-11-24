import { Link } from 'react-router'
import { SCREENS } from '@/app/screens'
import { useAuthStore } from '@/stores/auth-store'

/**
 * Chỉ có khi chạy dev: /dev/screens — mục lục mọi màn hình, để nhảy nhanh tới từng màn
 * và theo dõi tiến độ. Tài khoản mẫu của mock xem ở src/mocks/data/users.ts.
 */
export default function DevScreensPage() {
  const role = useAuthStore((s) => s.role)
  const rows = Object.values(SCREENS)
  const done = rows.filter((s) => s.status === 'done').length

  return (
    <section className="blk mt-4 flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="h1">Mục lục màn hình (dev)</h1>
        <span className="text-[13px] text-muted">
          {done}/{rows.length} màn đã xong · vai trò hiện tại: <b>{role ?? 'khách'}</b>
        </span>
      </div>
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="bg-page text-left text-ink-2">
            {['Mã', 'Màn hình', 'Đường dẫn', 'GĐ', 'Use case', 'Trạng thái'].map((h) => (
              <th key={h} className="border-b border-line px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const href = s.path.replace(/:\w+/g, (m) => (m === ':productId' ? '1' : 'demo'))
            return (
              <tr key={s.code} className="border-b border-line">
                <td className="px-3 py-2 font-semibold">{s.code}</td>
                <td className="px-3 py-2">
                  <Link to={href} className="link">
                    {s.title}
                  </Link>
                </td>
                <td className="px-3 py-2 font-mono text-xs">{s.path}</td>
                <td className="px-3 py-2">{s.phase}</td>
                <td className="px-3 py-2">{s.useCases.join(', ')}</td>
                <td className="px-3 py-2">
                  <span
                    className={`pill ${s.status === 'done' ? 'p-pos' : s.status === 'in-progress' ? 'p-neu' : 'p-unc'}`}
                  >
                    {s.status}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
