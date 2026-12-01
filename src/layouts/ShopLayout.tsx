import { useState, type FormEvent, type ReactNode } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
  ScrollRestoration,
} from 'react-router'
import { useBrands, useCartCount, useCurrentUser, useLogout } from '@/api'
import {
  CallIcon,
  CartIcon,
  ChatIcon,
  ChevronDownIcon,
  FlaskIcon,
  LogoMark,
  RecommendIcon,
  SearchIcon,
  UserIcon,
} from '@/components/icons'
import { BottomDock } from '@/components/shop/BottomDock'
import { CategoryMenu } from '@/components/shop/CategoryMenu'
import { FloatingActions } from '@/components/shop/FloatingActions'
import { PHONES } from '@/config/categories'
import { CONTACT, hotlineHref, zaloHref } from '@/config/contact'
import { PHASE2 } from '@/config/features'
import { isStaffRole, ROLE_HOME } from '@/constants/roles'
import { DockContext } from '@/lib/dock'
import { isSessionValid, useAuthStore } from '@/stores/auth-store'

/** Hãng hiển thị khi API /brands chưa trả về (theo thiết kế MH-01). */
const FALLBACK_BRANDS = ['Samsung', 'Apple', 'Xiaomi', 'Oppo', 'Vsmart'].map((name, i) => ({
  id: i + 1,
  name,
}))

/**
 * Khung trang khu mua sắm và khu tài khoản người mua (mục 5.3.8): thanh đầu trang gồm logo,
 * danh mục, ô tìm kiếm, lối vào trang gợi ý, giỏ hàng, tài khoản; hàng danh mục hãng; chân trang
 * đầy đủ; nội dung trong khung 1.200px.
 * Không đặt ghi chú trình diễn trên màn hình (mục 4.1.4). Ngoại lệ duy nhất: chân trang có một
 * dòng nhắc thanh toán trực tuyến là giả lập; chi tiết ở trang Điều khoản sử dụng (/terms).
 */
export function ShopLayout() {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  return (
    <DockContext value={slot}>
      <div className="flex min-h-screen flex-col bg-page pb-[var(--dock,0px)]">
        {/* Mở thẳng một địa chỉ thì key luôn là "default": nhớ theo đường dẫn để trang này không nhận vị
          trí cuộn của trang khác. */}
        <ScrollRestoration getKey={(l) => (l.key === 'default' ? l.pathname + l.search : l.key)} />
        <ShopHeader />
        <CategoryNav />
        <main className="ctn flex-1 pb-8">
          <Outlet />
        </main>
        <ShopFooter />
        <FloatingActions />
        <BottomDock slotRef={setSlot} />
      </div>
    </DockContext>
  )
}

/** Người mua hoặc khách — các vai trò nhân viên không dùng giỏ hàng / đơn hàng (API trả 403). */
function useIsShopper() {
  const role = useAuthStore((s) => s.role)
  return !isStaffRole(role)
}

function ShopHeader() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [q, setQ] = useState(searchParams.get('q') ?? '')
  const isShopper = useIsShopper()
  const cartCount = useCartCount()

  const onSearch = (event: FormEvent) => {
    event.preventDefault()
    const term = q.trim()
    void navigate(term ? `/?q=${encodeURIComponent(term)}` : '/')
  }

  return (
    <header className="sticky top-0 z-50 bg-primary text-white">
      <div className="ctn flex min-h-16 flex-wrap items-center gap-x-1 gap-y-2 py-2 sm:gap-x-3">
        <Link to="/" className="mr-1 flex items-center gap-2 text-xl font-bold whitespace-nowrap">
          <LogoMark />
          Aspectra
        </Link>
        <CategoryMenu />
        <form
          role="search"
          onSubmit={onSearch}
          className="order-last flex h-ctl w-full min-w-0 items-center gap-2 rounded-ctl bg-white py-0 pr-1 pl-3 lg:order-none lg:w-auto lg:flex-1"
        >
          <SearchIcon size={18} className="text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Bạn tìm ${PHONES.label.toLowerCase()} gì? Ví dụ: Galaxy A51`}
            aria-label="Tìm sản phẩm"
            className="min-w-0 flex-1 border-0 bg-transparent text-ink outline-0"
          />
          <button
            type="submit"
            className="h-8 cursor-pointer rounded-md border-0 bg-sun px-3.5 font-semibold whitespace-nowrap text-on-sun hover:bg-sun-strong"
          >
            Tìm
          </button>
        </form>
        <span className="flex-1 lg:hidden" />
        <HeaderLink
          to="/recommend"
          icon={<RecommendIcon />}
          label="Gợi ý"
          sub="theo khía cạnh"
          highlight
        />
        {isShopper && (
          <HeaderLink
            to="/cart"
            icon={<CartIcon size={22} />}
            label="Giỏ hàng"
            badge={cartCount}
            ariaLabel={`Giỏ hàng, ${cartCount} sản phẩm`}
          />
        )}
        <AccountMenu />
      </div>
    </header>
  )
}

function HeaderLink(props: {
  to: string
  icon: ReactNode
  label: string
  sub?: string
  badge?: number
  ariaLabel?: string
  /** Lối vào gợi ý nổi bật bằng nền vàng sao. */
  highlight?: boolean
}) {
  return (
    <NavLink
      to={props.to}
      aria-label={props.ariaLabel}
      className={({ isActive }) =>
        `relative flex h-ctl items-center gap-1.5 rounded-ctl px-2.5 leading-tight font-medium whitespace-nowrap ${
          props.highlight
            ? `bg-sun text-on-sun hover:bg-sun-strong ${isActive ? 'font-semibold' : ''}`
            : isActive
              ? 'bg-white/14 font-semibold'
              : ''
        }`
      }
    >
      {props.icon}
      {props.badge !== undefined && props.badge > 0 && (
        <span className="absolute -top-0.5 left-[17px] inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-white px-[5px] text-[11px] font-bold text-primary">
          {props.badge}
        </span>
      )}
      <span className="hidden sm:inline">
        {props.label}
        {props.sub && <small className="block text-[11px] font-normal">{props.sub}</small>}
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
        className="flex h-ctl items-center gap-1.5 rounded-ctl px-2.5 font-semibold whitespace-nowrap"
      >
        <UserIcon size={22} />
        <span className="max-sm:sr-only">Đăng nhập</span>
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
        aria-haspopup="menu"
        className="flex h-ctl cursor-pointer items-center gap-1.5 rounded-ctl border-0 bg-transparent px-2.5 leading-tight font-medium text-white"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-white text-[13px] font-bold text-primary">
          {(name.split(' ').at(-1) ?? name).charAt(0).toUpperCase()}
        </span>
        <span className="hidden text-left sm:inline">
          {name.split(' ').at(-1)}
          <small className="block text-[11px] font-normal opacity-85">Tài khoản</small>
        </span>
        <ChevronDownIcon />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1 flex w-56 flex-col rounded-ctl border border-line bg-white py-1 text-ink shadow-lg"
          onMouseLeave={() => setOpen(false)}
        >
          {user && isStaffRole(user.role) ? (
            <Link
              role="menuitem"
              to={ROLE_HOME[user.role]}
              className="flex min-h-11 items-center px-4 hover:bg-page"
            >
              Vào trang quản trị
            </Link>
          ) : (
            <Link
              role="menuitem"
              to="/account/orders"
              className="flex min-h-11 items-center px-4 hover:bg-page"
            >
              Đơn hàng của tôi
            </Link>
          )}
          <button
            role="menuitem"
            type="button"
            className="flex min-h-11 cursor-pointer items-center border-0 bg-transparent px-4 text-left hover:bg-page"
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
  // Chỉ trang chủ và danh mục mới có mục đang chọn; trang khác không sáng "Điện thoại".
  const onCatalog = useLocation().pathname === '/'
  const activeBrand = searchParams.get('brand_id')
  const allActive = onCatalog && !activeBrand
  const items = brands ?? FALLBACK_BRANDS
  const isShopper = useIsShopper()

  const linkClass = (active: boolean) =>
    `flex h-ctl shrink-0 items-center gap-1.5 px-2.5 font-medium whitespace-nowrap ${
      active
        ? 'font-semibold text-ink shadow-[inset_0_-3px_var(--color-sun-strong)]'
        : 'text-ink-2 hover:shadow-[inset_0_-3px_var(--color-sun)]'
    }`

  return (
    <nav aria-label="Danh mục" className="border-b border-line bg-white">
      {/* Màn hình hẹp: cuộn ngang thay vì xuống dòng (NF-06). */}
      <div className="ctn flex items-center gap-0.5 overflow-x-auto text-[13px]">
        <Link to="/" className={linkClass(allActive)} aria-current={allActive ? 'page' : undefined}>
          {PHONES.label}
        </Link>
        {items.map((b) => {
          const active = onCatalog && activeBrand === String(b.id)
          return (
            <Link
              key={b.id}
              to={`/?brand_id=${b.id}`}
              className={linkClass(active)}
              aria-current={active ? 'page' : undefined}
            >
              {b.name}
            </Link>
          )
        })}
        <span className="flex-1" />
        <Link to="/analyze" className={linkClass(false)}>
          <FlaskIcon />
          Phân tích tức thời
        </Link>
        {isShopper && (
          <Link to="/account/orders" className={linkClass(false)}>
            Đơn hàng của tôi
          </Link>
        )}
        {PHASE2.support && (
          <Link to="/support" className={linkClass(false)}>
            Hỗ trợ
          </Link>
        )}
      </div>
    </nav>
  )
}

function ShopFooter() {
  const col = 'flex flex-col'
  const link = 'py-1.5 text-sm text-primary-tint hover:text-white'
  return (
    <footer className="mt-6 border-t-4 border-sun bg-primary text-white">
      <div className="ctn grid grid-cols-2 gap-8 pt-8 pb-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold">
            <LogoMark />
            Aspectra
          </Link>
          <p className="mt-2.5 max-w-80 text-sm text-pretty text-primary-tint">
            Tán sắc ngôi sao. Mỗi số liệu khen, chê theo khía cạnh đều dẫn về đánh giá thật của
            người mua.
          </p>
          <ul className="mt-4 mb-0 flex list-none flex-col gap-2 p-0 text-sm">
            {CONTACT.hotline && (
              <FooterContact icon={<CallIcon size={18} />} label="Hotline" href={hotlineHref}>
                {CONTACT.hotline}
              </FooterContact>
            )}
            {CONTACT.zalo && (
              <FooterContact icon={<ChatIcon size={18} />} label="Zalo" href={zaloHref}>
                {CONTACT.zalo}
              </FooterContact>
            )}
          </ul>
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
          <Link to="/terms#mua-hang" className={link}>
            Hướng dẫn mua hàng
          </Link>
          <Link to="/terms#doi-tra" className={link}>
            Chính sách đổi trả
          </Link>
          <Link to="/terms#bao-hanh" className={link}>
            Chính sách bảo hành
          </Link>
          <Link to="/contact" className={link}>
            Liên hệ, gửi email
          </Link>
          {PHASE2.support && (
            <Link to="/support" className={link}>
              Gửi yêu cầu hỗ trợ
            </Link>
          )}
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
        <div className="flex flex-wrap gap-x-8 gap-y-3 border-t border-white/20 pt-3.5 pb-3.5 text-xs text-primary-tint max-lg:pb-20">
          <span>
            © 2026 Aspectra.{' '}
            <Link to="/terms#thanh-toan" data-testid="payment-notice">
              Thanh toán trực tuyến là giả lập, không có giao dịch tiền thật.
            </Link>
          </span>
          <span className="flex gap-5">
            <Link to="/terms">Điều khoản sử dụng</Link>
            <Link to="/terms#bao-mat">Chính sách bảo mật</Link>
          </span>
        </div>
      </div>
    </footer>
  )
}

/** Một kênh liên hệ ở chân trang; số mô phỏng thì chỉ hiện chữ. */
function FooterContact(props: { icon: ReactNode; label: string; href?: string; children: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className="flex-none text-sun">{props.icon}</span>
      <span className="text-primary-tint">{props.label}</span>
      {props.href ? (
        <a href={props.href} className="font-bold">
          {props.children}
        </a>
      ) : (
        <b>{props.children}</b>
      )}
    </li>
  )
}
