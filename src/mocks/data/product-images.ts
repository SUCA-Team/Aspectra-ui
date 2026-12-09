/**
 * Ảnh thật của 7/8 máy Nhóm A, đặt ở public/products (Q2, N-03). Nguồn từng ảnh và lưu ý bản
 * quyền: docs/ANH-SAN-PHAM.md. Galaxy A50s và 22 máy hư cấu Nhóm B không có ảnh: image_url = null,
 * giao diện dùng hình minh họa (src/lib/phone-art.ts).
 */
const IMAGES: Record<string, [slug: string, count: number]> = {
  'Samsung Galaxy A50': ['samsung-galaxy-a50', 3],
  'Samsung Galaxy A51': ['samsung-galaxy-a51', 3],
  'Samsung Galaxy A70': ['samsung-galaxy-a70', 3],
  'Samsung Galaxy A71': ['samsung-galaxy-a71', 3],
  'Vsmart Joy 3': ['vsmart-joy-3', 1],
  'Xiaomi Redmi Note 9S': ['xiaomi-redmi-note-9s', 1],
  'iPhone 7 Plus': ['iphone-7-plus', 1],
}

export function productImages(name: string): string[] {
  const entry = IMAGES[name]
  if (!entry) return []
  const [slug, count] = entry
  return Array.from({ length: count }, (_, i) => `/products/${slug}-${i + 1}.webp`)
}
