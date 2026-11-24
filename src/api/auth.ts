/** UC07, UC08 — đăng ký, đăng nhập, đăng xuất, thông tin người dùng hiện tại. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isSessionValid, useAuthStore } from '@/stores/auth-store'
import { http } from './client'
import type {
  CurrentUser,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from './types'

export const authApi = {
  register: (body: RegisterRequest) =>
    http.post<RegisterResponse>('/auth/register', body).then((r) => r.data),
  login: (body: LoginRequest) => http.post<LoginResponse>('/auth/login', body).then((r) => r.data),
  logout: () => http.post<void>('/auth/logout').then(() => undefined),
  me: () => http.get<CurrentUser>('/auth/me').then((r) => r.data),
}

export const authKeys = {
  me: ['auth', 'me'] as const,
}

export function useCurrentUser() {
  const hasSession = useAuthStore(isSessionValid)
  const setUser = useAuthStore((s) => s.setUser)
  return useQuery({
    queryKey: authKeys.me,
    queryFn: async () => {
      const user = await authApi.me()
      setUser(user)
      return user
    },
    enabled: hasSession,
    staleTime: 5 * 60_000,
  })
}

export function useRegister() {
  return useMutation({ mutationFn: authApi.register })
}

export function useLogin() {
  const queryClient = useQueryClient()
  const setSession = useAuthStore((s) => s.setSession)
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      setSession({ accessToken: data.access_token, expiresIn: data.expires_in, role: data.role })
      void queryClient.invalidateQueries({ queryKey: authKeys.me })
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  const clear = useAuthStore((s) => s.clear)
  return useMutation({
    mutationFn: authApi.logout,
    // Kể cả khi gọi API lỗi (token đã hết hạn) vẫn xóa phiên phía trình duyệt.
    onSettled: () => {
      clear()
      queryClient.removeQueries({ queryKey: authKeys.me })
    },
  })
}
