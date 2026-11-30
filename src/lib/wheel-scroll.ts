/** Nghỉ lăn lâu hơn mức này (ms) thì coi là một lần lăn mới. */
const PAUSE = 250
/** Nấc lăn của chuột thường; trackpad gửi bước nhỏ hơn nhiều. */
const NOTCH = 80

/** Bề rộng một thẻ kèm khe hở; 0 khi kệ chưa có hai thẻ. */
function cardStep(el: HTMLElement) {
  const [a, b] = el.children as unknown as HTMLElement[]
  return a && b ? b.offsetLeft - a.offsetLeft : 0
}

/**
 * Lăn chuột dọc trong `area` thì lướt ngang `scroller`. Trả về hàm gỡ.
 * - Mỗi nấc lăn qua một thẻ và dừng đúng mép thẻ; trackpad lướt tự do.
 * - Hết kệ theo chiều đang lăn thì trả lại cho trang cuộn tiếp.
 * - Đang cuộn trang mà kệ trôi tới dưới chuột thì không giữ lại; nghỉ tay rồi lăn mới lướt kệ.
 * - Trackpad vuốt ngang, Shift + lăn, Ctrl + lăn (phóng to) giữ nguyên như trình duyệt.
 */
export function wheelToHorizontal(area: HTMLElement, scroller: () => HTMLElement | null) {
  let target: number | null = null
  let frame = 0
  let pageWheelAt = -Infinity

  const stop = () => {
    cancelAnimationFrame(frame)
    target = null
  }
  const glide = () => {
    const el = scroller()
    if (!el || target === null) return
    const diff = target - el.scrollLeft
    if (Math.abs(diff) <= 1) {
      el.scrollLeft = target
      target = null
      return
    }
    el.scrollLeft += Math.abs(diff) < 5 ? Math.sign(diff) : diff * 0.2
    frame = requestAnimationFrame(glide)
  }

  const onPageWheel = (e: WheelEvent) => {
    if (!area.contains(e.target as Node)) pageWheelAt = e.timeStamp
  }
  const onWheel = (e: WheelEvent) => {
    const el = scroller()
    if (!el || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
    if (e.timeStamp - pageWheelAt < PAUSE) {
      pageWheelAt = e.timeStamp
      return
    }
    const max = el.scrollWidth - el.clientWidth
    const from = target ?? el.scrollLeft
    const px = e.deltaMode === 0 ? e.deltaY : e.deltaY * 40
    const step = Math.abs(px) >= NOTCH ? cardStep(el) : 0
    const aim = step ? Math.round((from + Math.sign(px) * step) / step) * step : from + px
    const next = Math.min(max, Math.max(0, aim))
    if (Math.abs(next - from) < 1) return
    e.preventDefault()
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      el.scrollLeft = next
      return
    }
    cancelAnimationFrame(frame)
    target = next
    frame = requestAnimationFrame(glide)
  }

  document.addEventListener('wheel', onPageWheel, { passive: true, capture: true })
  area.addEventListener('wheel', onWheel, { passive: false })
  area.addEventListener('pointerdown', stop)
  return () => {
    stop()
    document.removeEventListener('wheel', onPageWheel, { capture: true })
    area.removeEventListener('wheel', onWheel)
    area.removeEventListener('pointerdown', stop)
  }
}
