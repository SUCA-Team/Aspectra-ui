import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ApiError, describeError, useAddToCart, type ProductSummary } from '@/api'
import { isStaffRole } from '@/constants/roles'
import { isSessionValid, useAuthStore } from '@/stores/auth-store'

/**
 * Nút "Thêm vào giỏ" dùng ở danh sách (MH-03). Chưa đăng nhập → đăng nhập rồi quay lại trang
 * đang xem (UC24 luồng 1a); tài khoản nhân viên không hiện nút; hết hàng thì khóa.
 */
export function AddToCartButton({
  product,
  className = '',
}: {
  product: Pick<ProductSummary, 'id' | 'stock' | 'name'>
  className?: string
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const hasSession = useAuthStore(isSessionValid)
  const role = useAuthStore((s) => s.role)
  const add = useAddToCart()
  const [added, setAdded] = useState(false)

  if (isStaffRole(role)) return null
  if (product.stock === 0) {
    return (
      <button type="button" className={`btn ${className}`} disabled>
        Tạm hết hàng
      </button>
    )
  }

  const onClick = () => {
    if (!hasSession) {
      void navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)
      return
    }
    add.mutate(
      { product_id: product.id, quantity: 1 },
      {
        onSuccess: () => {
          setAdded(true)
          setTimeout(() => setAdded(false), 2500)
        },
      },
    )
  }

  const error =
    add.error &&
    (add.error instanceof ApiError && add.error.code === 'OUT_OF_STOCK'
      ? add.error.message
      : describeError(add.error).message)

  const label = added ? 'Đã thêm vào giỏ' : 'Thêm vào giỏ'

  return (
    <>
      <button
        type="button"
        className={`btn ${added ? 'btn-out' : 'btn-pri'} ${className}`}
        disabled={add.isPending}
        aria-label={`${label}: ${product.name}`}
        onClick={onClick}
      >
        {added && '✓ '}
        {label}
      </button>
      <span role="status" className="sr-only">
        {added ? `Đã thêm ${product.name} vào giỏ hàng.` : ''}
      </span>
      {error && (
        <span role="alert" className="basis-full text-right text-xs text-neg-fg">
          {error}
        </span>
      )}
    </>
  )
}
