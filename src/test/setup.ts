import { afterAll, afterEach, beforeAll } from 'vitest'
import { setupServer } from 'msw/node'
import { handlers } from '@/mocks/handlers'
import { useAuthStore } from '@/stores/auth-store'

/**
 * Test dùng chung bộ handler với lúc dev (src/mocks/handlers.ts) qua msw/node.
 * Khi backend thật xong, có thể chạy cùng bộ test này với backend để đối chiếu hợp đồng API.
 */
export const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  useAuthStore.getState().clear()
})
afterAll(() => server.close())
