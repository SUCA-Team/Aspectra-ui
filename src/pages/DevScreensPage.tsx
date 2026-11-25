import { Link } from 'react-router'
import { SCREENS } from '@/app/screens'
import { AREA_ACCESS, ROLE_LABELS } from '@/constants/roles'
import { useAuthStore } from '@/stores/auth-store'

const AREA_LABELS = {
  shop: 'Mua sắm',
  account: 'Tài khoản người mua',
  sales: 'Bán hàng',
  category: 'Ngành hàng',
  cs: 'CSKH',
  admin: 'Quản trị',
} as const

/**
 * Chỉ có khi chạy dev: /dev/screens — mục lục mọi màn hình, để nhảy nhanh tới từng màn và theo
 * dõi tiến độ. Mỗi khu chỉ vào được bằng đúng vai trò; tài khoản mẫu xem README.
 */
export default function DevScreensPage() {
  const role = useAuthStore((s) => s.role)
  const rows = Object.values(SCREENS).sort((a, b) => a.code.localeCompare(b.code))
  const done = rows.filter((s) => s.status === 'done').length

  return (
    <section className="blk mt-4 flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="h1">Mục lục màn hình (dev)</h1>
        <span className="text-sm text-muted">
          {done}/{rows.length} màn đã xong · vai trò hiện tại:{' '}
          <b>{role ? ROLE_LABELS[role] : 'khách'}</b>
        </span>
      </div>
      <div className="note info items-center justify-between">
        <span>
          Dữ liệu mock (giỏ, đơn, phiên đăng nhập) được giữ khi tải lại trang, cho tới khi đóng tab.
          Tài khoản mẫu: xem README, mật khẩu chung <b>matkhau123</b>.
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() =>
            (globalThis as { __aspectraMock?: { reset: () => void } }).__aspectraMock?.reset()
          }
        >
          Về dữ liệu mẫu ban đầu
        </button>
      </div>
      <div className="table-scroll">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="bg-page text-left text-ink-2">
              {['Mã', 'Màn hình', 'Đường dẫn', 'Khu (vai trò)', 'GĐ', 'Use case', 'Trạng thái'].map(
                (h) => (
                  <th key={h} className="border-b border-line px-3 py-2 font-semibold">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const href = s.path.replace(/:\w+/g, '1')
              const roles = s.area === 'shop' ? 'mọi vai trò' : AREA_ACCESS[s.area].join(', ')
              return (
                <tr key={s.code} className="border-b border-line">
                  <td className="px-3 py-2 font-semibold">{s.code}</td>
                  <td className="px-3 py-2">
                    <Link to={href} className="link">
                      {s.title}
                    </Link>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{s.path}</td>
                  <td className="px-3 py-2">
                    {AREA_LABELS[s.area]} <span className="text-muted">({roles})</span>
                  </td>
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
      </div>
    </section>
  )
}
