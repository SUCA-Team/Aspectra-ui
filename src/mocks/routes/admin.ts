/**
 * Mock khu quản trị Giai đoạn 1 — Phụ lục C (Bảng C.1):
 * UC12 bảng điều khiển · UC15 sản phẩm và tồn kho · UC16 tra cứu đánh giá ·
 * UC19 tài khoản · UC20–UC23 mô hình và lượt chạy.
 */
import { http, HttpResponse } from 'msw'
import type {
  AdminProduct,
  CreateRunRequest,
  CreateStaffRequest,
  CreateStockMovementRequest,
  DashboardRow,
  PublishRunRequest,
  ReviewSearchItem,
  UpdateUserRequest,
  UpsertProductRequest,
} from '@/api/types'
import { isAspectCode, type Polarity } from '@/constants/aspects'
import { MANUAL_STOCK_REASONS, type ProductStatus } from '@/constants/orders'
import { STAFF_ROLES, USER_ROLES, type UserRole } from '@/constants/roles'
import { BRANDS, REVIEWS, SMOOTHING_C } from '../data/catalog'
import { MOCK_PASSWORD } from '../data/users'
import { db, FLIP_CHECK_THRESHOLD, nextId, nowIso, type MockRun } from '../db'
import { api, authorize, fail, findProduct, num, paginate, publishedStats, readJson } from '../http'
import { moveStock } from '../orders'
import { revokeAllTokens } from './auth'

const CATEGORY = ['category_manager'] as const
const ADMIN = ['admin'] as const
const REVIEW_SEARCH = ['cs_agent', 'category_manager'] as const

/** Tỉ lệ chê toàn hệ thống dùng để làm mịn điểm chê trong mock (chỉ minh họa). */
const P_NEG_GLOBAL = 0.2

function adminProductView(p: AdminProduct) {
  return p
}

function validateProduct(body: Partial<UpsertProductRequest>, selfId?: number) {
  const details: Record<string, string> = {}
  if (!body.name?.trim()) details.name = 'Vui lòng nhập tên sản phẩm'
  if (!BRANDS.some((b) => b.id === body.brand_id)) details.brand_id = 'Chọn hãng'
  if (!body.sku?.trim()) details.sku = 'Vui lòng nhập mã sản phẩm'
  if (!(Number(body.price) > 0)) details.price = 'Giá phải lớn hơn 0'
  if (Object.keys(details).length) {
    return fail(422, 'VALIDATION_ERROR', 'Thông tin sản phẩm chưa hợp lệ.', details)
  }
  if (db.products.some((p) => p.sku === body.sku!.trim() && p.id !== selfId)) {
    return fail(409, 'SKU_EXISTS', 'Mã sản phẩm đã tồn tại.', { sku: 'Mã sản phẩm đã tồn tại' })
  }
  return null
}

/** Lượt chạy lại toàn bộ "chạy" trong db.runDurationMs rồi sang chờ công bố kèm báo cáo khác biệt. */
function refreshRuns() {
  for (const run of db.runs) {
    if (run.status !== 'running') continue
    if (Date.now() - Date.parse(run.started_at) < db.runDurationMs) {
      run.progress = Math.min(0.95, (Date.now() - Date.parse(run.started_at)) / db.runDurationMs)
      continue
    }
    run.progress = 1
    run.finished_at = nowIso()
    run.status = 'pending_publish'
    run.diff = {
      run_id: run.id,
      rank_changes: 5,
      max_rank_shift: 3,
      top_changes: [
        { aspect: 'BATTERY', before: 'Samsung Galaxy M31', after: 'Xiaomi Redmi Note 9S' },
      ],
      polarity_flip_ratio: 0.042,
      sample_check_required: 0.042 > FLIP_CHECK_THRESHOLD,
      flip_samples: [
        {
          review_id: 3,
          content: REVIEWS[2]!.content,
          aspect: 'PRICE',
          before: 'neutral',
          after: 'negative',
        },
      ],
      enough_data_changes: [{ product_id: 23, name: 'Samsung Galaxy A31', entered: false }],
    }
  }
}

function publish(run: MockRun) {
  for (const r of db.runs) if (r.status === 'published') r.status = 'superseded'
  run.status = 'published'
  db.publishedRunId = run.id
}

export const adminHandlers = [
  // ───────── UC12 ─────────
  http.get(api('/dashboard/aspects'), ({ request }) => {
    const [, denied] = authorize(request, CATEGORY)
    if (denied) return denied
    const url = new URL(request.url)
    const brandId = num(url.searchParams.get('brand_id'))
    // Chỉ đọc lượt đã công bố; `period` chưa mô phỏng (mọi khoảng thời gian trả cùng số liệu).
    const rows: DashboardRow[] = db.products
      .filter((p) => p.status === 'active' && p.review_count > 0)
      .filter((p) => brandId === undefined || p.brand.id === brandId)
      .map((p) => ({
        product: { id: p.id, name: p.name, brand: p.brand },
        cells: publishedStats(p).map((s) => ({
          aspect: s.aspect,
          smoothed_negative: (s.n_neg + SMOOTHING_C * P_NEG_GLOBAL) / (s.n_total + SMOOTHING_C),
          n_total: s.n_total,
          enough_data: s.enough_data,
          anomaly: s.anomaly,
        })),
      }))
    const totalNeg = rows.flatMap((r) => r.cells).reduce((s, c) => s + c.smoothed_negative, 0)
    const cellCount = rows.flatMap((r) => r.cells).length || 1
    return HttpResponse.json({
      run_id: db.publishedRunId,
      summary: {
        product_count: rows.length,
        review_count: rows.reduce((s, r) => s + (findProduct(r.product.id)?.review_count ?? 0), 0),
        negative_ratio: totalNeg / cellCount,
      },
      rows,
    })
  }),

  // ───────── UC15 ─────────
  http.get(api('/admin/products'), ({ request }) => {
    const [, denied] = authorize(request, CATEGORY)
    if (denied) return denied
    const url = new URL(request.url)
    const q = url.searchParams.get('q')?.toLowerCase()
    const brandId = num(url.searchParams.get('brand_id'))
    const stockState = url.searchParams.get('stock_state')
    const status = url.searchParams.get('status') as ProductStatus | null
    const list = db.products.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
        (brandId === undefined || p.brand.id === brandId) &&
        (!status || p.status === status) &&
        (stockState !== 'low' || (p.stock > 0 && p.stock <= 5)) &&
        (stockState !== 'out' || p.stock === 0),
    )
    return HttpResponse.json(paginate(list.map(adminProductView), url))
  }),

  http.get(api('/admin/products/:id'), ({ request, params }) => {
    const [, denied] = authorize(request, CATEGORY)
    if (denied) return denied
    const p = findProduct(Number(params.id))
    return p
      ? HttpResponse.json(adminProductView(p))
      : fail(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm.')
  }),

  http.post(api('/admin/products'), async ({ request }) => {
    const [, denied] = authorize(request, CATEGORY)
    if (denied) return denied
    const body = await readJson<UpsertProductRequest>(request)
    const invalid = validateProduct(body)
    if (invalid) return invalid
    // Sản phẩm mới: nhãn "Sản phẩm mới", điểm khởi đầu P_global (QT-03b); tồn kho 0 cho tới khi nhập.
    const product: AdminProduct = {
      id: nextId('product'),
      sku: body.sku!.trim(),
      name: body.name!.trim(),
      brand: BRANDS.find((b) => b.id === body.brand_id)!,
      price: Number(body.price),
      description: body.description ?? null,
      specs: body.specs ?? {},
      images: body.images ?? [],
      image_url: body.images?.[0] ?? null,
      avg_star: 0,
      review_count: 0,
      stock: 0,
      is_new: true,
      status: 'active',
    }
    db.products.push(product)
    db.stockMovements.set(product.id, [])
    return HttpResponse.json(product, { status: 201 })
  }),

  http.put(api('/admin/products/:id'), async ({ request, params }) => {
    const [, denied] = authorize(request, CATEGORY)
    if (denied) return denied
    const p = findProduct(Number(params.id))
    if (!p) return fail(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm.')
    const body = await readJson<UpsertProductRequest>(request)
    const invalid = validateProduct(body, p.id)
    if (invalid) return invalid
    Object.assign(p, {
      sku: body.sku!.trim(),
      name: body.name!.trim(),
      brand: BRANDS.find((b) => b.id === body.brand_id)!,
      price: Number(body.price),
      description: body.description ?? null,
      specs: body.specs ?? p.specs,
      images: body.images ?? p.images,
    })
    return HttpResponse.json(p)
  }),

  http.patch(api('/admin/products/:id/status'), async ({ request, params }) => {
    const [, denied] = authorize(request, CATEGORY)
    if (denied) return denied
    const p = findProduct(Number(params.id))
    if (!p) return fail(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm.')
    const { status } = await readJson<{ status: ProductStatus }>(request)
    if (status !== 'active' && status !== 'discontinued') {
      return fail(422, 'VALIDATION_ERROR', 'Trạng thái không hợp lệ.', { status: 'Không hợp lệ' })
    }
    // Ngừng kinh doanh: ẩn khỏi cửa hàng, dòng giỏ đang có được đánh dấu; đơn cũ giữ nguyên (TC-51).
    p.status = status
    return HttpResponse.json(p)
  }),

  http.get(api('/admin/products/:id/stock-movements'), ({ request, params }) => {
    const [, denied] = authorize(request, CATEGORY)
    if (denied) return denied
    const id = Number(params.id)
    if (!findProduct(id)) return fail(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm.')
    return HttpResponse.json(db.stockMovements.get(id) ?? [])
  }),

  http.post(api('/admin/products/:id/stock-movements'), async ({ request, params }) => {
    const [user, denied] = authorize(request, CATEGORY)
    if (denied) return denied
    const p = findProduct(Number(params.id))
    if (!p) return fail(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm.')
    const body = await readJson<CreateStockMovementRequest>(request)
    if (
      !MANUAL_STOCK_REASONS.includes(body.reason!) ||
      !Number.isInteger(body.quantity) ||
      body.quantity! < 0
    ) {
      return fail(422, 'VALIDATION_ERROR', 'Điều chỉnh tồn kho chưa hợp lệ.', {
        quantity: 'Số lượng không hợp lệ',
      })
    }
    // [GIẢ ĐỊNH] nhập hàng: +quantity; hư hỏng: −quantity; kiểm kê: quantity là số đếm thực tế.
    const delta =
      body.reason === 'restock'
        ? body.quantity!
        : body.reason === 'damage'
          ? -body.quantity!
          : body.quantity! - p.stock
    if (delta === 0)
      return fail(422, 'VALIDATION_ERROR', 'Số lượng không đổi.', { quantity: 'Khác 0' })
    // Điều chỉnh làm tồn kho âm → từ chối, không ghi lịch sử (UC15 luồng 4a, TC-52).
    if (p.stock + delta < 0)
      return fail(409, 'NEGATIVE_STOCK', 'Số lượng vượt quá tồn kho hiện có.')
    moveStock(p.id, delta, body.reason!, user.full_name, { note: body.note })
    return HttpResponse.json(
      { stock: p.stock, movement: db.stockMovements.get(p.id)![0] },
      { status: 201 },
    )
  }),

  // ───────── UC16 ─────────
  http.get(api('/reviews/search'), ({ request }) => {
    const [, denied] = authorize(request, REVIEW_SEARCH)
    if (denied) return denied
    const url = new URL(request.url)
    const productId = num(url.searchParams.get('product_id'))
    const aspect = url.searchParams.get('aspect')
    const polarity = url.searchParams.get('polarity') as Polarity | null
    const belowTau = url.searchParams.get('below_tau')
    const source = url.searchParams.get('source')
    const q = url.searchParams.get('q')?.toLowerCase()
    if (aspect && !isAspectCode(aspect)) {
      return fail(422, 'VALIDATION_ERROR', 'Khía cạnh không hợp lệ.', { aspect: 'Không hợp lệ' })
    }
    // Kho mẫu: đánh giá UIT-ViSFD gắn với Galaxy A51 (id 12) + đánh giá người mua vừa viết.
    const a51 = findProduct(12)!
    const pool: ReviewSearchItem[] = [
      ...db.userReviews.map((r) => {
        const order = db.orders.find((o) => o.items.some((i) => i.id === r.order_item_id))
        const product = findProduct(r.product_id)!
        return {
          id: r.id,
          star: r.star,
          content: r.content,
          source: 'user' as const,
          created_at: r.created_at,
          aspects: r.aspects,
          product: { id: product.id, name: product.name },
          order_id: order?.id ?? null,
        }
      }),
      ...REVIEWS.map((r) => ({ ...r, product: { id: a51.id, name: a51.name }, order_id: null })),
    ]
    const list = pool.filter(
      (r) =>
        (productId === undefined || r.product.id === productId) &&
        (!source || r.source === source) &&
        (!q || r.content.toLowerCase().includes(q)) &&
        (!aspect && !polarity && belowTau === null
          ? true
          : r.aspects.some(
              (t) =>
                (!aspect || t.aspect === aspect) &&
                (!polarity || t.polarity === polarity) &&
                (belowTau === null || Boolean(t.below_tau) === (belowTau === 'true')),
            )),
    )
    return HttpResponse.json(paginate(list, url))
  }),

  // ───────── UC19 ─────────
  http.get(api('/admin/users'), ({ request }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const url = new URL(request.url)
    const role = url.searchParams.get('role') as UserRole | null
    const list = db.users.filter((u) => !role || u.role === role).map(({ password: _p, ...u }) => u)
    return HttpResponse.json(paginate(list, url))
  }),

  http.post(api('/admin/users'), async ({ request }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const body = await readJson<CreateStaffRequest>(request)
    const details: Record<string, string> = {}
    if (!body.full_name?.trim()) details.full_name = 'Vui lòng nhập họ tên'
    if (!body.email?.includes('@')) details.email = 'Email không hợp lệ'
    // Người mua tự đăng ký; quản trị viên chỉ tạo tài khoản nhân viên.
    if (!STAFF_ROLES.includes(body.role as (typeof STAFF_ROLES)[number]))
      details.role = 'Chọn vai trò nhân viên'
    if (Object.keys(details).length)
      return fail(422, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ.', details)
    if (db.users.some((u) => u.email === body.email)) {
      return fail(409, 'EMAIL_EXISTS', 'Email đã được sử dụng.', { email: 'Email đã được sử dụng' })
    }
    // Thực tế hệ thống gửi lời mời đặt mật khẩu; mock dùng mật khẩu chung để đăng nhập thử.
    const user = {
      id: nextId('user'),
      email: body.email!,
      full_name: body.full_name!.trim(),
      role: body.role!,
      is_locked: false,
      last_login_at: null,
      password: MOCK_PASSWORD,
    }
    db.users.push(user)
    const { password: _p, ...publicUser } = user
    return HttpResponse.json(publicUser, { status: 201 })
  }),

  http.patch(api('/admin/users/:id'), async ({ request, params }) => {
    const [admin, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const target = db.users.find((u) => u.id === Number(params.id))
    if (!target) return fail(404, 'NOT_FOUND', 'Không tìm thấy tài khoản.')
    const body = await readJson<UpdateUserRequest>(request)
    // Không tự khóa hoặc tự đổi vai trò của chính mình (UC19 luồng 3a).
    if (target.id === admin.id && (body.role !== undefined || body.is_locked !== undefined)) {
      return fail(422, 'SELF_CHANGE', 'Bạn không thể tự khóa hoặc tự đổi vai trò của chính mình.')
    }
    if (body.role !== undefined && !USER_ROLES.includes(body.role)) {
      return fail(422, 'VALIDATION_ERROR', 'Vai trò không hợp lệ.', { role: 'Không hợp lệ' })
    }
    if (body.role !== undefined) target.role = body.role
    if (body.is_locked !== undefined) {
      target.is_locked = body.is_locked
      // Khóa tài khoản → hủy mọi phiên đăng nhập (UC19 bước 4, TC-55).
      if (body.is_locked) revokeAllTokens(target.id)
    }
    const { password: _p, ...publicUser } = target
    return HttpResponse.json(publicUser)
  }),

  // ───────── UC20, UC22 ─────────
  http.get(api('/admin/models'), ({ request }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    return HttpResponse.json(db.models)
  }),

  http.get(api('/admin/models/:id'), ({ request, params }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const model = db.models.find((m) => m.id === Number(params.id))
    return model ? HttpResponse.json(model) : fail(404, 'NOT_FOUND', 'Không tìm thấy phiên bản.')
  }),

  http.post(api('/admin/models/:id/approve'), ({ request, params }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const model = db.models.find((m) => m.id === Number(params.id))
    if (!model) return fail(404, 'NOT_FOUND', 'Không tìm thấy phiên bản.')
    if (model.status !== 'candidate')
      return fail(409, 'INVALID_TRANSITION', 'Chỉ duyệt được phiên bản ứng viên.')
    refreshRuns()
    if (db.runs.some((r) => r.status === 'running')) {
      return fail(409, 'RUN_IN_PROGRESS', 'Đang có một lượt phân tích chạy.')
    }
    // Điểm duyệt thứ nhất: ứng viên thành đang hoạt động, mô hình cũ ngừng dùng, tạo lượt chạy lại
    // toàn bộ; số liệu công khai vẫn đọc lượt cũ tới điểm duyệt thứ hai (UC22, TC-57).
    for (const m of db.models) if (m.status === 'active') m.status = 'retired'
    model.status = 'active'
    const run: MockRun = {
      id: Math.max(...db.runs.map((r) => r.id)) + 1,
      model_id: model.id,
      status: 'running',
      full_rerun: true,
      started_at: nowIso(),
      finished_at: null,
      progress: 0,
    }
    db.runs.push(run)
    return HttpResponse.json({ models: db.models, run })
  }),

  http.post(api('/admin/models/:id/reject'), ({ request, params }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const model = db.models.find((m) => m.id === Number(params.id))
    if (!model) return fail(404, 'NOT_FOUND', 'Không tìm thấy phiên bản.')
    if (model.status !== 'candidate')
      return fail(409, 'INVALID_TRANSITION', 'Chỉ từ chối được phiên bản ứng viên.')
    model.status = 'retired'
    return HttpResponse.json({ models: db.models })
  }),

  // ───────── UC21, UC23 ─────────
  http.get(api('/admin/runs'), ({ request }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    refreshRuns()
    return HttpResponse.json(
      [...db.runs].sort((a, b) => b.id - a.id).map(({ diff: _d, ...run }) => run),
    )
  }),

  http.post(api('/admin/runs'), async ({ request }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    refreshRuns()
    if (db.runs.some((r) => r.status === 'running')) {
      return fail(409, 'RUN_IN_PROGRESS', 'Đang có một lượt phân tích chạy.')
    }
    const { scope } = await readJson<CreateRunRequest>(request)
    if (scope !== 'new' && scope !== 'all') {
      return fail(422, 'VALIDATION_ERROR', 'Phạm vi không hợp lệ.', { scope: 'new hoặc all' })
    }
    const active = db.models.find((m) => m.status === 'active')!
    const run: MockRun = {
      id: Math.max(...db.runs.map((r) => r.id)) + 1,
      model_id: active.id,
      status: scope === 'new' ? 'published' : 'running',
      full_rerun: scope === 'all',
      started_at: nowIso(),
      finished_at: scope === 'new' ? nowIso() : null,
      progress: scope === 'new' ? 1 : 0,
    }
    db.runs.push(run)
    // Lượt chỉ gồm đánh giá mới, dùng mô hình đang hoạt động: công bố ngay (UC21 bước 4).
    if (scope === 'new') publish(run)
    const { diff: _d, ...view } = run
    return HttpResponse.json(view, { status: 202 })
  }),

  http.get(api('/admin/runs/:id/diff'), ({ request, params }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    refreshRuns()
    const run = db.runs.find((r) => r.id === Number(params.id))
    if (!run?.diff) return fail(404, 'NOT_FOUND', 'Lượt này chưa có báo cáo khác biệt.')
    return HttpResponse.json(run.diff)
  }),

  http.post(api('/admin/runs/:id/publish'), async ({ request, params }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    refreshRuns()
    const run = db.runs.find((r) => r.id === Number(params.id))
    if (!run) return fail(404, 'NOT_FOUND', 'Không tìm thấy lượt chạy.')
    if (run.status !== 'pending_publish')
      return fail(409, 'INVALID_TRANSITION', 'Lượt này không ở trạng thái chờ công bố.')
    const body = await readJson<PublishRunRequest>(request)
    // Tỉ lệ đảo cực vượt ngưỡng: chưa xác nhận đã kiểm mẫu thì không cho duyệt (UC23 luồng 3a, TC-58).
    if (run.diff?.sample_check_required && !body.sample_checked) {
      return fail(409, 'SAMPLE_CHECK_REQUIRED', 'Cần kiểm mẫu và xác nhận trước khi duyệt công bố.')
    }
    publish(run)
    const { diff: _d, ...view } = run
    return HttpResponse.json(view)
  }),

  http.post(api('/admin/runs/:id/reject'), ({ request, params }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    refreshRuns()
    const run = db.runs.find((r) => r.id === Number(params.id))
    if (!run) return fail(404, 'NOT_FOUND', 'Không tìm thấy lượt chạy.')
    if (run.status !== 'pending_publish')
      return fail(409, 'INVALID_TRANSITION', 'Lượt này không ở trạng thái chờ công bố.')
    // Từ chối: số liệu công khai giữ nguyên lượt đang công bố (UC23 luồng 4a).
    run.status = 'rejected'
    const { diff: _d, ...view } = run
    return HttpResponse.json(view)
  }),
]
