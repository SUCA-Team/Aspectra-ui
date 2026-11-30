/**
 * Dựng toàn bộ app (router + layout + guard + React Query + mock API) trong jsdom cho smoke test và
 * test từng màn. Gọi `renderAt(path)`; phần dọn dẹp tự chạy sau mỗi test.
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach } from 'vitest'
import { AppProviders } from '@/app/providers'
import { queryClient } from '@/app/query-client'
import { routes } from '@/app/router'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let container: HTMLDivElement | null = null

function cleanup() {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
  queryClient.clear()
}
afterEach(cleanup)

/** Mở app tại một đường dẫn; gọi lần nữa trong cùng test thì gỡ bản trước, như tải lại trang. */
export async function renderAt(path: string) {
  cleanup()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  await act(async () => {
    root!.render(
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>,
    )
  })
  return router
}

export function view(): HTMLDivElement {
  if (!container) throw new Error('Chưa gọi renderAt()')
  return container
}

export const text = () => container?.textContent ?? ''

/** Mỗi màn (thật hoặc placeholder) gắn data-screen="MH-xx" ở phần tử gốc. */
export const hasScreen = (code: string) => !!container?.querySelector(`[data-screen="${code}"]`)

export async function waitFor(check: () => boolean, timeout = 3000) {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeout)
      throw new Error(`Hết thời gian chờ. DOM: ${container?.textContent?.slice(0, 400)}`)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20))
    })
  }
}

/** Bấm nút / liên kết đầu tiên có đúng nội dung chữ (bỏ khoảng trắng hai đầu) hoặc khớp RegExp. */
export async function clickByText(label: string | RegExp, selector = 'button, a') {
  const el = [...view().querySelectorAll<HTMLElement>(selector)].find((e) => {
    const t = e.textContent?.trim() ?? ''
    return typeof label === 'string' ? t === label : label.test(t)
  })
  if (!el) throw new Error(`Không thấy "${label}"`)
  await act(async () => {
    el.click()
  })
}

/** Gõ giá trị vào ô nhập (kích hoạt onChange của React). */
export async function typeInto(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement
  const setter = Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!
  await act(async () => {
    setter.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
