import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useCurrentUser, useLogout } from '@/api'
import { LogoMark, StoreIcon } from '@/components/icons'
import { AREA_ACCESS, ROLE_LABELS } from '@/constants/roles'
import { STAFF_AREAS, type StaffArea } from './staff-nav'

/** Khung trang khu quản trị: sidebar tối + header trắng có tên, vai trò, đăng xuất. */
export function StaffLayout({ area }: { area: StaffArea['id'] }) {
  const config = STAFF_AREAS[area]
  const { data: user } = useCurrentUser()
  const logout = useLogout()
  const navigate = useNavigate()

  // Các khu khác mà vai trò hiện tại cũng được vào (ví dụ CSKH vừa ở khu CSKH vừa xử lý đơn).
  const otherAreas = user
    ? Object.values(STAFF_AREAS).filter(
        (a) => a.id !== area && AREA_ACCESS[a.id].includes(user.role),
      )
    : []

  return (
    <div className="flex min-h-screen bg-page-staff text-base leading-[1.55]">
      <aside className="w-[260px] shrink-0 bg-side py-6 text-side-fg">
        <Link
          to={config.items[0]?.to ?? '/'}
          className="flex items-center gap-2.5 border-b border-side-line px-6 pb-5.5 text-[19px] font-extrabold text-white"
        >
          <LogoMark size={26} />
          Aspectra
          <span className="ml-0.5 rounded-md bg-side-active px-2 py-0.5 text-xs font-bold text-side-accent-soft">
            Quản trị
          </span>
        </Link>
        <nav aria-label={config.navLabel} className="flex flex-col py-3.5">
          {config.items.map((item) => (
            <SideLink key={item.to} to={item.to} label={item.label} />
          ))}
          {otherAreas.map((a) => (
            <div key={a.id} className="mt-4 flex flex-col">
              <span className="px-6 pb-1 text-xs font-bold tracking-wider text-side-fg-muted uppercase">
                {a.navLabel}
              </span>
              {a.items.map((item) => (
                <SideLink key={item.to} to={item.to} label={item.label} />
              ))}
            </div>
          ))}
          <Link
            to="/"
            className="mt-4.5 flex items-center gap-3 border-l-3 border-transparent px-6 py-2.75 font-semibold text-side-fg-muted"
          >
            <StoreIcon />
            Xem cửa hàng
          </Link>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-8 py-3">
          <span className="font-bold text-ink-2">{config.headerTitle}</span>
          <div className="flex items-center gap-3 text-[15px]">
            <span className="font-bold">{user?.full_name}</span>
            {user && (
              <span className="rounded-md bg-primary-tint px-2.5 py-0.75 text-xs font-extrabold tracking-[0.06em] text-primary-strong uppercase">
                {ROLE_LABELS[user.role]}
              </span>
            )}
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() =>
                logout.mutate(undefined, {
                  onSettled: () => void navigate('/login', { replace: true }),
                })
              }
            >
              Đăng xuất
            </button>
          </div>
        </header>
        <main className="flex flex-col gap-5.5 px-8 pt-7 pb-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function SideLink({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 border-l-3 px-6 py-2.75 ${
          isActive
            ? 'border-side-accent bg-side-active font-bold text-white'
            : 'border-transparent font-semibold text-side-fg-muted'
        }`
      }
    >
      {label}
    </NavLink>
  )
}
