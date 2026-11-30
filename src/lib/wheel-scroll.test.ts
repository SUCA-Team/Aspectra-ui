/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { wheelToHorizontal } from './wheel-scroll'

const boxes: HTMLElement[] = []
let off = () => {}
function setup(scrollWidth = 1000) {
  const area = document.createElement('section')
  const el = document.createElement('div')
  Object.defineProperties(el, {
    scrollWidth: { value: scrollWidth },
    clientWidth: { value: 400 },
  })
  // Hai thẻ rộng 160px kể cả khe hở.
  for (const left of [0, 160]) {
    const card = document.createElement('article')
    Object.defineProperty(card, 'offsetLeft', { value: left })
    el.append(card)
  }
  area.append(el)
  document.body.append(area)
  boxes.push(area)
  // Giảm chuyển động: lướt thẳng tới nơi, không cần chờ khung hình.
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  off = wheelToHorizontal(area, () => el)
  return { area, el }
}
const wheel = (on: Element, init: WheelEventInit) => {
  const e = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init })
  on.dispatchEvent(e)
  return e
}
afterEach(() => {
  off()
  boxes.splice(0).forEach((b) => b.remove())
  vi.unstubAllGlobals()
})

describe('Lăn chuột để lướt ngang kệ sản phẩm', () => {
  it('lăn xuống thì sang phải, hết kệ thì trả lại cho trang', () => {
    const { el } = setup()
    expect(wheel(el, { deltaY: 100 }).defaultPrevented).toBe(true)
    expect(el.scrollLeft).toBe(160)
    // Trackpad: bước nhỏ, lướt tự do.
    wheel(el, { deltaY: 30 })
    expect(el.scrollLeft).toBe(190)
    el.scrollLeft = 600
    expect(wheel(el, { deltaY: 100 }).defaultPrevented).toBe(false)
    expect(wheel(el, { deltaY: -100 }).defaultPrevented).toBe(true)
    expect(el.scrollLeft).toBe(480)
  })

  it('kệ không tràn, vuốt ngang, phóng to: không can thiệp', () => {
    const { el } = setup(400)
    expect(wheel(el, { deltaY: 100 }).defaultPrevented).toBe(false)
    off()
    const other = setup()
    expect(wheel(other.el, { deltaX: 80, deltaY: 10 }).defaultPrevented).toBe(false)
    expect(wheel(other.el, { deltaY: 100, ctrlKey: true }).defaultPrevented).toBe(false)
  })

  it('đang cuộn trang thì không giữ lại, nghỉ tay rồi lăn mới lướt kệ', async () => {
    const { el } = setup()
    wheel(document.body, { deltaY: 100 })
    expect(wheel(el, { deltaY: 100 }).defaultPrevented).toBe(false)
    await new Promise((r) => setTimeout(r, 300))
    expect(wheel(el, { deltaY: 100 }).defaultPrevented).toBe(true)
  })
})
