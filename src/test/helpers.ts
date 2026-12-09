import { expect } from 'vitest'
import { ApiError, authApi } from '@/api'
import { MOCK_PASSWORD } from '@/mocks/data/users'
import { db, nextId } from '@/mocks/db'
import { useAuthStore } from '@/stores/auth-store'

/** Chờ promise bị từ chối với ApiError đúng mã trạng thái (và mã lỗi nếu có). */
export async function expectApiError(promise: Promise<unknown>, status: number, code?: string) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(ApiError)
  expect((error as ApiError).status).toBe(status)
  if (code) expect((error as ApiError).code).toBe(code)
  return error as ApiError
}

/** Đăng nhập bằng tài khoản mẫu và đặt phiên cho các lời gọi tiếp theo. */
export async function loginAs(email: string) {
  const res = await authApi.login({ email, password: MOCK_PASSWORD })
  useAuthStore.getState().setSession({
    accessToken: res.access_token,
    expiresIn: res.expires_in,
    role: res.role,
  })
  return res
}

export const ACCOUNTS = {
  buyer: 'buyer@aspectra.test',
  buyer2: 'buyer2@aspectra.test',
  sales: 'banhang@aspectra.test',
  category: 'quanly@aspectra.test',
  cs: 'cskh@aspectra.test',
  cs2: 'cskh2@aspectra.test',
  admin: 'admin@aspectra.test',
} as const

export const SHIPPING = {
  recipient_name: 'Nguyễn Văn Minh',
  phone: '0901234567',
  address: '125 Lê Lợi, Phường Bến Thành, TP. Hồ Chí Minh',
}

/**
 * Sản phẩm trong danh mục mock (danh mục 30 máy của backend, src/mocks/data/catalog.ts) dùng làm
 * dữ liệu test. Máy nào của backend cũng có đánh giá: cần máy chưa có đánh giá thì dùng
 * addUnreviewedProduct().
 */
export const PRODUCTS = {
  /** Galaxy A50: chỉ 2 đánh giá, chưa khía cạnh nào đủ 8 lượt nhắc nên là "Mới về". */
  A50: 1,
  /** Galaxy A51: tồn 12 (TC-53); kho đánh giá mẫu dùng chung được tính cho máy này. */
  A51: 3,
  /** Galaxy A70: 63 đánh giá, nhiều nhất Nhóm A. */
  A70: 4,
  /** Redmi Note 9S: tồn 5 (TC-29). */
  NOTE_9S: 7,
  /** iPhone 7 Plus: 22.290.000 ₫, đắt nhất Nhóm A. */
  IPHONE_7_PLUS: 8,
  /** Novaa Pulse 5: 790 đánh giá. */
  PULSE_5: 9,
  /** Novaa Lite 2: tồn 3 (TC-52). */
  LITE_2: 12,
  /** Kestra Neo 3: tồn 1 (TC-33). */
  NEO_3: 15,
  /** Kestra Max 20: hết hàng. */
  MAX_20: 16,
  /** Tano C1: 2.290.000 ₫, rẻ nhất. */
  TANO_C1: 29,
} as const

/** Thêm vào mock một sản phẩm vừa nhập, chưa có đánh giá nào (như sau UC15 thêm sản phẩm). */
export function addUnreviewedProduct(): number {
  const id = nextId('product')
  const base = db.products.find((p) => p.id === PRODUCTS.TANO_C1)!
  db.products.push({
    ...structuredClone(base),
    id,
    sku: `SP-${id}`,
    name: 'Tano T5',
    review_count: 0,
    avg_star: 0,
    image_url: null,
    images: [],
    is_new: true,
    stock: 20,
  })
  db.stockMovements.set(id, [])
  return id
}
