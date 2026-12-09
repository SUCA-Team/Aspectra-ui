/** Menu danh mục: một ngành hàng thì không có cột ngành; nhiều ngành thì tự hiện và đổi nhóm. */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { AppProviders } from '@/app/providers'
import { queryClient } from '@/app/query-client'
import { CATEGORIES, PHONES, type Category } from '@/config/categories'
import { clickByText, renderAt, view, waitFor } from '@/test/render-app'
import { CategoryMenu } from './CategoryMenu'

const panel = (root: ParentNode) =>
  root.querySelector<HTMLElement>('nav[aria-label="Danh mục sản phẩm"]')
const toggle = (root: ParentNode) =>
  root.querySelector<HTMLButtonElement>('button[aria-controls$="-panel"]')!

describe('Menu danh mục trong cửa hàng', () => {
  it('mở ra có hãng, mức giá, nhu cầu, khám phá và máy mới; chọn nhu cầu thì sang gợi ý và đóng menu', async () => {
    const router = await renderAt('/')
    await waitFor(() => !!toggle(view()))
    await act(async () => toggle(view()).click())
    expect(toggle(view()).getAttribute('aria-expanded')).toBe('true')
    await waitFor(() => panel(view())!.textContent!.includes('Vsmart'))
    const titles = [...panel(view())!.querySelectorAll('h2')].map((h) => h.textContent)
    expect(titles.slice(0, 4)).toEqual(['Hãng', 'Mức giá', 'Nhu cầu', 'Khám phá'])
    // Một ngành hàng: không có cột chọn ngành.
    expect(panel(view())!.querySelector('button')).toBeNull()
    // Ba máy mới về, có ảnh hoặc hình minh họa.
    await waitFor(() => panel(view())!.querySelectorAll('img, svg[role="img"]').length === 3)

    const need = [...panel(view())!.querySelectorAll('a')].find((a) => a.textContent === 'Pin bền')!
    await act(async () => need.click())
    await waitFor(() => router.state.location.pathname === '/recommend')
    expect(router.state.location.search).toBe('?aspects=BATTERY')
    expect(panel(view())).toBeNull()
  })

  it('"Mới về" sang danh mục xếp theo mới nhất, ẩn phần giới thiệu; Esc đóng menu và trả tiêu điểm', async () => {
    const router = await renderAt('/')
    await waitFor(() => !!toggle(view()))
    await act(async () => toggle(view()).click())
    await act(async () =>
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
    )
    expect(panel(view())).toBeNull()
    expect(document.activeElement).toBe(toggle(view()))

    await act(async () => toggle(view()).click())
    await clickByText('Mới về')
    await waitFor(() => router.state.location.search === '?sort=newest')
    expect(view().querySelector('section[aria-label="Gợi ý theo nhu cầu"]')).toBeNull()
  })
})

describe('Menu danh mục khi có thêm ngành hàng', () => {
  let root: Root
  let box: HTMLDivElement
  afterEach(() => {
    act(() => root.unmount())
    box.remove()
    queryClient.clear()
  })

  it('chỉ cần thêm cấu hình: cột ngành hàng hiện ra, chọn ngành thì đổi mức giá, ngành chưa có khía cạnh không có nhu cầu', async () => {
    const keyboards: Category = {
      id: 'keyboards',
      label: 'Bàn phím',
      icon: PHONES.icon,
      path: '/c/ban-phim',
      liveCatalog: false,
      priceRanges: { k1: { label: 'Dưới 1 triệu' }, k2: { label: 'Trên 1 triệu' } },
    }
    box = document.createElement('div')
    document.body.append(box)
    root = createRoot(box)
    await act(async () =>
      root.render(
        <AppProviders>
          <MemoryRouter>
            <CategoryMenu categories={[...CATEGORIES, keyboards]} />
          </MemoryRouter>
        </AppProviders>,
      ),
    )
    await act(async () => toggle(box).click())
    const tab = (label: string) =>
      [...panel(box)!.querySelectorAll('button')].find((b) => b.textContent!.trim() === label)!
    expect(tab('Điện thoại').getAttribute('aria-pressed')).toBe('true')
    expect(panel(box)!.textContent).toContain('Pin bền')

    await act(async () => tab('Bàn phím').click())
    expect(tab('Bàn phím').getAttribute('aria-pressed')).toBe('true')
    expect(panel(box)!.textContent).toContain('Dưới 1 triệu')
    // Chưa có API theo ngành thì không hiện nhầm hãng, máy mới của điện thoại.
    for (const none of ['Nhu cầu', 'Hãng', 'Samsung', 'Máy mới về'])
      expect(panel(box)!.textContent).not.toContain(none)
    const price = [...panel(box)!.querySelectorAll('a')].find(
      (a) => a.textContent === 'Dưới 1 triệu',
    )!
    expect(price.getAttribute('href')).toBe('/c/ban-phim?price=k1')
  })
})
