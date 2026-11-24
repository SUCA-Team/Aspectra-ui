import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useCurrentUser } from '@/api'
import { canAccessArea, type AreaId } from '@/constants/roles'
import { isSessionValid, useAuthStore } from '@/stores/auth-store'

function FullPageMessage({ children }: { children: ReactNode }) {
  return <div className="flex min-h-[50vh] items-center justify-center text-muted">{children}</div>
}

/**
 * Bắt buộc đăng nhập. Chưa đăng nhập → chuyển tới /login?next=<trang hiện tại>
 * để đăng nhập xong quay lại đúng chỗ (QT-01 bước 10: giỏ hàng được giữ lại).
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const hasSession = useAuthStore(isSessionValid)
  const location = useLocation()
  if (!hasSession) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace />
  }
  return children
}

/**
 * Bắt buộc đúng vai trò cho một khu quản trị (phân quyền theo RACI, NF-04).
 * Đã đăng nhập nhưng sai vai trò → trang 403.
 */
export function RequireArea({ area, children }: { area: AreaId; children: ReactNode }) {
  const role = useAuthStore((s) => s.role)
  const { isPending, isError } = useCurrentUser()

  return (
    <RequireAuth>
      {isPending && !role ? (
        <FullPageMessage>Đang tải…</FullPageMessage>
      ) : isError && !role ? (
        <Navigate to="/login" replace />
      ) : canAccessArea(role, area) ? (
        children
      ) : (
        <Navigate to="/403" replace />
      )}
    </RequireAuth>
  )
}
