import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router'
import { useBrands, useCurrentUser, useLogout } from '@/api'
import {
  CartIcon,
  ChevronDownIcon,
  FlaskIcon,
  LogoMark,
  MenuIcon,
  RecommendIcon,
  SearchIcon,
} from '@/components/icons'
import { ROLE_HOME } from '@/constants/roles'
import { isSessionValid, useAuthStore } from '@/stores/auth-store'

/** Hãng hiển thị khi API /brands chưa trả về (theo thiết kế MH-01). */
const FALLBACK_BRANDS = ['Samsung', 'Apple', 'Xiaomi', 'Oppo', 'Vsmart'].map((name, i) => ({
  id: i + 1,
  name,
}))

/** Khung trang khu mua sắm công khai: header xanh, thanh danh mục, footer. */
export function ShopLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <ShopHeader />
      <CategoryNav />
      <main className="ctn flex-1 pb-8">
        <Outlet />
      </main>
      <ShopFooter />
    </div>
  )
}

function ShopHeader() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [q, setQ] = useState(searchParams.get('q') ?? '')

  const onSearch = (event: FormEvent) => {
    event.preventDefault()
    const term = q.trim()
    void navigate(term ? `/?q=${encodeURIComponent(term)}` : '/')
  }

  return (
    <header className="sticky top-0 z-50 bg-primary text-white">
      <div className="ctn flex h-16 items-center gap-3">
        <Link to="/" className="mr-1 flex items-center gap-2 text-xl font-bold whitespace-nowrap">
          <LogoMark />
          Aspectra
        </Link>
        <Link
          to="/"
          className="flex h-10 items-center gap-1.5 rounded-ctl bg-white/16 px-3 font-semibold whitespace-nowrap"
        >
          <MenuIcon size={18} />
          Danh mục
        </Link>
        <form
          role="search"
          onSubmit={onSearch}
          className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-ctl bg-white py-0 pr-1 pl-3"
        >
          <SearchIcon size={18} className="text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Bạn tìm điện thoại gì? Ví dụ: Galaxy A51"
            aria-label="Tìm sản phẩm"
            className="min-w-0 flex-1 border-0 bg-transparent text-ink outline-0"
          />
          <button
            type="submit"
            className="h-8 cursor-pointer rounded-md border-0 bg-ink px-3.5 font-semibold whitespace-nowrap text-white"
          >
            Tìm
          </button>
        </form>
        <HeaderLink to="/recommend" icon={<RecommendIcon />} label="Gợi ý" sub="theo khía cạnh" />
        {/* GĐ2: hiển thị số lượng giỏ hàng ở badge */}
        <HeaderLink to="/cart" icon={<CartIcon size={22} />} label="Giỏ hàng" />
        <AccountMenu />
      </div>
    </header>
  )
}

function HeaderLink(props: { to: string; icon: ReactNode; label: string; sub?: string }) {
  return (
    <NavLink
      to={props.to}
      className={({ isActive }) =>
        `flex h-10 items-center gap-1.5 rounded-ctl px-2.5 leading-tight font-medium whitespace-nowrap ${
          isActive ? 'bg-white/18 font-semibold' : ''
        }`
      }
    >
      {props.icon}
      <span>
        {props.label}
        {props.sub && (
          <small className="block text-[11px] font-normal opacity-85">{props.sub}</small>
        )}
      </span>
    </NavLink>
  )
}

function AccountMenu() {
  const hasSession = useAuthStore(isSessionValid)
  const { data: user } = useCurrentUser()
  const logout = useLogout()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  if (!hasSession) {
    return (
      <Link
        to="/login"
        className="flex h-10 items-center rounded-ctl px-2.5 font-semibold whitespace-nowrap"
      >
        Đăng nhập
      </Link>
    )
  }

  const name = user?.full_name ?? 'Tài khoản'
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex h-10 cursor-pointer items-center gap-1.5 rounded-ctl border-0 bg-transparent px-2.5 leading-tight font-medium text-white"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-white text-[13px] font-bold text-primary">
          {name.charAt(0).toUpperCase()}
        </span>
        <span className="text-left">
          {name.split(' ').at(-1)}
          <small className="block text-[11px] font-normal opacity-85">Tài khoản</small>
        </span>
        <ChevronDownIcon />
      </button>
      {open && (
        <div
          className="absolute right-0 mt-1 flex w-52 flex-col rounded-ctl border border-line bg-white py-1 text-ink shadow-lg"
          onMouseLeave={() => setOpen(false)}
        >
          {user && user.role !== 'buyer' && (
            <Link to={ROLE_HOME[user.role]} className="px-4 py-2 hover:bg-page">
              Vào trang quản trị
            </Link>
          )}
          <Link to="/account/orders" className="px-4 py-2 hover:bg-page">
            Đơn hàng của tôi
          </Link>
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent px-4 py-2 text-left hover:bg-page"
            onClick={() =>
              logout.mutate(undefined, { onSettled: () => void navigate('/', { replace: true }) })
            }
          >
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  )
}

function CategoryNav() {
  const { data: brands } = useBrands()
  const [searchParams] = useSearchParams()
  const activeBrand = searchParams.get('brand_id')
  const items = brands ?? FALLBACK_BRANDS

  const linkClass = (active: boolean) =>
    `flex h-10 items-center gap-1.5 px-2.5 font-medium whitespace-nowrap ${
      active
        ? 'font-semibold text-primary-strong shadow-[inset_0_-2px_var(--color-primary)]'
        : 'text-ink-2'
    }`

  return (
    <nav aria-label="Danh mục" className="border-b border-line bg-white">
      <div className="ctn flex h-10 items-center gap-0.5 text-[13px]">
        <Link to="/" className={linkClass(!activeBrand)}>
          Điện thoại
        </Link>
        {items.map((b) => (
          <Link
            key={b.id}
            to={`/?brand_id=${b.id}`}
            className={linkClass(activeBrand === String(b.id))}
          >
            {b.name}
          </Link>
        ))}
        <span className="flex-1" />
        <Link to="/analyze" className={linkClass(false)}>
          <FlaskIcon />
          Phân tích tức thời
        </Link>
        <Link to="/account/orders" className={linkClass(false)}>
          Đơn hàng của tôi
        </Link>
        <Link to="/support" className={linkClass(false)}>
          Hỗ trợ
        </Link>
      </div>
    </nav>
  )
}

function ShopFooter() {
  const col = 'flex flex-col'
  const link = 'py-[3px] text-[13px] text-ink-2'
  return (
    <footer className="mt-6 border-t border-line bg-white">
      <div className="ctn grid grid-cols-[1.4fr_1fr_1fr_1fr] gap-8 pt-8 pb-6">
        <div>
          <Link to="/" className="flex items-center gap-2 text-lg font-bold">
            <LogoMark inverted={false} />
            Aspectra
          </Link>
          <p className="mt-2.5 max-w-80 text-[13px] text-muted">
            Tán sắc ngôi sao. Mỗi số liệu khen, chê theo khía cạnh đều dẫn về đánh giá thật của
            người mua.
          </p>
        </div>
        <div className={col}>
          <h4 className="mb-2.5 text-sm font-bold">Mua sắm</h4>
          <Link to="/" className={link}>
            Điện thoại
          </Link>
          <Link to="/recommend" className={link}>
            Gợi ý theo khía cạnh
          </Link>
          <Link to="/analyze" className={link}>
            Phân tích tức thời
          </Link>
        </div>
        <div className={col}>
          <h4 className="mb-2.5 text-sm font-bold">Hỗ trợ khách hàng</h4>
          <span className={link}>Hướng dẫn mua hàng</span>
          <span className={link}>Chính sách đổi trả</span>
          <span className={link}>Chính sách bảo hành</span>
          <Link to="/support" className={link}>
            Gửi yêu cầu hỗ trợ
          </Link>
        </div>
        <div className={col}>
          <h4 className="mb-2.5 text-sm font-bold">Tài khoản</h4>
          <Link to="/login" className={link}>
            Đăng nhập, đăng ký
          </Link>
          <Link to="/cart" className={link}>
            Giỏ hàng
          </Link>
          <Link to="/account/orders" className={link}>
            Đơn hàng của tôi
          </Link>
        </div>
      </div>
      <div className="ctn">
        {/* Báo cáo mục 4.1.4: phải ghi rõ trên giao diện rằng danh mục là dữ liệu mô phỏng. */}
        <div className="flex justify-between gap-3 border-t border-line py-3.5 text-xs text-muted">
          <span>
            © 2026 Aspectra. Sản phẩm học thuật: danh mục sản phẩm là dữ liệu mô phỏng, thanh toán
            trực tuyến là giả lập.
          </span>
          <span className="flex gap-5">
            <span>Điều khoản sử dụng</span>
            <span>Chính sách bảo mật</span>
          </span>
        </div>
      </div>
    </footer>
  )
}
