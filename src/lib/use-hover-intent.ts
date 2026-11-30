import { useEffect, useRef, useState, type RefObject } from 'react'

/**
 * Mở sau khi dừng chuột (hoặc tiêu điểm bàn phím) một khoảng, đóng trễ một chút khi rời để kịp đưa
 * chuột vào phần vừa mở. Esc, bấm ra ngoài, cuộn kệ chứa thẻ hoặc đổi cỡ cửa sổ thì đóng ngay.
 */
export function useHoverIntent(
  anchor: RefObject<HTMLElement | null>,
  panel: RefObject<HTMLElement | null>,
  { openDelay = 1000, closeDelay = 120 } = {},
) {
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const set = (value: boolean, delay = 0) => {
    clearTimeout(timer.current)
    if (delay === 0) setOpen(value)
    else timer.current = setTimeout(() => setOpen(value), delay)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return
    const close = () => {
      clearTimeout(timer.current)
      setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    const onPointer = (e: PointerEvent) => {
      const at = e.target as Node
      if (!anchor.current?.contains(at) && !panel.current?.contains(at)) close()
    }
    // Cuộn cả trang thì ngăn kéo trôi theo thẻ; chỉ kệ lướt ngang mới làm hai phần rời nhau.
    const onScroll = (e: Event) => {
      if (e.target !== document && (e.target as Node).contains(anchor.current)) close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', close)
    }
  }, [open, anchor, panel])
  return {
    open,
    /** Bấm nút: đổi ngay, không chờ. */
    toggle: () => set(!open),
    enter: () => set(true, openDelay),
    leave: () => set(false, closeDelay),
  }
}
