/** Phóng to ảnh (A5) và sản phẩm đã lưu (A6). */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { useSavedStore } from '@/stores/saved-store'
import { renderAt, text, view, waitFor } from '@/test/render-app'
import { PRODUCTS } from '@/test/helpers'

const heart = (name: string) =>
  view().querySelector<HTMLButtonElement>(`button[aria-label$=": ${name}"][aria-pressed]`)!

describe('Sản phẩm đã lưu', () => {
  it('bấm trái tim trên thẻ thì lưu, số trên thanh danh mục tăng; bấm lại thì bỏ', async () => {
    await renderAt('/?sort=rating')
    await waitFor(() => !!heart('iPhone 7 Plus'))
    await act(async () => heart('iPhone 7 Plus').click())
    expect(heart('iPhone 7 Plus').getAttribute('aria-pressed')).toBe('true')
    expect(useSavedStore.getState().ids).toEqual([PRODUCTS.IPHONE_7_PLUS])
    expect(text()).toContain('Đã lưu (1)')
    await act(async () => heart('iPhone 7 Plus').click())
    expect(useSavedStore.getState().ids).toEqual([])
  })

  it('trang Đã lưu: mới lưu đứng đầu, bỏ lưu thì mất khỏi trang; máy không còn trong danh mục tự bỏ', async () => {
    useSavedStore.setState({ ids: [PRODUCTS.A51, 9999, PRODUCTS.NOTE_9S] })
    await renderAt('/saved')
    const names = () => [...view().querySelectorAll('article.card a')].map((a) => a.textContent)
    await waitFor(() => names().length === 2)
    expect(names()).toEqual(['Samsung Galaxy A51', 'Xiaomi Redmi Note 9S'])
    expect(useSavedStore.getState().ids).toEqual([PRODUCTS.A51, PRODUCTS.NOTE_9S])
    await act(async () => heart('Samsung Galaxy A51').click())
    await waitFor(() => names().length === 1)
    await act(async () => heart('Xiaomi Redmi Note 9S').click())
    await waitFor(() => text().includes('Chưa lưu sản phẩm nào'))
  })
})

describe('Xem ảnh lớn', () => {
  it('mở từ ảnh chính, chuyển ảnh bằng nút và phím, phóng to; đóng thì giữ ảnh đang xem', async () => {
    await renderAt(`/products/${PRODUCTS.A51}`)
    const open = () => view().querySelector<HTMLButtonElement>('button[aria-label="Xem ảnh lớn"]')
    const dialog = () => view().querySelector('dialog')
    await waitFor(() => !!open())
    await act(async () => open()!.click())
    expect(dialog()!.textContent).toContain('1 / 3')
    await act(async () =>
      dialog()!.querySelector<HTMLButtonElement>('button[aria-label="Ảnh sau"]')!.click(),
    )
    expect(dialog()!.textContent).toContain('2 / 3')
    await act(async () =>
      dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })),
    )
    await act(async () =>
      dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })),
    )
    expect(dialog()!.textContent).toContain('3 / 3')
    await act(async () =>
      dialog()!.querySelector<HTMLButtonElement>('button[aria-label="Phóng to ảnh"]')!.click(),
    )
    expect(dialog()!.querySelector('button[aria-label="Thu nhỏ ảnh"]')).not.toBeNull()
    await act(async () =>
      dialog()!.querySelector<HTMLButtonElement>('button[aria-label="Đóng"]')!.click(),
    )
    expect(dialog()).toBeNull()
    expect(view().querySelector('button[aria-label="Ảnh 3"]')!.getAttribute('aria-pressed')).toBe(
      'true',
    )
  })
})
