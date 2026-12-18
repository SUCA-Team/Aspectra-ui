/**
 * Tiện ích dùng chung cho các handler mock: đường dẫn, lỗi chuẩn, phân trang, xác thực vai trò.
 * Phản hồi theo đúng cấu trúc của backend (`src/api/wire.ts`), kể cả phần backend chưa có.
 */
import { HttpResponse } from 'msw'
import type { AspectStat, ProductDetail } from '@/api/types'
import type {
  AspectHighlightWire,
  ErrorResponseWire,
  ProductAspectsWire,
  ProductCardWire,
  ProductDetailWire,
} from '@/api/wire'
import { env } from '@/config/env'
import { ASPECT_LABELS } from '@/constants/aspects'
import type { UserRole } from '@/constants/roles'
import { sortRows, type SortValue } from '@/lib/sort'
import { aspectStatsFor, dataGroupOf, smoothed } from './data/catalog'
import type { MockUser } from './data/users'
import { BASE_RUN_ID, db } from './db'

export const api = (path: string) => `${env.apiBaseUrl}${path}`

/** Lỗi theo cấu trúc của backend (core/errors.py): { error: { code, message, fields } }. */
export const fail = (
  status: number,
  code: string,
  message: string,
  details?: Record<string, string>,
  headers?: HeadersInit,
) =>
  HttpResponse.json<ErrorResponseWire>(
    { error: { code, message, fields: details ?? null } },
    { status, headers },
  )

export const num = (v: string | null) => (v === null || v === '' ? undefined : Number(v))

/** size tối đa của mọi điểm cuối có phân trang (quy ước dưới Bảng 5.51). */
export const MAX_PAGE_SIZE = 50

/** Kiểm tra page ≥ 1 và 1 ≤ size ≤ 50; sai → 422 VALIDATION_ERROR (TC-04: size = 51). */
export function pageError(url: URL): Response | null {
  const page = num(url.searchParams.get('page'))
  const size = num(url.searchParams.get('size'))
  if (page !== undefined && !(Number.isInteger(page) && page >= 1)) {
    return fail(422, 'VALIDATION_ERROR', 'page bắt đầu từ 1.', { page: 'Tối thiểu 1' })
  }
  if (size !== undefined && !(Number.isInteger(size) && size >= 1 && size <= MAX_PAGE_SIZE)) {
    return fail(422, 'VALIDATION_ERROR', `size tối đa ${MAX_PAGE_SIZE}.`, { size: 'Từ 1 đến 50' })
  }
  return null
}

/** Phân trang: size mặc định 20, riêng danh sách đánh giá 10. */
/** Sắp xếp theo `sort_by`, `order` (BS-42); không có sort_by thì giữ nguyên, sai cột → 422. */
export function sortByQuery<T>(
  rows: T[],
  url: URL,
  columns: Record<string, (row: T) => SortValue>,
): [T[], null] | [null, Response] {
  const key = url.searchParams.get('sort_by')
  if (key === null) return [rows, null]
  const order = url.searchParams.get('order') ?? 'asc'
  const get = Object.hasOwn(columns, key) ? columns[key] : undefined
  if (!get || (order !== 'asc' && order !== 'desc')) {
    return [
      null,
      fail(422, 'VALIDATION_ERROR', 'Cách sắp xếp không hợp lệ.', {
        sort_by: Object.keys(columns).join(', '),
      }),
    ]
  }
  return [sortRows(rows, get, order), null]
}

export function paginate<T>(items: T[], url: URL, defaultSize = 20) {
  const page = Math.max(1, num(url.searchParams.get('page')) ?? 1)
  const size = Math.min(MAX_PAGE_SIZE, num(url.searchParams.get('size')) ?? defaultSize)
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

/** is_new đúng khi sản phẩm chưa có khía cạnh nào đạt 8 lượt nhắc (quy ước dưới Bảng 5.51). */
export function isNewProduct(p: ProductDetail): boolean {
  return !publishedStats(p).some((s) => s.n_total >= 8)
}

/** Khía cạnh có tỉ lệ khen (hoặc chê) cao nhất, đủ dữ liệu, không tính Đánh giá chung (BE-04). */
function topAspect(p: ProductDetail, count: 'n_pos' | 'n_neg'): AspectHighlightWire | null {
  const best = publishedStats(p)
    .filter((s) => s.enough_data && s.aspect !== 'GENERAL' && s[count] > 0)
    .sort((a, b) => b[count] / b.n_total - a[count] / a.n_total || b.n_total - a.n_total)[0]
  return best
    ? { aspect_code: best.aspect, ratio: best[count] / best.n_total, n_total: best.n_total }
    : null
}

/**
 * Thẻ sản phẩm như `GET /products` của backend (`ProductCard`), kèm các trường đề xuất BE-03,
 * BE-04 (`brand_id`, `stock`, `is_new`, `top_praise`, `top_complaint`).
 */
export function toSummary(p: (typeof db.products)[number]): ProductCardWire {
  return {
    id: p.id,
    name: p.name,
    brand: p.brand.name,
    brand_id: p.brand.id,
    price: p.price,
    image_url: p.image_url,
    avg_star: p.review_count > 0 ? p.avg_star : null,
    review_count: p.review_count,
    stock: p.stock,
    is_new: isNewProduct(p),
    top_praise: topAspect(p, 'n_pos'),
    top_complaint: topAspect(p, 'n_neg'),
  }
}

/** Chi tiết sản phẩm công khai như backend (`ProductDetail`), kèm `images`, `description` (BE-05). */
export function toDetail(p: (typeof db.products)[number]): ProductDetailWire {
  return {
    ...toSummary(p),
    brand_id: p.brand.id,
    sku: p.sku,
    specs: p.specs,
    data_group: dataGroupOf(p.id),
    stock: p.stock,
    status: p.status,
    images: p.images,
    description: p.description,
  }
}

/** Thống kê khía cạnh như `GET /products/{id}/aspects` của backend. */
export function toAspectsWire(p: (typeof db.products)[number]): ProductAspectsWire {
  return {
    product_id: p.id,
    run_id: db.publishedRunId,
    aspects: publishedStats(p).map((s) => ({
      code: s.aspect,
      name_vi: ASPECT_LABELS[s.aspect],
      n_pos: s.n_pos,
      n_neg: s.n_neg,
      n_neu: s.n_neu,
      n_total: s.n_total,
      smoothed_score: s.smoothed_score,
      enough_data: s.enough_data,
      anomaly: s.anomaly,
    })),
  }
}

export const findProduct = (id: number) => db.products.find((p) => p.id === id)
