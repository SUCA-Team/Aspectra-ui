/** Đọc biến môi trường một chỗ duy nhất. Xem .env.example. */
export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
} as const
