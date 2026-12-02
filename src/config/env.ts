/** Đọc biến môi trường một chỗ duy nhất. Xem .env.example. */
export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  /**
   * Đang chạy trên dữ liệu giả (MSW): khi test, hoặc khi dev với VITE_ENABLE_MOCKS=true.
   * Bản build luôn gọi backend thật.
   */
  mocks:
    import.meta.env.MODE === 'test' ||
    (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS === 'true'),
} as const
