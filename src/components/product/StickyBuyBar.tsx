import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ProductDetail } from '@/api'
import { CartIcon } from '@/components/icons'
import { useDockSlot } from '@/lib/dock'
import { formatVnd } from '@/lib/format'
import { useCompareStore } from '@/stores/compare-store'
import { PhoneArt } from './PhoneArt'

/** Thanh mua dính đáy (MH-02): hiện khi đã cuộn qua hai nút mua, dùng chung số lượng đã chọn. */
export function StickyBuyBar(props: {
  product: ProductDetail
  quantity: number
  /** Khối hai nút mua trên trang. */
  anchor: HTMLElement | null
  adding: boolean
  added: boolean
  onBuy: () => void
  onAdd: () => void
}) {
  const { product, anchor } = props
  const slot = useDockSlot()
  const [passed, setPassed] = useState(false)
  useEffect(() => {
    if (!anchor || typeof IntersectionObserver === 'undefined') return
    // 64px: phần thanh đầu trang che mất.
    const io = new IntersectionObserver(
      ([entry]) => setPassed(!!entry && !entry.isIntersecting && entry.boundingClientRect.top < 64),
      { rootMargin: '-64px 0px 0px 0px' },
    )
    io.observe(anchor)
    return () => io.disconnect()
  }, [anchor])

  // Máy tính: khung so sánh đang mở thì nhường chỗ.
  const compareOpen = useCompareStore((s) => s.ids.length > 0 && !s.collapsed)
  if (!passed || !slot) return null
  return createPortal(
    <div
      className={`fab-in mx-auto flex w-full items-center gap-3 border-t border-line bg-white px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(27_53_101/0.4)] lg:mb-4 lg:max-w-[min(880px,calc(100vw-340px))] lg:rounded-blk lg:border lg:pb-2.5 lg:shadow-[0_18px_40px_-14px_rgb(27_53_101/0.5)] ${compareOpen ? 'lg:hidden' : ''}`}
    >
      <span className="flex size-12 flex-none items-center justify-center rounded-ctl bg-page max-sm:hidden">
        <PhoneArt
          productId={product.id}
          name={product.name}
          imageUrl={product.image_url}
          className="h-10 w-auto"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{product.name}</span>
        <span className="price text-[15px]">{formatVnd(product.price * props.quantity)}</span>
        {props.quantity > 1 && (
          <span className="ml-1.5 text-xs text-muted">{props.quantity} sản phẩm</span>
        )}
      </span>
      <button
        type="button"
        className="btn btn-out max-sm:size-11 max-sm:p-0"
        disabled={props.adding}
        onClick={props.onAdd}
      >
        <CartIcon size={20} />
        <span className="max-sm:sr-only">{props.added ? 'Đã thêm vào giỏ' : 'Thêm vào giỏ'}</span>
      </button>
      <button type="button" className="btn btn-sun px-6" onClick={props.onBuy}>
        Mua ngay
      </button>
    </div>,
    slot,
  )
}
