import { useQueries } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router'
import { productQuery } from '@/api'
import { CloseIcon, CompareIcon } from '@/components/icons'
import { PhoneArt } from '@/components/product/PhoneArt'
import { PHASE2 } from '@/config/features'
import { comparePath } from '@/lib/compare'
import { MAX_COMPARE, useCompareStore } from '@/stores/compare-store'

/** Các trang không hiện khung chọn máy: đang so sánh, đặt hàng, thanh toán, đăng nhập. */
const HIDDEN = ['/compare', '/checkout', '/payment', '/login', '/register']

/**
 * Khung chọn máy để so sánh ở đáy màn hình. Máy tính: ba ô máy, thu gọn được. Điện thoại: một nút nhỏ
 * mở thẳng trang so sánh.
 */
export function CompareTray() {
  const { pathname } = useLocation()
  const { ids, collapsed, full, remove, clear, setCollapsed } = useCompareStore()
  const products = useQueries({ queries: ids.map((id) => productQuery(id)) })
  if (!PHASE2.compare || ids.length === 0 || HIDDEN.some((p) => pathname.startsWith(p))) return null

  const pill =
    'fab-in flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-white bg-primary px-4 font-bold text-white shadow-[0_10px_24px_-8px_rgb(27_53_101/0.55)]'
  return (
    <div className="!pointer-events-none">
      <div className="pointer-events-auto mb-3 ml-4 w-fit lg:hidden">
        <Link to={comparePath(ids)} className={pill}>
          <CompareIcon size={18} />
          So sánh ({ids.length})
        </Link>
        {full && (
          <p role="status" className="note warn mt-2 mb-0 max-w-64 shadow-lg">
            Chỉ so sánh được {MAX_COMPARE} máy. Bỏ bớt một máy để thêm.
          </p>
        )}
      </div>
      {collapsed ? (
        <button
          type="button"
          className={`${pill} pointer-events-auto mb-4 ml-6 max-lg:hidden`}
          onClick={() => setCollapsed(false)}
        >
          <CompareIcon size={18} />
          So sánh ({ids.length})
        </button>
      ) : (
        <section
          aria-label="Máy đang chọn để so sánh"
          className="fab-in pointer-events-auto mx-auto mb-4 flex max-w-[min(880px,calc(100vw-340px))] items-stretch gap-3 rounded-blk border border-line bg-white p-3 shadow-[0_18px_40px_-14px_rgb(27_53_101/0.5)] max-lg:hidden"
        >
          {Array.from({ length: MAX_COMPARE }, (_, i) => {
            const p = products[i]?.data
            const id = ids[i]
            if (id === undefined)
              return (
                <span
                  key={i}
                  className="flex min-w-0 flex-1 items-center justify-center rounded-ctl border border-dashed border-line-strong px-2 text-center text-xs text-muted"
                >
                  Bấm biểu tượng so sánh trên thẻ để thêm máy
                </span>
              )
            return (
              <span
                key={id}
                className="relative flex min-w-0 flex-1 items-center gap-2.5 rounded-ctl border border-line p-2"
              >
                <span className="flex size-14 flex-none items-center justify-center">
                  {p && (
                    <PhoneArt
                      productId={p.id}
                      name={p.name}
                      imageUrl={p.image_url}
                      className="h-14 w-auto"
                    />
                  )}
                </span>
                <span className="line-clamp-2 pr-5 text-[13px] font-semibold">{p?.name}</span>
                <button
                  type="button"
                  aria-label={`Bỏ ${p?.name ?? 'máy này'} khỏi so sánh`}
                  className="touch-target absolute top-1 right-1 flex size-7 cursor-pointer items-center justify-center rounded-full border-0 bg-page text-ink-2 hover:bg-sun"
                  onClick={() => remove(id)}
                >
                  <CloseIcon size={14} />
                </button>
              </span>
            )
          })}
          <span className="flex w-44 flex-none flex-col justify-center gap-2">
            {full && (
              <span role="status" className="text-xs font-semibold text-warn-fg">
                Đã đủ {MAX_COMPARE} máy. Bỏ bớt để thêm máy khác.
              </span>
            )}
            {ids.length >= 2 ? (
              <Link to={comparePath(ids)} className="btn btn-pri">
                So sánh {ids.length} máy
              </Link>
            ) : (
              <span className="text-center text-xs text-muted">Chọn thêm máy để so sánh</span>
            )}
            <span className="flex gap-2">
              <button
                type="button"
                className="btn btn-ghost btn-sm flex-1"
                onClick={() => setCollapsed(true)}
              >
                Thu gọn
              </button>
              <button type="button" className="btn btn-ghost btn-sm flex-1" onClick={clear}>
                Xóa hết
              </button>
            </span>
          </span>
        </section>
      )}
    </div>
  )
}
