/** Mỗi máy trong danh mục mô phỏng có ảnh, và file ảnh thật sự nằm trong public/. */
import { describe, expect, it } from 'vitest'
import { PRODUCTS } from './catalog'

/** Chỉ lấy tên file, không nạp ảnh. */
const files = Object.keys(import.meta.glob('../../../public/products/*.webp'))

describe('Ảnh sản phẩm', () => {
  it('23 máy đều có ảnh đại diện trùng ảnh đầu tiên, file tồn tại', () => {
    for (const p of PRODUCTS) {
      expect(p.images.length, p.name).toBeGreaterThan(0)
      expect(p.image_url).toBe(p.images[0])
      for (const src of p.images) expect(files, src).toContain(`../../../public${src}`)
    }
  })
})
