import { describe, expect, it } from 'vitest'
import { directCheckoutPath, parseDirectItems } from './checkout'

describe('Đặt thẳng qua đường dẫn', () => {
  it('đường dẫn và đọc lại khớp nhau', () => {
    const items = [
      { product_id: 12, quantity: 2 },
      { product_id: 7, quantity: 1 },
    ]
    expect(directCheckoutPath(items)).toBe('/checkout?buy=12:2,7:1')
    expect(parseDirectItems('12:2,7:1')).toEqual(items)
  })

  it('thiếu số lượng là 1; trùng sản phẩm thì cộng; phần sai thì bỏ', () => {
    expect(parseDirectItems('12')).toEqual([{ product_id: 12, quantity: 1 }])
    expect(parseDirectItems('12:1,12:2')).toEqual([{ product_id: 12, quantity: 3 }])
    expect(parseDirectItems('abc,0:1,5:0,-3:2,8:1')).toEqual([{ product_id: 8, quantity: 1 }])
    expect(parseDirectItems('')).toEqual([])
  })
})
