import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { setupServer } from 'msw/node'
import { resetMockDb } from '@/mocks/db'
import { handlers } from '@/mocks/handlers'
import { useAuthStore } from '@/stores/auth-store'
import { useCompareStore } from '@/stores/compare-store'
import { useSavedStore } from '@/stores/saved-store'

/**
 * Test dùng chung bộ handler với lúc dev (src/mocks/handlers.ts) qua msw/node.
 * Mỗi test bắt đầu từ kho mock gốc; lượt chạy lại toàn bộ xong ngay (runDurationMs = 0).
 * Khi backend thật xong, có thể chạy cùng bộ test này với backend để đối chiếu hợp đồng API.
 */
export const server = setupServer(...handlers)

// jsdom chưa có window.scrollTo; ScrollRestoration gọi mỗi khi chuyển trang.
window.scrollTo = () => {}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => resetMockDb({ runDurationMs: 0 }))
afterEach(() => {
  server.resetHandlers()
  useAuthStore.getState().clear()
  useSavedStore.setState({ ids: [] })
  useCompareStore.setState({ ids: [], collapsed: false, full: false })
})
afterAll(() => server.close())
