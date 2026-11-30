import { useQueries } from '@tanstack/react-query'
import { productQuery, useCart, type DirectOrderItem, type ProductSummary } from '@/api'

/** Đường dẫn đặt thẳng (mua ngay, đặt lại đơn): /checkout?buy=12:2,7:1, giữ được khi tải lại trang. */
export const directCheckoutPath = (items: readonly DirectOrderItem[]) =>
  `/checkout?buy=${items.map((i) => `${i.product_id}:${i.quantity}`).join(',')}`

/** Đọc ?buy=; dòng sai thì bỏ, sản phẩm lặp lại thì cộng số lượng. */
export function parseDirectItems(value: string): DirectOrderItem[] {
  const quantities = new Map<number, number>()
  for (const part of value.split(',')) {
    const match = /^(\d+)(?::(\d+))?$/.exec(part.trim())
    const id = Number(match?.[1])
    const quantity = Number(match?.[2] ?? 1)
    if (id > 0 && quantity > 0) quantities.set(id, (quantities.get(id) ?? 0) + quantity)
  }
  return [...quantities].map(([product_id, quantity]) => ({ product_id, quantity }))
}

export interface CheckoutLine {
  product: Pick<ProductSummary, 'id' | 'name' | 'image_url'>
  quantity: number
  line_total: number
  available: boolean
  /** Vì sao không đặt được. */
  problem?: string
}

/** Các dòng sẽ đặt: của ?buy= khi đặt thẳng (`direct`), ngược lại là cả giỏ hàng. */
export function useCheckoutLines(direct: DirectOrderItem[] | null) {
  const cart = useCart()
  const products = useQueries({
    queries: (direct ?? []).map((i) => productQuery(i.product_id)),
  })
  if (!direct) {
    return {
      lines: cart.data?.lines as CheckoutLine[] | undefined,
      subtotal: cart.data?.subtotal ?? 0,
      error: cart.isError ? cart.error : null,
      refetch: () => void cart.refetch(),
    }
  }
  const failed = products.find((p) => p.isError)
  const ready = products.every((p) => p.data)
  const lines = ready
    ? direct.map(({ quantity }, i): CheckoutLine => {
        const p = products[i]!.data!
        const problem =
          p.status !== 'active'
            ? `${p.name} đã ngừng bán`
            : p.stock === 0
              ? `${p.name} đã hết hàng`
              : p.stock < quantity
                ? `${p.name} chỉ còn ${p.stock} sản phẩm`
                : undefined
        return {
          product: p,
          quantity,
          line_total: p.price * quantity,
          available: !problem,
          problem,
        }
      })
    : undefined
  return {
    lines,
    subtotal: lines?.reduce((sum, l) => sum + l.line_total, 0) ?? 0,
    error: failed ? failed.error : null,
    refetch: () => products.forEach((p) => void p.refetch()),
  }
}
