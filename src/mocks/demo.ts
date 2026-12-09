/**
 * Dữ liệu cho buổi demo (chỉ dev, nút trên /dev/screens): tạo sẵn đơn ở đủ các trạng thái bằng
 * chính các điểm cuối mock — đúng luồng nghiệp vụ, không ghi thẳng vào db — để trình bày được mọi
 * màn mà không phải bấm tay từ đầu.
 *
 * Kết quả (mã đơn theo thứ tự tạo):
 *  #1 Minh · A51 + Redmi Note 9S · COD · đã giao            → MH-10/MH-11: viết đánh giá
 *  #2 Minh · iPhone 7 Plus · trực tuyến đã thanh toán · chờ xác nhận → MH-12/MH-13: xác nhận
 *  #3 Hà   · Vsmart Joy 3 · COD · đang giao                  → MH-13: cập nhật đã giao
 *  #4 Hà   · Galaxy A70 · trực tuyến đã thanh toán · đã hủy → MH-13: đánh dấu đã hoàn tiền
 *  #5 Minh · Vexo V20 · trực tuyến · chờ thanh toán          → MH-10: thanh toán ngay
 *  #6 Hà   · Lumira One · COD · đã giao, đã đánh giá         → MH-18: mở tóm tắt đơn
 *  #7 Hà   · Kestra K8 · COD · chờ xác nhận
 *  Giỏ của Minh còn Orbis Play 4 → MH-06
 */
import { env } from '@/config/env'
import { resetMockDb } from './db'

const SHIPPING = {
  recipient_name: 'Nguyễn Văn Minh',
  phone: '0901234567',
  address: '125 Lê Lợi, Phường Bến Thành, TP. Hồ Chí Minh',
}
const SHIPPING_HA = {
  recipient_name: 'Lê Thu Hà',
  phone: '0912554870',
  address: '45 Nguyễn Huệ, Phường Sài Gòn, TP. Hồ Chí Minh',
  note: 'Giao giờ hành chính',
}

async function call<T>(method: string, path: string, token?: string, body?: unknown, key?: string) {
  const res = await fetch(new URL(`${env.apiBaseUrl}${path}`, location.origin), {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(key ? { 'Idempotency-Key': key } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}`)
  return (res.status === 204 ? undefined : await res.json()) as T
}

const login = (email: string) =>
  call<{ access_token: string }>('POST', '/auth/login', undefined, {
    email,
    password: 'matkhau123',
  }).then((r) => r.access_token)

type Created = { id: number; redirect_url: string | null }

export async function seedDemoData() {
  resetMockDb()
  const minh = await login('buyer@aspectra.test')
  const ha = await login('buyer2@aspectra.test')
  const sales = await login('banhang@aspectra.test')
  let n = 0
  const order = async (
    token: string,
    items: [number, number][],
    method: 'cod' | 'mock_online',
    shipping = SHIPPING,
  ) => {
    for (const [product_id, quantity] of items) {
      await call('POST', '/cart/items', token, { product_id, quantity })
    }
    return call<Created>(
      'POST',
      '/orders',
      token,
      { ...shipping, payment_method: method },
      `demo-${++n}`,
    )
  }
  const pay = (token: string, o: Created) =>
    call('POST', `/mock-pay/${o.redirect_url!.split('/').at(-1)}`, token, { success: true })
  const move = async (o: Created, steps: string[], note?: string) => {
    for (const to_status of steps) {
      await call('PATCH', `/admin/orders/${o.id}/status`, sales, { to_status, note })
    }
  }

  const o1 = await order(
    minh,
    [
      [3, 1],
      [7, 1],
    ],
    'cod',
  )
  await move(o1, ['confirmed', 'shipping', 'delivered'])

  const o2 = await order(minh, [[8, 1]], 'mock_online')
  await pay(minh, o2)

  const o3 = await order(ha, [[6, 1]], 'cod', SHIPPING_HA)
  await move(o3, ['confirmed', 'shipping'])

  const o4 = await order(ha, [[4, 1]], 'mock_online', SHIPPING_HA)
  await pay(ha, o4)
  await move(o4, ['cancelled'], 'Khách gọi điện đổi ý, muốn chọn máy khác')

  await order(minh, [[20, 1]], 'mock_online')

  const o6 = await order(ha, [[17, 1]], 'cod', SHIPPING_HA)
  await move(o6, ['confirmed', 'shipping', 'delivered'])
  const detail = await call<{ items: { id: number }[] }>('GET', `/me/orders/${o6.id}`, ha)
  const written = await call<{ review: { id: number } }>(
    'POST',
    `/order-items/${detail.items[0]!.id}/review`,
    ha,
    {
      star: 4,
      content:
        'Camera chụp rất nét, màn hình đẹp. Pin tụt hơi nhanh khi chơi game, máy nóng nhẹ. Giao hàng nhanh, đóng gói kỹ.',
    },
  )
  await call('PUT', `/reviews/${written.review.id}/aspect-feedback`, ha, {
    items: [{ aspect_code: 'PERFORMANCE', polarity: 'neutral' }],
  })

  await order(ha, [[13, 1]], 'cod', SHIPPING_HA)

  // Giỏ còn một món để trình bày MH-06.
  await call('POST', '/cart/items', minh, { product_id: 24, quantity: 1 })
}
