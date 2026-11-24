/**
 * Smoke test: dựng toàn bộ app (router + layout + guard + React Query + mock API) trong jsdom
 * để bảo đảm mọi đường dẫn render được và phân quyền theo vai trò hoạt động.
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import { authApi } from '@/api'
import { MOCK_PASSWORD } from '@/mocks/data/users'
import { useAuthStore } from '@/stores/auth-store'
import { AppProviders } from './providers'
import { queryClient } from './query-client'
import { routes } from './router'
import { SCREENS } from './screens'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let container: HTMLDivElement | null = null

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  queryClient.clear()
})

async function renderAt(path: string) {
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

async function waitFor(check: () => boolean, timeout = 3000) {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeout)
      throw new Error(`Hết thời gian chờ. DOM: ${container?.textContent?.slice(0, 300)}`)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20))
    })
  }
}

const text = () => container?.textContent ?? ''

async function loginAs(email: string) {
  const res = await authApi.login({ email, password: MOCK_PASSWORD })
  useAuthStore
    .getState()
    .setSession({ accessToken: res.access_token, expiresIn: res.expires_in, role: res.role })
}

describe('App smoke test', () => {
  it('trang chủ render layout mua sắm, footer ghi rõ dữ liệu mô phỏng, và hãng từ GET /brands', async () => {
    await renderAt('/')
    await waitFor(() => text().includes('MH-01'))
    expect(text()).toContain('Aspectra')
    expect(text()).toContain('dữ liệu mô phỏng')
    await waitFor(() => text().includes('Vsmart'))
  })

  it.each(
    Object.values(SCREENS).filter(
      (s) =>
        s.area === 'shop' &&
        !s.path.includes('account') &&
        !['/checkout', '/support'].includes(s.path) &&
        !s.path.includes(':orderCode'),
    ),
  )('$code render tại $path (công khai)', async (screen) => {
    await renderAt(screen.path.replace(':productId', '1'))
    await waitFor(() => text().includes(screen.code))
  })

  it('trang cần đăng nhập → chuyển về /login?next=...', async () => {
    const router = await renderAt('/account/orders')
    await waitFor(() => router.state.location.pathname === '/login')
    expect(router.state.location.search).toBe('?next=%2Faccount%2Forders')
  })

  it('khách vào khu quản trị → về /login', async () => {
    const router = await renderAt('/admin/accounts')
    await waitFor(() => router.state.location.pathname === '/login')
  })

  it('người mua vào khu quản trị → 403', async () => {
    await loginAs('buyer@aspectra.test')
    const router = await renderAt('/admin/accounts')
    await waitFor(() => router.state.location.pathname === '/403')
  })

  it('quản trị viên vào được khu quản trị, thấy sidebar và vai trò', async () => {
    await loginAs('admin@aspectra.test')
    await renderAt('/admin/accounts')
    await waitFor(() => text().includes('MH-21'))
    expect(text()).toContain('Mô hình phân tích')
    await waitFor(() => text().includes('Lê Hoàng Nam'))
  })

  it('CSKH thấy cả khu CSKH và khu bán hàng (xử lý đơn — B7)', async () => {
    await loginAs('cskh@aspectra.test')
    await renderAt('/cs/moderation')
    await waitFor(() => text().includes('MH-19'))
    await waitFor(() => text().includes('Khu bán hàng'))
  })

  it('quản lý ngành hàng không vào được hàng đợi sàng lọc của CSKH', async () => {
    await loginAs('quanly@aspectra.test')
    const router = await renderAt('/cs/moderation')
    await waitFor(() => router.state.location.pathname === '/403')
  })
})
