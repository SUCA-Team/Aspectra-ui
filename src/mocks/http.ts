/** Tiện ích dùng chung cho các handler mock: đường dẫn, lỗi chuẩn, phân trang, xác thực vai trò. */
import { HttpResponse } from 'msw'
import type { ApiErrorBody, AspectStat, ProductDetail, ProductSummary } from '@/api/types'
import { env } from '@/config/env'
import type { UserRole } from '@/constants/roles'
import { aspectStatsFor, smoothed } from './data/catalog'
import type { MockUser } from './data/users'
import { BASE_RUN_ID, db } from './db'

export const api = (path: string) => `${env.apiBaseUrl}${path}`

/** Lỗi theo cấu trúc chung của mục 5.3.7: { code, message, details }. */
export const fail = (
  status: number,
  code: string,
  message: string,
  details?: Record<string, string>,
  headers?: HeadersInit,
) => HttpResponse.json<ApiErrorBody>({ code, message, details }, { status, headers })

export const num = (v: string | null) => (v === null || v === '' ? undefined : Number(v))

export function paginate<T>(items: T[], url: URL, defaultSize = 20) {
  const page = Math.max(1, num(url.searchParams.get('page')) ?? 1)
  const size = num(url.searchParams.get('size')) ?? defaultSize
  return { items: items.slice((page - 1) * size, page * size), page, size, total: items.length }
}

export function tokenOf(request: Request) {
  return request.headers.get('Authorization')?.replace('Bearer ', '') ?? null
}

export function currentUser(request: Request): MockUser | undefined {
  const token = tokenOf(request)
  const id = token ? db.tokens.get(token) : undefined
  const user = db.users.find((u) => u.id === id)
  return user && !user.is_locked ? user : undefined
}

/**
 * Xác thực + phân quyền: chưa đăng nhập → 401; sai vai trò → 403 (NF-04).
 * Trả về `[user, null]` hoặc `[null, response]` để handler `return` ngay.
 */
export function authorize(
  request: Request,
  roles?: readonly UserRole[],
): [MockUser, null] | [null, Response] {
  const user = currentUser(request)
  if (!user) return [null, fail(401, 'UNAUTHORIZED', 'Phiên đăng nhập đã hết hạn.')]
  if (roles && !roles.includes(user.role)) {
    return [
      null,
      fail(403, 'FORBIDDEN', 'Tài khoản của bạn không có quyền thực hiện thao tác này.'),
    ]
  }
  return [user, null]
}

export async function readJson<T>(request: Request): Promise<Partial<T>> {
  try {
    return ((await request.json()) ?? {}) as Partial<T>
  } catch {
    return {}
  }
}

/**
 * Thống kê khía cạnh theo lượt đã công bố. Lượt gốc dùng số liệu của thiết kế; lượt công bố sau
 * đó (TC-59) cộng thêm một lượt khen mỗi khía cạnh có nhắc tới, để thấy được số liệu đã đổi.
 */
export function publishedStats(product: ProductDetail): AspectStat[] {
  const base = aspectStatsFor(product)
  if (db.publishedRunId === BASE_RUN_ID) return base
  return base.map((s) => {
    if (s.n_total === 0) return s
    const n_pos = s.n_pos + 1
    const n_total = s.n_total + 1
    return {
      ...s,
      n_pos,
      n_total,
      smoothed_score: smoothed(s.aspect, n_pos, n_total),
      enough_data: n_total >= 8,
    }
  })
}

/** Bản rút gọn sản phẩm cho danh sách, giỏ hàng, gợi ý. */
export function toSummary(p: (typeof db.products)[number]): ProductSummary {
  const stats = p.review_count > 0 ? publishedStats(p).filter((s) => s.enough_data) : []
  const top = stats
    .map((s) => ({ aspect: s.aspect, positive_ratio: s.n_pos / s.n_total, n_total: s.n_total }))
    .sort((a, b) => b.positive_ratio - a.positive_ratio)[0]
  return {
    id: p.id,
    name: p.name,
    brand: p.brand,
    price: p.price,
    image_url: p.image_url,
    avg_star: p.avg_star,
    review_count: p.review_count,
    stock: p.stock,
    is_new: p.is_new,
    top_aspect: top ?? null,
  }
}

export const findProduct = (id: number) => db.products.find((p) => p.id === id)
