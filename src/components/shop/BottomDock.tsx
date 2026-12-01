import { useEffect, useRef, type ReactNode } from 'react'
import { BottomNav } from './BottomNav'

/**
 * Khung đáy màn hình của khu mua sắm: xếp chồng các thanh dính đáy theo thứ tự nên chúng không che
 * nhau. Trang đặt thanh của mình vào ô `slot` (DockContext); ô có nội dung thì ẩn thanh điều hướng
 * điện thoại. Chiều cao khung ghi vào --dock để nút nổi và cuối trang chừa chỗ.
 */
export function BottomDock(props: {
  slotRef: (el: HTMLElement | null) => void
  children?: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const style = document.documentElement.style
    const ro = new ResizeObserver(() => style.setProperty('--dock', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => {
      ro.disconnect()
      style.removeProperty('--dock')
    }
  }, [])

  return (
    <div
      ref={root}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col *:pointer-events-auto"
    >
      {props.children}
      <div ref={props.slotRef} className="peer" />
      <div className="peer-[:not(:empty)]:hidden">
        <BottomNav />
      </div>
    </div>
  )
}
