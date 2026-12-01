/** Ô tìm kiếm có gợi ý (A2) và bộ lọc dính (A4). */
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { recentSearches, rememberSearch } from '@/lib/recent-searches'
import { renderAt, text, typeInto, view, waitFor } from '@/test/render-app'

const input = () => view().querySelector<HTMLInputElement>('input[role=combobox]')!
const list = () => view().querySelector<HTMLElement>('[role=listbox]')
const options = () => [...view().querySelectorAll<HTMLElement>('[role=option]')]
const focus = () => act(async () => input().focus())
const press = (key: string) =>
  act(async () => void input().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })))

afterEach(() => {
  localStorage.removeItem('aspectra-recent-searches')
  vi.unstubAllGlobals()
})

describe('Ô tìm kiếm', () => {
  it('chưa gõ: từ khóa vừa tìm và nhu cầu; chọn nhu cầu thì sang gợi ý; xóa được từ khóa', async () => {
    rememberSearch('Galaxy A51')
    const router = await renderAt('/')
    await waitFor(() => !!input())
    await focus()
    expect(list()!.textContent).toContain('Galaxy A51')
    await act(async () =>
      [...list()!.querySelectorAll('button')].find((b) => b.textContent === 'Xóa')!.click(),
    )
    expect(recentSearches()).toEqual([])
    expect(list()!.textContent).not.toContain('Galaxy A51')
    await act(async () =>
      options()
        .find((o) => o.textContent === 'Pin bền')!
        .click(),
    )
    await waitFor(() => router.state.location.search === '?aspects=BATTERY')
    expect(list()).toBeNull()
  })

  it('đang gõ: tối đa năm máy kèm giá và "xem tất cả"; mũi tên và Enter mở máy; từ khóa được nhớ', async () => {
    const router = await renderAt('/')
    await waitFor(() => !!input())
    await focus()
    await typeInto(input(), 'galaxy')
    await waitFor(() => options().length === 6)
    expect(options()[0]!.textContent).toMatch(/Galaxy.*₫/)
    expect(options()[5]!.textContent).toMatch(/Xem tất cả \d+ kết quả cho “galaxy”/)
    await press('ArrowDown')
    expect(input().getAttribute('aria-activedescendant')).toBe(options()[0]!.id)
    const to = options()[0]!.getAttribute('href')!
    await press('Enter')
    await waitFor(() => router.state.location.pathname === to)
    expect(recentSearches()).toEqual(['galaxy'])
  })

  it('không có kết quả thì gợi ý cách tìm; Esc đóng; bấm Tìm ra danh mục như cũ', async () => {
    const router = await renderAt('/')
    await waitFor(() => !!input())
    await focus()
    await typeInto(input(), 'nokia')
    await waitFor(() => Boolean(list()?.textContent!.includes('Không thấy máy nào khớp “nokia”')))
    await press('Escape')
    expect(list()).toBeNull()
    await act(async () =>
      view().querySelector<HTMLButtonElement>('form[role=search] button[type=submit]')!.click(),
    )
    await waitFor(() => router.state.location.search === '?q=nokia')
  })
})

describe('Bộ lọc dính của danh mục', () => {
  it('hiện khi cuộn qua hàng lọc; đổi hãng thì lọc như chip; xóa được', async () => {
    const callbacks: ((e: unknown[]) => void)[] = []
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: (e: unknown[]) => void) {
          callbacks.push(cb)
        }
        observe() {}
        disconnect() {}
      },
    )
    const bar = () => view().querySelector('[aria-label="Lọc nhanh"]')
    const router = await renderAt('/')
    await waitFor(() => text().includes('Hiển thị 1–20'))
    expect(bar()).toBeNull()
    await act(async () =>
      callbacks.forEach((cb) => cb([{ isIntersecting: false, boundingClientRect: { top: -50 } }])),
    )
    const brand = bar()!.querySelector<HTMLSelectElement>('select[aria-label="Hãng"]')!
    await act(async () => {
      brand.value = '2'
      brand.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await waitFor(() => router.state.location.search === '?brand_id=2')
    await act(async () =>
      [...bar()!.querySelectorAll('button')].find((b) => b.textContent === 'Xóa lọc')!.click(),
    )
    await waitFor(() => router.state.location.search === '')
  })
})
