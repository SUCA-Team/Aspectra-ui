import axios from 'axios'
import { env } from '@/config/env'
import { useAuthStore } from '@/stores/auth-store'
import { toApiError } from './errors'

/**
 * HTTP client dùng chung. Mọi lời gọi API đi qua đây để:
 * - gắn tiền tố /api/v1 và token JWT;
 * - gửi mảng dạng lặp khóa (aspects=A&aspects=B) đúng cách FastAPI đọc list query;
 * - đổi mọi lỗi về ApiError;
 * - xóa phiên khi token hết hạn (UC08 luồng 5b).
 */
export const http = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  headers: { Accept: 'application/json' },
  paramsSerializer: { indexes: null },
})

http.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  // Không ghi đè nếu lời gọi đã tự đặt Authorization (ví dụ test gửi thay hai người dùng).
  if (token && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error)
    // 401 ở các endpoint khác đăng nhập nghĩa là token hết hạn / đã bị hủy.
    const url = axios.isAxiosError(error) ? (error.config?.url ?? '') : ''
    if (apiError.status === 401 && !url.startsWith('/auth/login')) {
      useAuthStore.getState().clear()
    }
    return Promise.reject(apiError)
  },
)
