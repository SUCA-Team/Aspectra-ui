import { useEffect, useRef, useState } from 'react'

/** Chiều cao thanh đầu trang (--header do ShopLayout đo), px. */
export const headerHeight = () =>
  parseFloat(document.documentElement.style.getPropertyValue('--header')) || 64

/**
 * Trạng thái theo vị trí của một phần tử trên màn hình, tính lại khi cuộn hay đổi cỡ. Không dùng
 * IntersectionObserver vì nó không báo khi nhảy thẳng từ dưới màn hình lên trên (liên kết neo, khôi
 * phục vị trí cuộn).
 */
export function usePosition(el: HTMLElement | null, test: (rect: DOMRect) => boolean): boolean {
  const [state, setState] = useState(false)
  const latest = useRef(test)
  useEffect(() => {
    latest.current = test
  })
  useEffect(() => {
    if (!el) return
    let frame = 0
    const update = () => {
      frame = 0
      const rect = el.getBoundingClientRect()
      // Phần tử đang ẩn (không có kích thước) thì coi như chưa tới.
      setState(rect.width > 0 && latest.current(rect))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [el])
  return state
}
