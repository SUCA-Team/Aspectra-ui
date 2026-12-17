import { useQuery } from '@tanstack/react-query'
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { productsQuery } from '@/api'
import { SearchIcon } from '@/components/icons'
import { PhoneArt } from '@/components/product/PhoneArt'
import { PHONES } from '@/config/categories'
import { ASPECT_LABELS } from '@/constants/aspects'
import { PHONE_NEEDS } from '@/constants/needs'
import { formatPercent, formatVnd } from '@/lib/format'
import { clearRecentSearches, recentSearches, rememberSearch } from '@/lib/recent-searches'
import { useDebounced } from '@/lib/use-debounced'

/** Gõ từ chừng này chữ mới hỏi máy chủ. */
const MIN_CHARS = 2
const SUGGESTIONS = 5

/**
 * Ô tìm kiếm trên thanh đầu trang (MH-01). Chưa gõ: từ khóa vừa tìm và nhu cầu phổ biến. Đang gõ: năm
 * máy khớp nhất (GET /products) kèm giá và khía cạnh được khen. Mũi tên lên xuống để chọn, Enter để
 * mở, Esc để đóng.
 */
export function SearchBox() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [q, setQ] = useState(searchParams.get('q') ?? '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [recent, setRecent] = useState<string[]>([])
  const root = useRef<HTMLFormElement>(null)
  const id = useId()

  const term = q.trim()
  const settled = useDebounced(term, 200)
  const typing = term.length >= MIN_CHARS
  const found = useQuery({
    ...productsQuery({ q: settled, size: SUGGESTIONS }),
    enabled: open && typing && settled.length >= MIN_CHARS,
  })
  // Kết quả của từ khóa cũ không hiện cho từ khóa đang gõ.
  const products = typing && settled === term && !found.isPlaceholderData ? found.data : undefined

  const show = () => {
    setRecent(recentSearches())
    setOpen(true)
  }
  const close = () => {
    setOpen(false)
    setActive(-1)
  }
  const searchUrl = (t: string) => (t ? `/?q=${encodeURIComponent(t)}` : '/')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    rememberSearch(term)
    close()
    void navigate(searchUrl(term))
  }

  const options: { key: string; to: string; term?: string }[] = typing
    ? [
        ...(products?.items ?? []).map((p) => ({ key: `p${p.id}`, to: `/products/${p.id}` })),
        ...(products && products.total > 0 ? [{ key: 'all', to: searchUrl(term) }] : []),
      ]
    : [
        ...recent.map((t) => ({ key: `r${t}`, to: searchUrl(t), term: t })),
        ...PHONE_NEEDS.map((n) => ({
          key: `n${n.aspect}`,
          to: `/recommend?aspects=${encodeURIComponent(n.aspect)}`,
        })),
      ]
  const optionId = (i: number) => `${id}-o${i}`
  const choose = (i: number) => {
    if (typing) rememberSearch(term)
    const picked = options[i]
    if (picked?.term) setQ(picked.term)
    close()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') return close()
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return show()
      const step = e.key === 'ArrowDown' ? 1 : -1
      const n = options.length
      if (n > 0) setActive((i) => (i < 0 && step < 0 ? n - 1 : (i + step + n) % n))
    } else if (e.key === 'Enter' && open && active >= 0 && options[active]) {
      e.preventDefault()
      const { to } = options[active]
      choose(active)
      void navigate(to)
    }
  }
  /** Thuộc tính chung của một gợi ý. */
  const option = (key: string) => {
    const i = options.findIndex((o) => o.key === key)
    return {
      id: optionId(i),
      to: options[i]!.to,
      role: 'option',
      tabIndex: -1,
      'aria-selected': i === active,
      onMouseEnter: () => setActive(i),
      onClick: () => choose(i),
    }
  }
  const tone = (key: string) => (options[active]?.key === key ? 'bg-sun-soft' : 'hover:bg-sun-soft')
  const panelOpen = open && (!typing || products !== undefined)

  return (
    <form
      ref={root}
      role="search"
      onSubmit={submit}
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node)) close()
      }}
      className="relative order-last w-full min-w-0 lg:order-none lg:w-auto lg:flex-1"
    >
      <div className="flex h-ctl items-center gap-2 rounded-ctl bg-white py-0 pr-1 pl-3">
        <SearchIcon size={18} className="text-muted" />
        <input
          type="search"
          role="combobox"
          aria-label="Tìm sản phẩm"
          aria-expanded={panelOpen}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={panelOpen && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setActive(-1)
            setOpen(true)
          }}
          onFocus={show}
          onClick={show}
          onKeyDown={onKeyDown}
          placeholder={`Bạn tìm ${PHONES.label.toLowerCase()} gì? Ví dụ: Galaxy A51`}
          className="min-w-0 flex-1 self-stretch border-0 bg-transparent text-ink outline-0"
        />
        <button
          type="submit"
          className="touch-target h-8 cursor-pointer rounded-md border-0 bg-sun px-3.5 font-semibold whitespace-nowrap text-on-sun hover:bg-sun-strong"
        >
          Tìm
        </button>
      </div>

      {panelOpen && (
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label="Gợi ý tìm kiếm"
          // Bấm vào khung không làm ô nhập mất tiêu điểm.
          onMouseDown={(e) => e.preventDefault()}
          className="fab-in absolute inset-x-0 top-full z-10 mt-2 max-h-[min(560px,calc(100dvh-140px))] overflow-y-auto rounded-blk border border-line bg-white p-2 text-ink shadow-[0_24px_48px_-16px_rgb(27_53_101/0.5)] lg:min-w-[440px]"
        >
          {typing ? (
            products!.items.length === 0 ? (
              <p className="m-0 px-3 py-4 text-center text-sm text-ink-2">
                Không thấy máy nào khớp “{term}”. Thử tên hãng hoặc dòng máy.
              </p>
            ) : (
              <>
                {products!.items.map((p) => (
                  <Link
                    key={p.id}
                    {...option(`p${p.id}`)}
                    className={`grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 rounded-ctl px-2.5 py-1.5 ${tone(`p${p.id}`)}`}
                  >
                    <span className="flex h-12 items-center justify-center rounded-md bg-page">
                      <PhoneArt
                        productId={p.id}
                        name={p.name}
                        imageUrl={p.image_url}
                        className="h-10 w-auto"
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block text-xs text-muted">
                        {p.stock === 0
                          ? 'Tạm hết hàng'
                          : p.top_praise
                            ? `${formatPercent(p.top_praise.ratio)} khen ${ASPECT_LABELS[p.top_praise.aspect].toLowerCase()}, ${p.top_praise.n_total} lượt`
                            : p.review_count > 0
                              ? `${p.review_count} đánh giá`
                              : 'Chưa có đánh giá'}
                      </span>
                    </span>
                    <span className="price text-sm">{formatVnd(p.price)}</span>
                  </Link>
                ))}
                <Link
                  {...option('all')}
                  className={`mt-1 block rounded-ctl border-t border-line px-2.5 py-2.5 text-center text-sm font-semibold text-primary ${tone('all')}`}
                >
                  Xem tất cả {products!.total} kết quả cho “{term}”
                </Link>
              </>
            )
          ) : (
            <>
              {recent.length > 0 && (
                <div className="mb-2">
                  <div className="flex items-center justify-between px-2.5 py-1">
                    <span className="text-xs font-bold text-muted">Tìm gần đây</span>
                    <button
                      type="button"
                      className="link cursor-pointer border-0 bg-transparent p-0 text-xs"
                      onClick={() => {
                        clearRecentSearches()
                        setRecent([])
                        setActive(-1)
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                  {recent.map((t) => (
                    <Link
                      key={t}
                      {...option(`r${t}`)}
                      className={`flex items-center gap-2.5 rounded-ctl px-2.5 py-2 ${tone(`r${t}`)}`}
                    >
                      <SearchIcon size={16} className="flex-none text-muted" />
                      <span className="truncate">{t}</span>
                    </Link>
                  ))}
                </div>
              )}
              <p className="m-0 px-2.5 py-1 text-xs font-bold text-muted">
                Bạn cần máy như thế nào?
              </p>
              <div className="flex flex-wrap gap-2 px-2.5 py-1.5">
                {PHONE_NEEDS.map((n) => (
                  <Link
                    key={n.aspect}
                    {...option(`n${n.aspect}`)}
                    className={`chip ${options[active]?.key === `n${n.aspect}` ? 'on' : ''}`}
                  >
                    {n.label}
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </form>
  )
}
