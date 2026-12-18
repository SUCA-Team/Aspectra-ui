/// <reference types="vitest/config" />
/**
 * Kiểm thử với backend THẬT (không MSW): `npm run test:live`. Cần backend đang chạy và tài khoản
 * mẫu của backend (`python -m app.cli seed-users`) cùng một mật khẩu, đặt ở biến LIVE_PASSWORD.
 * Bộ này ghi dữ liệu (đơn hàng, đánh giá, tồn kho): chạy trên CSDL thử, không chạy trên dữ liệu thật.
 *   LIVE_API=http://localhost:8000/api/v1 LIVE_PASSWORD=... npm run test:live
 */
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    // node, không phải jsdom: jsdom áp dụng CORS như trình duyệt, còn giao diện thật đi qua proxy
    // của Vite nên backend không bật CORS.
    environment: 'node',
    include: ['src/**/*.live.ts'],
    setupFiles: ['./src/live/storage.ts'],
    testTimeout: 30_000,
    fileParallelism: false,
    env: {
      VITE_API_BASE_URL: process.env.LIVE_API ?? 'http://localhost:8000/api/v1',
      VITE_LIVE_PASSWORD: process.env.LIVE_PASSWORD ?? '',
    },
  },
})
