import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useCurrentUser, useLogout, usePendingCommentCount, usePendingOrderCount } from '@/api'
import { LogoMark, StoreIcon } from '@/components/icons'
import { BACKEND } from '@/config/backend'
import { PHASE2 } from '@/config/features'
import { ROLE_LABELS, type StaffAreaId } from '@/constants/roles'
import { STAFF_AREAS, type StaffNavItem } from './staff-nav'

/**
 * Khung trang chung của bốn khu nhân viên (mục 5.3.8): thanh điều hướng dọc nền tối, vùng nội
 * dung dạng bảng. Màn hình hẹp (NF-06): sidebar chuyển thành thanh ngang phía trên.
 */
export function StaffLayout({ area }: { area: StaffAreaId }) {
  const config = STAFF_AREAS[area]
  const items = config.items.filter(
    (item) => (!item.feature || PHASE2[item.feature]) && (!item.needs || BACKEND[item.needs]),
  )
  const { data: user } = useCurrentUser()
  const logout = useLogout()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen flex-col bg-page-staff md:flex-row">
      <aside className="shrink-0 bg-side text-side-fg md:w-[260px] md:py-6">
        <Link
          to={items[0]?.to ?? '/'}
          className="flex items-center gap-2.5 border-side-line px-6 py-4 text-[19px] font-bold text-white md:border-b md:pt-0 md:pb-5.5"
        >
          <LogoMark size={26} />
          Aspectra
          <span className="ml-0.5 rounded-md bg-side-active px-2 py-0.5 text-xs font-bold text-side-accent-soft">
            Quản trị
          </span>
        </Link>
        <nav
          aria-label={config.navLabel}
          className="flex overflow-x-auto md:flex-col md:overflow-visible md:py-3.5"
        >
          {items.map((item) => (
            <SideLink key={item.to} item={item} />
          ))}
          <Link
            to="/"
            className="flex min-h-11 shrink-0 items-center gap-3 border-transparent px-6 py-2.75 font-semibold whitespace-nowrap text-side-fg-muted md:mt-4.5 md:border-l-3"
          >
            <StoreIcon />
            Xem cửa hàng
          </Link>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-4 py-3 md:px-8">
          <span className="font-bold text-ink-2">{config.headerTitle}</span>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-bold">{user?.full_name}</span>
            {user && (
              <span className="rounded-md bg-sun px-2.5 py-0.75 text-xs font-bold tracking-[0.06em] text-on-sun uppercase">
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
        <main className="flex min-w-0 flex-col gap-5.5 px-4 pt-7 pb-10 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

/** Số mục đang chờ xử lý của từng mục menu. */
function useNavBadge(badge: StaffNavItem['badge']) {
  const pendingOrders = usePendingOrderCount(badge === 'pending_orders')
  const pendingComments = usePendingCommentCount(badge === 'pending_comments')
  if (badge === 'pending_orders') return pendingOrders
  if (badge === 'pending_comments') return pendingComments
  return undefined
}

function SideLink({ item }: { item: StaffNavItem }) {
  const count = useNavBadge(item.badge)
  return (
    <NavLink
      to={item.to}
      className={({ isActive }) =>
        `flex min-h-11 shrink-0 items-center gap-3 border-b-3 px-6 py-2.75 whitespace-nowrap md:border-b-0 md:border-l-3 ${
          isActive
            ? 'border-side-accent bg-side-active font-bold text-white'
            : 'border-transparent font-semibold text-side-fg-muted'
        }`
      }
    >
      {item.label}
      {count !== undefined && count > 0 && (
        <span
          className="ml-auto min-w-[22px] rounded-full bg-side-accent px-[7px] text-center text-xs font-bold text-side"
          aria-label={`${count} đang chờ xử lý`}
        >
          {count}
        </span>
      )}
    </NavLink>
  )
}
