import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

/** Service worker chặn request /api/v1 ngay trong trình duyệt. File worker do plugin msw/vite phục vụ. */
export const worker = setupWorker(...handlers)
