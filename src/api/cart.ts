/** UC24 — giỏ hàng. Chỉ người mua đã đăng nhập (chưa đăng nhập → 401, luồng 1a). */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { http } from './client'
import type { AddCartItemRequest, Cart } from './types'

export const cartApi = {
  get: () => http.get<Cart>('/cart').then((r) => r.data),
  add: (body: AddCartItemRequest) => http.post<Cart>('/cart/items', body).then((r) => r.data),
  update: (productId: number, quantity: number) =>
    http.patch<Cart>(`/cart/items/${productId}`, { quantity }).then((r) => r.data),
  remove: (productId: number) =>
    http.delete<void>(`/cart/items/${productId}`).then(() => undefined),
}

export const cartKeys = { cart: ['cart'] as const }

export function useCart() {
  const role = useAuthStore((s) => s.role)
  return useQuery({ queryKey: cartKeys.cart, queryFn: cartApi.get, enabled: role === 'buyer' })
}

/** Số món trong giỏ cho badge trên header (UC24 bước 3). */
export function useCartCount() {
  const { data } = useCart()
  return data?.lines.reduce((sum, l) => sum + l.quantity, 0) ?? 0
}

function useCartMutation<TVars>(fn: (vars: TVars) => Promise<Cart | void>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      if (data) queryClient.setQueryData(cartKeys.cart, data)
      else void queryClient.invalidateQueries({ queryKey: cartKeys.cart })
    },
  })
}

/** Lỗi 409 khi tổng số lượng vượt tồn kho (luồng 2a), 404 khi sản phẩm không còn bán. */
export function useAddToCart() {
  return useCartMutation(cartApi.add)
}

export function useUpdateCartItem() {
  return useCartMutation((v: { productId: number; quantity: number }) =>
    cartApi.update(v.productId, v.quantity),
  )
}

export function useRemoveCartItem() {
  return useCartMutation(cartApi.remove)
}
