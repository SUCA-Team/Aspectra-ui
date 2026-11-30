import type { PointerEvent } from 'react'

/** Gắn vào khối chứa `.glass`: đốm sáng trên mặt kính đi theo chuột. */
export function trackGlare(e: PointerEvent<HTMLElement>) {
  const glass = e.currentTarget.querySelector<HTMLElement>('.glass')
  if (!glass || e.pointerType !== 'mouse') return
  const box = glass.getBoundingClientRect()
  const at = (v: number, from: number, size: number) =>
    `${Math.min(110, Math.max(-10, ((v - from) / size) * 100)).toFixed(1)}%`
  glass.style.setProperty('--glare-x', at(e.clientX, box.left, box.width))
  glass.style.setProperty('--glare-y', at(e.clientY, box.top, box.height))
}
