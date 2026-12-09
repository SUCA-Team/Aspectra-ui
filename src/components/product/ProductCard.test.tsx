/** Thẻ sản phẩm: dừng chuột khoảng 1 giây thì thả xuống tỉ lệ khen từng khía cạnh. */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { renderAt, view, waitFor } from '@/test/render-app'
import { addUnreviewedProduct } from '@/test/helpers'

const card = (name: string) =>
  [...view().querySelectorAll<HTMLElement>('section[aria-labelledby="h-catalog"] article')].find(
    (c) => c.querySelector('a')?.textContent === name,
  )!
/** Ngăn kéo nằm ở cuối body (không bị kệ lướt ngang cắt mất). */
const peek = () => document.querySelector<HTMLElement>('[id$="-peek"]')
const wait = (ms: number) => act(async () => void (await new Promise((r) => setTimeout(r, ms))))
const hover = (c: HTMLElement) =>
  act(async () => void c.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })))
const unhover = (c: HTMLElement) =>
  act(
    async () =>
      void c.dispatchEvent(
        new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }),
      ),
  )

describe('Xem nhanh khía cạnh trên thẻ sản phẩm', () => {
  it('chưa đủ 1 giây thì chưa mở; mở ra đủ mười khía cạnh kèm lượt nhắc, khen nhiều đứng đầu, thiếu dữ liệu không thành 0%; Esc đóng', async () => {
    await renderAt('/?size=50')
    await waitFor(() => !!card('Samsung Galaxy A51'))
    const c = card('Samsung Galaxy A51')
    await hover(c)
    await wait(500)
    expect(peek()).toBeNull()
    await waitFor(() => !!peek()?.querySelector('li'))
    const rows = [...peek()!.querySelectorAll('li')].map((li) => li.textContent!)
    expect(rows.every((t) => /\d+%\d+ lượt$/.test(t))).toBe(true)
    const ratios = rows.map((t) => Number(/(\d+)%/.exec(t)![1]))
    expect(ratios).toEqual([...ratios].sort((x, y) => y - x))
    const thin = peek()!.textContent!.split('Chưa đủ dữ liệu: ')[1] ?? ''
    expect(thin).not.toContain('%')
    expect(rows.length + thin.split(', ').filter(Boolean).length).toBe(10)
    expect(c.querySelector('a')!.getAttribute('aria-describedby')).toBe(peek()!.id)

    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))
    expect(peek()).toBeNull()
  })

  it('rời chuột trước 1 giây thì không mở; máy chưa có đánh giá nói rõ, không gọi API', async () => {
    addUnreviewedProduct()
    await renderAt('/?size=50')
    await waitFor(() => !!card('Tano T5'))
    const a31 = card('Tano T5')
    await hover(a31)
    await wait(300)
    await unhover(a31)
    await wait(1000)
    expect(peek()).toBeNull()

    await hover(a31)
    await waitFor(() => !!peek())
    expect(peek()!.textContent).toContain('chưa có đánh giá')
    await unhover(a31)
    await waitFor(() => peek() === null)
  })
})
