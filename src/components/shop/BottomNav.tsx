import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { useCartCount } from '@/api'
import { CartIcon, HomeIcon, MenuIcon, RecommendIcon, UserIcon } from '@/components/icons'
import { isStaffRole, ROLE_HOME } from '@/constants/roles'
import { OPEN_CATEGORIES } from '@/lib/dock'
import { isSessionValid, useAuthStore } from '@/stores/auth-store'

/** Trang đặt hàng và thanh toán chỉ giữ một việc: không hiện thanh điều hướng. */
const HIDDEN = ['/checkout', '/payment']

/** Thanh điều hướng dưới màn hình điện thoại. */
export function BottomNav() {
  const { pathname } = useLocation()
  const hasSession = useAuthStore(isSessionValid)
  const role = useAuthStore((s) => s.role)
  const cartCount = useCartCount()
  if (HIDDEN.some((p) => pathname.startsWith(p))) return null

  const staff = isStaffRole(role)
  const account = !hasSession ? '/login' : staff && role ? ROLE_HOME[role] : '/account/orders'
  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="grid auto-cols-fr grid-flow-col border-t border-line bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_18px_-10px_rgb(27_53_101/0.35)] md:hidden"
    >
      <Item to="/" icon={<HomeIcon size={22} />} label="Trang chủ" end />
      <button
        type="button"
        className={ITEM}
        onClick={() => window.dispatchEvent(new Event(OPEN_CATEGORIES))}
      >
        <MenuIcon size={22} />
        Danh mục
      </button>
      <Item to="/recommend" icon={<RecommendIcon size={22} />} label="Gợi ý" />
      {!staff && (
        <Item to="/cart" icon={<CartIcon size={22} />} label="Giỏ hàng" badge={cartCount} />
      )}
      <Item to={account} icon={<UserIcon size={22} />} label="Tài khoản" />
    </nav>
  )
}

const ITEM =
  'relative flex min-h-15 cursor-pointer flex-col items-center justify-center gap-0.5 border-0 bg-transparent text-[11px] font-semibold text-ink-2'

function Item(props: {
  to: string
  icon: ReactNode
  label: string
  badge?: number
  end?: boolean
}) {
  return (
    <NavLink
      to={props.to}
      end={props.end}
      className={({ isActive }) =>
        `${ITEM} ${isActive ? 'font-bold !text-primary shadow-[inset_0_3px_var(--color-sun-strong)]' : ''}`
      }
    >
      {props.icon}
      {props.label}
      {props.badge !== undefined && props.badge > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-1.5 left-[calc(50%+6px)] inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-price px-1 text-[11px] font-bold text-white"
        >
          {props.badge}
        </span>
      )}
      {/* Tên đọc lấy từ chữ hiển thị (không dùng aria-label khác chữ trên nút, WCAG 2.5.3). */}
      {props.badge !== undefined && props.badge > 0 && (
        <span className="sr-only">, {props.badge} sản phẩm</span>
      )}
    </NavLink>
  )
}
