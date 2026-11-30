import { expect } from 'vitest'
import { ApiError, authApi } from '@/api'
import { MOCK_PASSWORD } from '@/mocks/data/users'
import { useAuthStore } from '@/stores/auth-store'

/** Chờ promise bị từ chối với ApiError đúng mã trạng thái (và mã lỗi nếu có). */
export async function expectApiError(promise: Promise<unknown>, status: number, code?: string) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(ApiError)
  expect((error as ApiError).status).toBe(status)
  if (code) expect((error as ApiError).code).toBe(code)
  return error as ApiError
}

/** Đăng nhập bằng tài khoản mẫu và đặt phiên cho các lời gọi tiếp theo. */
export async function loginAs(email: string) {
  const res = await authApi.login({ email, password: MOCK_PASSWORD })
  useAuthStore.getState().setSession({
    accessToken: res.access_token,
    expiresIn: res.expires_in,
    role: res.role,
  })
  return res
}

export const ACCOUNTS = {
  buyer: 'buyer@aspectra.test',
  buyer2: 'buyer2@aspectra.test',
  sales: 'banhang@aspectra.test',
  category: 'quanly@aspectra.test',
  cs: 'cskh@aspectra.test',
  cs2: 'cskh2@aspectra.test',
  admin: 'admin@aspectra.test',
} as const

export const SHIPPING = {
  recipient_name: 'Nguyễn Văn Minh',
  phone: '0901234567',
  address: '125 Lê Lợi, Phường Bến Thành, TP. Hồ Chí Minh',
}
