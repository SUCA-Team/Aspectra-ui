/** Dữ liệu demo (nút "Nạp dữ liệu demo" trên /dev/screens) tạo đúng các trạng thái đã hứa. */
import { describe, expect, it } from 'vitest'
import { db } from './db'
import { seedDemoData } from './demo'
import { paymentOf } from './orders'

describe('seedDemoData', () => {
  it('tạo 7 đơn ở đủ trạng thái, một đánh giá của người mua và một món trong giỏ', async () => {
    await seedDemoData()
    const view = db.orders.map((o) => [o.id, o.status, paymentOf(o).status])
    expect(view).toEqual([
      [1, 'delivered', 'succeeded'],
      [2, 'pending_confirmation', 'succeeded'],
      [3, 'shipping', 'pending'],
      [4, 'cancelled', 'refund_pending'],
      [5, 'pending_payment', 'pending'],
      [6, 'delivered', 'succeeded'],
      [7, 'pending_confirmation', 'pending'],
    ])
    expect(db.orders[0]!.items.every((i) => i.review_id === null)).toBe(true)
    expect(db.userReviews).toHaveLength(1)
    expect(db.userReviews[0]!.feedback).not.toBeNull()
    expect([...db.carts.get(1)!.entries()]).toEqual([[10, 1]])
  })
})
