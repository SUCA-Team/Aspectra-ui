import { useEffect, useId, useRef, useState, type FocusEvent } from 'react'
import { Link } from 'react-router'
import { useBrands, useProducts } from '@/api'
import { ChevronDownIcon, MenuIcon } from '@/components/icons'
import { PhoneArt } from '@/components/product/PhoneArt'
import { CATEGORIES, menuGroups, type Category } from '@/config/categories'
import { OPEN_CATEGORIES } from '@/lib/dock'
import { formatVnd } from '@/lib/format'

/**
 * Menu danh mục trên thanh đầu trang: cột ngành hàng bên trái (chỉ khi có từ hai ngành), các nhóm
 * liên kết và vài máy mới về bên phải. Đóng bằng Esc, bấm ra ngoài, chọn liên kết hoặc rời tiêu điểm.
 */
export function CategoryMenu({ categories = CATEGORIES }: { categories?: Category[] }) {
  const [open, setOpen] = useState(false)
  const [activeId, setActiveId] = useState(categories[0]!.id)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  const active = categories.find((c) => c.id === activeId) ?? categories[0]!
  const close = () => setOpen(false)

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
  }, [open])

  // Thanh điều hướng điện thoại mở menu từ đáy màn hình.
  useEffect(() => {
    const onOpen = () => {
      setOpen(true)
      button.current?.focus()
    }
    window.addEventListener(OPEN_CATEGORIES, onOpen)
    return () => window.removeEventListener(OPEN_CATEGORIES, onOpen)
  }, [])

  // Tab ra khỏi menu thì đóng; relatedTarget rỗng là bấm chuột, để pointerdown xử lý.
  const onBlur = (e: FocusEvent) => {
    if (e.relatedTarget && !root.current?.contains(e.relatedTarget as Node)) setOpen(false)
  }

  return (
    <div ref={root} onBlur={onBlur} className="order-first md:order-none">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((v) => !v)}
        className={`flex h-ctl min-w-ctl cursor-pointer items-center justify-center gap-1.5 rounded-ctl border-0 px-2.5 font-semibold whitespace-nowrap text-white sm:px-3 ${
          open ? 'bg-white/28' : 'bg-white/14 hover:bg-white/20'
        }`}
      >
        <MenuIcon size={18} />
        <span className="max-sm:sr-only">Danh mục</span>
        <ChevronDownIcon
          className={`max-sm:hidden ${open ? 'rotate-180' : ''} transition-transform`}
        />
      </button>

      {open && (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-full h-screen bg-ink/35"
            onClick={close}
          />
          <nav
            id={`${id}-panel`}
            aria-label="Danh mục sản phẩm"
            className="absolute inset-x-0 top-full text-ink"
          >
            <div className="ctn pt-2">
              <div className="flex max-h-[calc(100dvh-140px)] flex-col gap-2 overflow-y-auto md:flex-row md:overflow-visible">
                {categories.length > 1 && (
                  <ul className="m-0 flex shrink-0 list-none gap-1 overflow-x-auto rounded-blk bg-white p-2 md:w-60 md:flex-col md:overflow-visible">
                    {categories.map((c) => {
                      const on = c.id === active.id
                      const Icon = c.icon
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            aria-pressed={on}
                            onClick={() => setActiveId(c.id)}
                            onPointerEnter={(e) => e.pointerType === 'mouse' && setActiveId(c.id)}
                            className={`flex min-h-touch w-full cursor-pointer items-center gap-3 rounded-ctl border-0 px-3 text-left font-semibold whitespace-nowrap ${
                              on
                                ? 'bg-sun text-on-sun'
                                : 'bg-transparent text-ink hover:bg-sun-soft'
                            }`}
                          >
                            <Icon size={20} />
                            {c.label}
                            <ChevronDownIcon className="ml-auto -rotate-90 max-md:hidden" />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
                <CategoryPanel key={active.id} category={active} onNavigate={close} />
              </div>
            </div>
          </nav>
        </>
      )}
    </div>
  )
}

function CategoryPanel({ category, onNavigate }: { category: Category; onNavigate: () => void }) {
  const { data: brands } = useBrands()
  const newest = useProducts({ sort: 'newest', page: 1, size: 3 })
  const groups = menuGroups(category, brands ?? [])
  return (
    <div className="grid min-w-0 flex-1 gap-x-8 gap-y-5 rounded-blk bg-white p-4 sm:grid-cols-2 md:max-h-[calc(100dvh-140px)] md:overflow-y-auto md:p-6 lg:grid-cols-[1fr_1fr_280px]">
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className="h3 mb-2.5">{g.title}</h2>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {g.links.map((l) => (
              <li key={l.to + l.label}>
                <Link
                  to={l.to}
                  onClick={onNavigate}
                  className="flex min-h-9 items-center rounded-ctl border border-line-strong px-3.5 font-medium text-ink hover:border-sun-strong hover:bg-sun-soft max-md:min-h-touch"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {category.liveCatalog && newest.data && newest.data.items.length > 0 && (
        <section className="sm:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-span-2 lg:row-start-1">
          <h2 className="h3 mb-2.5">Máy mới về</h2>
          <ul className="m-0 grid list-none gap-1 p-0 sm:grid-cols-3 lg:grid-cols-1">
            {newest.data.items.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/products/${p.id}`}
                  onClick={onNavigate}
                  className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3 rounded-ctl p-2 hover:bg-sun-soft"
                >
                  <PhoneArt
                    productId={p.id}
                    name={p.name}
                    imageUrl={p.image_url}
                    className="h-14 w-auto justify-self-center"
                  />
                  <span className="min-w-0 leading-[1.35]">
                    <span className="block font-semibold">{p.name}</span>
                    <span className="price">{formatVnd(p.price)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
