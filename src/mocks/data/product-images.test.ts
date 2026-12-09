/** Ảnh thật chỉ có ở 7/8 máy Nhóm A (Q2); file ảnh thật sự nằm trong public/. */
import { describe, expect, it } from 'vitest'
import { PRODUCTS } from './catalog'

/** Chỉ lấy tên file, không nạp ảnh. */
const files = Object.keys(import.meta.glob('../../../public/products/*.webp'))

describe('Ảnh sản phẩm', () => {
  it('máy Nhóm A trừ Galaxy A50s có ảnh đại diện trùng ảnh đầu tiên, file tồn tại; Nhóm B không có ảnh', () => {
    const withImages = PRODUCTS.filter((p) => p.images.length > 0).map((p) => p.name)
    expect(withImages).toEqual(
      PRODUCTS.slice(0, 8)
        .map((p) => p.name)
        .filter((name) => name !== 'Samsung Galaxy A50s'),
    )
    for (const p of PRODUCTS) {
      expect(p.image_url).toBe(p.images[0] ?? null)
      for (const src of p.images) expect(files, src).toContain(`../../../public${src}`)
    }
  })
})
