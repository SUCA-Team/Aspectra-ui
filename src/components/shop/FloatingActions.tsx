import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  ArrowUpIcon,
  BoxIcon,
  CallIcon,
  ChatIcon,
  HeadsetIcon,
  HelpIcon,
  MailIcon,
  ShieldCheckIcon,
} from '@/components/icons'
import { CONTACT, hotlineHref, zaloHref } from '@/config/contact'
import { PHASE2 } from '@/config/features'

/** Cuộn quá mức này mới hiện nút lên đầu, px. */
const SHOW_AFTER = 600

/**
 * Góc phải dưới khu mua sắm: nút Liên hệ luôn có, nút Lên đầu hiện khi đã cuộn xuống. Màn hẹp chỉ
 * còn biểu tượng và nằm trên các thanh dính đáy (--dock, xem BottomDock).
 */
export function FloatingActions() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SHOW_AFTER)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const toTop = () => {
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' })
  }

  return (
    <div className="fixed right-4 bottom-[calc(16px+var(--dock,0px))] z-40 flex flex-col items-end gap-2 lg:right-6 lg:bottom-6">
      {/* Khung liên hệ mở ra che đúng chỗ này. */}
      {scrolled && !open && (
        <button
          type="button"
          onClick={toTop}
          aria-label="Lên đầu trang"
          className={`${FAB} fab-in bg-ink text-white hover:bg-primary-strong`}
        >
          <span className="max-lg:sr-only">Lên đầu</span>
          <ArrowUpIcon size={20} />
        </button>
      )}
      <Contact open={open} setOpen={setOpen} />
    </div>
  )
}

const FAB =
  'flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-white px-4 font-bold shadow-[0_10px_24px_-8px_rgb(27_53_101/0.55)] transition-colors max-lg:w-12 max-lg:px-0 lg:rounded-xl'

function Contact(props: { open: boolean; setOpen: (open: boolean) => void }) {
  const { open, setOpen } = props
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open, setOpen])

  const items: { icon: ReactNode; label: string; note?: string; to?: string; href?: string }[] = []
  if (PHASE2.support)
    items.push({ icon: <ChatIcon size={20} />, label: 'Gửi yêu cầu hỗ trợ', to: '/support' })
  if (CONTACT.hotline)
    items.push({
      icon: <CallIcon size={20} />,
      label: 'Hotline',
      note: CONTACT.hotline,
      href: hotlineHref,
    })
  if (CONTACT.zalo)
    items.push({
      icon: <ChatIcon size={20} />,
      label: 'Zalo',
      note: CONTACT.zalo,
      href: zaloHref,
    })
  items.push({
    icon: <MailIcon size={20} />,
    label: PHASE2.contactForm ? 'Gửi email' : 'Email',
    note: CONTACT.email,
    to: '/contact',
  })
  items.push(
    { icon: <BoxIcon size={20} />, label: 'Tra cứu đơn hàng', to: '/account/orders' },
    { icon: <HelpIcon size={20} />, label: 'Hướng dẫn mua hàng', to: '/terms#mua-hang' },
    { icon: <ShieldCheckIcon size={20} />, label: 'Đổi trả, bảo hành', to: '/terms#doi-tra' },
  )
  const row = 'flex min-h-touch items-center gap-3 rounded-ctl px-3 py-2 text-ink hover:bg-sun-soft'

  return (
    <div ref={root} className="relative">
      {open && (
        <section
          id={`${id}-panel`}
          aria-label="Liên hệ và hỗ trợ"
          className="fab-in absolute right-0 bottom-full mb-2.5 w-[min(272px,calc(100vw-32px))] overflow-hidden rounded-blk border border-line bg-white shadow-[0_22px_44px_-14px_rgb(27_53_101/0.45)]"
        >
          <h2 className="m-0 bg-linear-to-r from-sun to-sun-soft px-4 py-3 text-[15px] font-bold text-on-sun">
            Bạn cần hỗ trợ?
          </h2>
          <ul className="m-0 flex list-none flex-col p-1.5">
            {items.map((i) => {
              const body = (
                <>
                  <span className="flex-none text-primary">{i.icon}</span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{i.label}</span>
                    {i.note && <span className="block truncate text-xs text-muted">{i.note}</span>}
                  </span>
                </>
              )
              return (
                <li key={i.label}>
                  {i.to ? (
                    <Link to={i.to} className={row} onClick={() => setOpen(false)}>
                      {body}
                    </Link>
                  ) : !i.href ? (
                    // Số mô phỏng: chỉ hiện chữ, không bấm gọi.
                    <div className={row.replace('hover:bg-sun-soft', '')}>{body}</div>
                  ) : (
                    <a
                      href={i.href}
                      className={row}
                      {...(i.href.startsWith('https:')
                        ? { target: '_blank', rel: 'noreferrer' }
                        : {})}
                    >
                      {body}
                    </a>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? `${id}-panel` : undefined}
        aria-label="Liên hệ"
        onClick={() => setOpen(!open)}
        className={`${FAB} bg-sun text-on-sun hover:bg-sun-strong`}
      >
        <span className="max-lg:sr-only">Liên hệ</span>
        <HeadsetIcon size={20} />
      </button>
    </div>
  )
}
