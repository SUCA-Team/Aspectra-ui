/**
 * Ảnh sản phẩm của danh mục mô phỏng, đặt ở public/products. Nguồn từng ảnh và lưu ý bản quyền:
 * docs/ANH-SAN-PHAM.md. Máy không có trong bảng thì image_url = null, giao diện dùng hình minh họa.
 */
const IMAGES: Record<string, [slug: string, count: number]> = {
  'iPhone 11 64GB': ['iphone-11', 1],
  'iPhone 7 Plus 128GB': ['iphone-7-plus', 1],
  'iPhone XR 64GB': ['iphone-xr', 1],
  'iPhone 8 Plus 64GB': ['iphone-8-plus', 1],
  'Samsung Galaxy Note 10 Lite': ['samsung-galaxy-note-10-lite', 3],
  'Samsung Galaxy A71': ['samsung-galaxy-a71', 3],
  'Xiaomi Redmi Note 9S': ['xiaomi-redmi-note-9s', 1],
  'Xiaomi Mi 9T': ['xiaomi-mi-9t', 1],
  'Samsung Galaxy A70': ['samsung-galaxy-a70', 3],
  'Samsung Galaxy M31': ['samsung-galaxy-m31', 1],
  'Xiaomi Redmi Note 8 Pro': ['xiaomi-redmi-note-8-pro', 1],
  'Samsung Galaxy A51 6GB/128GB': ['samsung-galaxy-a51', 3],
  'Oppo Reno3': ['oppo-reno3', 1],
  'Vsmart Joy 3': ['vsmart-joy-3', 1],
  'Xiaomi Redmi 9': ['xiaomi-redmi-9', 1],
  'Vsmart Live 4': ['vsmart-live-4', 1],
  'Samsung Galaxy A21s': ['samsung-galaxy-a21s', 3],
  'Oppo A31': ['oppo-a31', 1],
  'Vsmart Active 3': ['vsmart-active-3', 1],
  'Samsung Galaxy A50': ['samsung-galaxy-a50', 3],
  'Oppo A5 2020': ['oppo-a5-2020', 1],
  'Oppo A9 2020': ['oppo-a9-2020', 1],
  'Samsung Galaxy A31': ['samsung-galaxy-a31', 3],
}

export function productImages(name: string): string[] {
  const entry = IMAGES[name]
  if (!entry) return []
  const [slug, count] = entry
  return Array.from({ length: count }, (_, i) => `/products/${slug}-${i + 1}.webp`)
}
