import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { describeError, useLogin, useLogout } from '@/api'
import { SCREENS } from '@/app/screens'
import { AREA_ACCESS, ROLE_HOME, ROLE_LABELS } from '@/constants/roles'
import { useAuthStore } from '@/stores/auth-store'

type MockTools = { reset: () => void; seedDemo: () => Promise<void> }
const mockTools = () => (globalThis as { __aspectraMock?: MockTools }).__aspectraMock

const DEMO_ACCOUNTS: [string, string][] = [
  ['buyer@aspectra.test', 'Người mua · Nguyễn Văn Minh'],
  ['buyer2@aspectra.test', 'Người mua · Lê Thu Hà'],
  ['banhang@aspectra.test', 'Bán hàng · Trần Thị Lan'],
  ['quanly@aspectra.test', 'Ngành hàng · Đỗ Minh Quân'],
  ['cskh@aspectra.test', 'CSKH · Phạm Thu Trang'],
  ['cskh2@aspectra.test', 'CSKH · Võ Quốc An'],
  ['admin@aspectra.test', 'Quản trị · Lê Hoàng Nam'],
]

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
      <DemoTools />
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

/** Chuẩn bị buổi demo: nạp dữ liệu đủ trạng thái, đăng nhập nhanh theo vai trò. */
function DemoTools() {
  const tools = mockTools()
  const login = useLogin()
  const logout = useLogout()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [seeding, setSeeding] = useState(false)

  const signIn = (email: string) => {
    queryClient.clear()
    login.mutate(
      { email, password: 'matkhau123' },
      { onSuccess: (res) => void navigate(ROLE_HOME[res.role]) },
    )
  }

  return (
    <div className="flex flex-col gap-3 rounded-blk border border-line bg-page p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>Chuẩn bị demo</strong>
        {tools && (
          <span className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-pri btn-sm"
              disabled={seeding}
              onClick={() => {
                setSeeding(true)
                void tools.seedDemo()
              }}
            >
              {seeding ? 'Đang nạp…' : 'Nạp dữ liệu demo'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => tools.reset()}>
              Về dữ liệu mẫu ban đầu
            </button>
          </span>
        )}
      </div>
      <p className="m-0 text-[13px] text-ink-2">
        Dữ liệu demo gồm đơn ở đủ trạng thái: đã giao chờ viết đánh giá, chờ xác nhận, đang giao, đã
        hủy cần hoàn tiền, chờ thanh toán, và một đánh giá của người mua. Dữ liệu được giữ khi tải
        lại trang cho tới khi đóng tab. Mật khẩu chung <b>matkhau123</b>.
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Đăng nhập nhanh">
        {DEMO_ACCOUNTS.map(([email, label]) => (
          <button
            key={email}
            type="button"
            className="btn btn-out btn-sm"
            disabled={login.isPending}
            onClick={() => signIn(email)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() =>
            logout.mutate(undefined, {
              onSettled: () => {
                queryClient.clear()
                void navigate('/')
              },
            })
          }
        >
          Đăng xuất (khách)
        </button>
      </div>
      {login.error && <p className="ferr m-0">{describeError(login.error).message}</p>}
    </div>
  )
}
