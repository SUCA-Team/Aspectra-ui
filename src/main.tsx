import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from '@/app/providers'
import { router } from '@/app/router'
import '@/styles/index.css'

/** Bật mock API (MSW) khi dev và VITE_ENABLE_MOCKS=true — xem src/mocks. */
async function enableMocks() {
  // Viết thẳng import.meta.env.DEV (không qua biến trung gian) để khi build Vite thay bằng
  // `false` và loại bỏ hoàn toàn code mock khỏi bản production.
  if (!import.meta.env.DEV || import.meta.env.VITE_ENABLE_MOCKS !== 'true') return
  const [{ worker }, { startMockPersistence }] = await Promise.all([
    import('@/mocks/browser'),
    import('@/mocks/persist'),
  ])
  // Giữ dữ liệu mock (giỏ, đơn, phiên đăng nhập) qua lần tải lại trang.
  startMockPersistence()
  // MSW 3: `onUnhandledFrame` thay cho `onUnhandledRequest` của v2.
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true })
  console.info('[MSW] Đang dùng dữ liệu giả cho /api/v1. Tắt bằng VITE_ENABLE_MOCKS=false.')
}

void enableMocks().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  )
})
