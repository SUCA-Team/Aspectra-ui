import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { CurrentUser } from '@/api/types'
import type { UserRole } from '@/constants/roles'

interface AuthState {
  accessToken: string | null
  /** Thời điểm hết hạn (ms epoch), tính từ expires_in khi đăng nhập. */
  expiresAt: number | null
  role: UserRole | null
  user: CurrentUser | null
  setSession: (input: { accessToken: string; expiresIn: number; role: UserRole }) => void
  setUser: (user: CurrentUser) => void
  clear: () => void
}

/**
 * Phiên đăng nhập (UC08). Token JWT gửi trong tiêu đề Authorization.
 * Lưu localStorage để giữ đăng nhập khi tải lại trang; đăng xuất gọi POST /auth/logout
 * để backend hủy phiên trong bảng auth_sessions.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      expiresAt: null,
      role: null,
      user: null,
      setSession: ({ accessToken, expiresIn, role }) =>
        set({ accessToken, role, expiresAt: Date.now() + expiresIn * 1000 }),
      setUser: (user) => set({ user, role: user.role }),
      clear: () => set({ accessToken: null, expiresAt: null, role: null, user: null }),
    }),
    {
      name: 'aspectra-auth',
      storage: createJSONStorage(() => localStorage),
    },
  ),
)

export function isSessionValid(state: Pick<AuthState, 'accessToken' | 'expiresAt'>): boolean {
  return Boolean(state.accessToken && state.expiresAt && state.expiresAt > Date.now())
}
