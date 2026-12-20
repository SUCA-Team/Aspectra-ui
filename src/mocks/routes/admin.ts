/**
 * Mock khu quản trị Giai đoạn 1 — Phụ lục C (Bảng C.1):
 * UC12 bảng điều khiển · UC15 sản phẩm và tồn kho · UC16 tra cứu đánh giá ·
 * UC19 tài khoản và nhật ký · UC20–UC23 mô hình, lượt chạy và lịch chạy.
 */
import { http, HttpResponse } from 'msw'
import type {
  AdminProduct,
  CreateRunRequest,
  CreateStaffRequest,
  CreateStockMovementRequest,
  DashboardRow,
  ModelVersion,
  PublishRunRequest,
  ReviewSearchItem,
  RunDiffReport,
  UpdateUserRequest,
  UpsertProductRequest,
} from '@/api/types'
import type {
  AuditLogWire,
  DiffOutWire,
  ModelOutWire,
  ModelsOverviewWire,
  ReviewOrderSummaryWire,
  ReviewSearchItemWire,
  RunOutWire,
  ScheduleInWire,
  ScheduleOutWire,
  UserOutWire,
} from '@/api/wire'
import {
  ASPECT_CODES,
  DASHBOARD_PERIODS,
  isAspectCode,
  type DashboardPeriod,
  type Polarity,
} from '@/constants/aspects'
import {
  LOW_STOCK_MAX,
  MANUAL_STOCK_REASONS,
  RETRAIN_LABEL_TARGET,
  type ProductStatus,
} from '@/constants/orders'
import { ROLE_LABELS, STAFF_ROLES, USER_ROLES, type UserRole } from '@/constants/roles'
import {
  BRANDS,
  P_GLOBAL,
  P_GLOBAL_NEG,
  REVIEWS,
  SAMPLE_PRODUCT_ID,
  SMOOTHING_C,
} from '../data/catalog'
import type { MockUser } from '../data/users'
import { db, FLIP_CHECK_THRESHOLD, nextId, nowIso, type MockRun } from '../db'
import {
  api,
  authorize,
  fail,
  findProduct,
  isNewProduct,
  num,
  pageError,
  paginate,
  publishedStats,
  readJson,
  sortByQuery,
  toDetail,
} from '../http'
import { queueRefOf, visibleReviews } from '../moderation'
import { monitoringFor } from '../monitoring'
import { moveStock, paymentOf } from '../orders'
import { revokeAllTokens } from './auth'

const CATEGORY = ['category_manager'] as const
const ADMIN = ['admin'] as const
const REVIEW_SEARCH = ['cs_agent', 'category_manager'] as const

function adminProductView(p: AdminProduct): AdminProduct {
  return { ...p, is_new: isNewProduct(p) }
}

/** Các điểm cuối dưới đây trả đúng dạng của backend (`schema.gen.ts`); adapter đổi sang giao diện. */
function wirePage<T, W>(page: { items: T[] } & Record<string, unknown>, map: (item: T) => W) {
  return { ...page, items: page.items.map(map) }
}

function toModelOut(m: ModelVersion): ModelOutWire {
  return {
    id: m.id,
    name: m.name,
    encoder: 'vinai/phobert-base-v2',
    status: m.status,
    created_at: m.created_at,
    temperature: m.params.temperature,
    tau: m.params.tau,
    others_threshold: m.params.other_threshold ?? 0.39,
    f1_aspect: m.metrics.aspect_macro_f1 ?? null,
    f1_sentiment: m.metrics.sentiment_macro_f1 ?? null,
    metrics: {
      ece: m.metrics.ece,
      per_aspect_f1: m.metrics.per_aspect_f1,
      sentiment_macro_f1_note: m.metrics.sentiment_macro_f1_note,
    },
    approved_at: m.status === 'candidate' ? null : m.created_at,
    approved_by: null,
  }
}

function toReviewSearchWire(r: ReviewSearchItem) {
  return {
    id: r.id,
    content: r.content,
    star: r.star,
    posted_at: r.created_at,
    source: r.source,
    product: r.product,
    has_order: r.has_order,
    labels: r.aspects.map((a) => ({
      aspect_code: a.aspect,
      polarity: a.polarity,
      confidence: a.confidence ?? 1,
      below_tau: a.below_tau ?? false,
    })),
    // Giai đoạn 2 (BE-27): backend chưa trả, chỉ mock có.
    queue: r.queue,
  } satisfies ReviewSearchItemWire
}

/** Nhật ký thao tác chỉ thêm, không sửa (DR-09); mới nhất trước. */
function audit(actor: string, action: string, target: string) {
  db.auditLogs.unshift({ id: nextId('audit'), actor, action, target, created_at: nowIso() })
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

function modelsOverview(): ModelsOverviewWire {
  const active = db.models.find((m) => m.status === 'active')
  return {
    items: db.models.map(toModelOut),
    aspect_priors: ASPECT_CODES.map((aspect) => ({
      aspect_code: aspect,
      p_global: P_GLOBAL[aspect],
      p_global_neg: P_GLOBAL_NEG[aspect],
      c_value: SMOOTHING_C,
    })),
    corrected_reviews: db.correctedLabels,
    corrected_target: RETRAIN_LABEL_TARGET,
    days_since_training: active
      ? Math.floor((Date.now() - Date.parse(active.created_at)) / 86_400_000)
      : null,
    retrain_after_days: 90,
  }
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

/** Tài khoản như backend (`UserOut`); không lộ mật khẩu. */
function toUserOut({ password: _p, ...u }: MockUser): UserOutWire {
  return {
    ...u,
    created_at: u.created_at ?? '2026-11-01T00:00:00Z',
    last_login_at: u.last_login_at ?? null,
  }
}

/** Số đánh giá giả định của một lượt chạy lại toàn bộ, để báo tiến độ dạng đã xử lý / tổng. */
const RUN_TOTAL = 8812

/** Lượt chạy như backend (`RunOut`). */
function toRunOut({ diff: _d, ...run }: MockRun): RunOutWire {
  const running = run.status === 'running'
  return {
    id: run.id,
    model_version_id: run.model_id,
    scope: run.full_rerun ? 'all' : 'new',
    status: run.status,
    triggered_by: null,
    started_at: run.started_at,
    finished_at: run.finished_at ?? null,
    published_at:
      run.status === 'published' || run.status === 'superseded'
        ? (run.finished_at ?? run.started_at)
        : null,
    processed: running ? Math.round(run.progress * RUN_TOTAL) : null,
    total: running ? RUN_TOTAL : null,
    scheduled: run.scheduled ?? false,
    model_name: db.models.find((m) => m.id === run.model_id)?.name ?? '',
  }
}

/** Báo cáo khác biệt như backend (`DiffOut`): mẫu đảo cực gom theo bình luận. */
function toDiffOut(d: RunDiffReport): DiffOutWire {
  const byReview = new Map<number, DiffOutWire['flip_samples'][number]>()
  for (const f of d.flip_samples) {
    const sample = byReview.get(f.review_id) ?? {
      review_id: f.review_id,
      content: f.content,
      changes: [],
    }
    sample.changes.push({ aspect_code: f.aspect, old: f.before, new: f.after })
    byReview.set(f.review_id, sample)
  }
  const cells = (entered: boolean) =>
    d.enough_data_changes
      .filter((c) => c.entered === entered)
      .map((c) => ({ product: c.name, aspect_code: c.aspect ?? 'GENERAL' }))
  return {
    run_id: d.run_id,
    compared_with_run_id: db.publishedRunId,
    products_rank_changed: d.rank_changes,
    max_rank_change: d.max_rank_shift,
    mean_rank_change: d.rank_changes > 0 ? d.max_rank_shift / 2 : 0,
    top_changes: d.top_changes.map((c) => ({
      aspect_code: c.aspect,
      old_top: c.before,
      new_top: c.after,
    })),
    entered_enough_data: cells(true),
    left_enough_data: cells(false),
    reviews_compared:
      d.polarity_flip_ratio > 0 ? Math.round(byReview.size / d.polarity_flip_ratio) : 0,
    reviews_flipped: byReview.size,
    flip_rate: d.polarity_flip_ratio,
    flip_threshold: FLIP_CHECK_THRESHOLD,
    flip_samples: [...byReview.values()],
  }
}

/** Lần chạy kế tiếp của lịch: lần đầu tiên sau bây giờ, theo giờ Việt Nam (UTC+7). */
function nextRunAt(runTime: string): string {
  const [h, m] = runTime.split(':').map(Number)
  const now = Date.now()
  const day = new Date(now + 7 * 3_600_000)
  let next = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h! - 7, m!)
  if (next <= now) next += 86_400_000
  return new Date(next).toISOString()
}

/** Lịch chạy như backend (`ScheduleOut`); giờ dạng HH:MM:SS. */
function toScheduleOut(): ScheduleOutWire {
  const s = db.schedule
  return {
    enabled: s.enabled,
    interval_days: s.interval_days,
    run_time: `${s.run_time}:00`,
    next_run_at: s.enabled ? nextRunAt(s.run_time) : null,
    set_by: s.set_by,
    updated_at: s.updated_at,
  }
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
      top_changes: [{ aspect: 'BATTERY', before: 'Novaa Pulse 5', after: 'Xiaomi Redmi Note 9S' }],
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
      enough_data_changes: [{ name: 'Kestra Max 20', aspect: 'STORAGE', entered: false }],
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
    const period = url.searchParams.get('period')
    if (period && !DASHBOARD_PERIODS.includes(period as DashboardPeriod)) {
      return fail(422, 'VALIDATION_ERROR', 'Khoảng thời gian không hợp lệ.', {
        period: '7d, 30d, 90d hoặc all',
      })
    }
    // Chỉ đọc lượt đã công bố; mock chưa lọc theo `period` (mọi khoảng trả cùng số liệu).
    const rows: DashboardRow[] = db.products
      .filter((p) => p.status === 'active' && p.review_count > 0)
      .filter((p) => brandId === undefined || p.brand.id === brandId)
      .map((p) => ({
        product: { id: p.id, name: p.name, brand: p.brand },
        cells: publishedStats(p).map((s) => ({
          aspect: s.aspect,
          // Mục 5.3.6: điểm chê = (N_neg + C · P_global_neg[khía cạnh]) / (N_total + C).
          smoothed_negative:
            (s.n_neg + SMOOTHING_C * P_GLOBAL_NEG[s.aspect]) / (s.n_total + SMOOTHING_C),
          n_pos: s.n_pos,
          n_neg: s.n_neg,
          n_neu: s.n_neu,
          n_total: s.n_total,
          enough_data: s.enough_data,
          anomaly: s.anomaly,
        })),
      }))
    const cells = rows.flatMap((r) => r.cells)
    const mentions = cells.reduce((sum, c) => sum + c.n_total, 0)
    return HttpResponse.json({
      run_id: db.publishedRunId,
      // Mock không lọc theo ngày đăng nên không có mốc.
      as_of: null,
      summary: {
        review_count: rows.reduce((s, r) => s + (findProduct(r.product.id)?.review_count ?? 0), 0),
        product_count: rows.length,
        // Tỉ lệ chê chung: số lượt chê trên tổng số lượt nhắc của mọi khía cạnh.
        negative_rate: mentions ? cells.reduce((sum, c) => sum + c.n_neg, 0) / mentions : 0,
      },
      rows,
      // Trung vị điểm chê của từng khía cạnh, chỉ tính các ô đủ dữ liệu.
      aspect_medians: ASPECT_CODES.map((aspect) => ({
        aspect,
        median_negative: median(
          cells.filter((c) => c.aspect === aspect && c.enough_data).map((c) => c.smoothed_negative),
        ),
      })),
    })
  }),

  // ───────── UC15 ─────────
  http.get(api('/admin/products'), ({ request }) => {
    const [, denied] = authorize(request, CATEGORY)
    if (denied) return denied
    const url = new URL(request.url)
    const invalidPage = pageError(url)
    if (invalidPage) return invalidPage
    const q = url.searchParams.get('q')?.toLowerCase()
    const brandId = num(url.searchParams.get('brand_id'))
    const stockState = url.searchParams.get('stock_state')
    const status = url.searchParams.get('status') as ProductStatus | null
    const list = db.products.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
        (brandId === undefined || p.brand.id === brandId) &&
        (!status || p.status === status) &&
        // Sắp hết: tồn kho từ 1 đến 5; hết hàng: bằng 0 (UC15).
        (stockState !== 'low' || (p.stock > 0 && p.stock <= LOW_STOCK_MAX)) &&
        (stockState !== 'out' || p.stock === 0),
    )
    const [sorted, invalidSort] = sortByQuery(list.map(adminProductView), url, {
      name: (p) => p.name,
      price: (p) => p.price,
      stock: (p) => p.stock,
      avg_star: (p) => (p.review_count > 0 ? p.avg_star : null),
      status: (p) => (p.status === 'active' ? 0 : 1),
    })
    if (invalidSort) return invalidSort
    return HttpResponse.json(wirePage(paginate(sorted, url), toDetail))
  }),

  http.get(api('/admin/products/:id'), ({ request, params }) => {
    const [, denied] = authorize(request, CATEGORY)
    if (denied) return denied
    const p = findProduct(Number(params.id))
    return p
      ? HttpResponse.json(toDetail(p))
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
    return HttpResponse.json(toDetail(product), { status: 201 })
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
      image_url: (body.images ?? p.images)[0] ?? null,
    })
    return HttpResponse.json(toDetail(p))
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
    return HttpResponse.json(toDetail(p))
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
    // Nhập hàng: số nhập thêm; hư hỏng, thất lạc: số mất đi; kiểm kê: số đếm thực tế, hệ thống
    // ghi phần chênh lệch có dấu vào lịch sử (Bảng C.1).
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
    const invalidPage = pageError(url)
    if (invalidPage) return invalidPage
    const productId = num(url.searchParams.get('product_id'))
    const aspect = url.searchParams.get('aspect')
    const polarity = url.searchParams.get('polarity') as Polarity | null
    const belowTau = url.searchParams.get('below_tau')
    const source = url.searchParams.get('source')
    const q = url.searchParams.get('q')?.toLowerCase()
    if (aspect && !isAspectCode(aspect)) {
      return fail(422, 'VALIDATION_ERROR', 'Khía cạnh không hợp lệ.', { aspect: 'Không hợp lệ' })
    }
    // Kho mẫu: đánh giá UIT-ViSFD gắn với Galaxy A51 + đánh giá người mua vừa viết.
    const a51 = findProduct(SAMPLE_PRODUCT_ID)!
    const pool: ReviewSearchItem[] = visibleReviews().map(
      ({ product_id, order_item_id, ...review }) => {
        const product = (product_id === null ? undefined : findProduct(product_id)) ?? a51
        return {
          ...review,
          product: { id: product.id, name: product.name },
          has_order: db.orders.some((o) => o.items.some((i) => i.id === order_item_id)),
          queue: queueRefOf(review.id),
        }
      },
    )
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
    const [sorted, invalidSort] = sortByQuery(list, url, {
      created_at: (r) => r.created_at,
      star: (r) => r.star,
      product: (r) => r.product.name,
      // Độ tin cậy thấp nhất trong các nhãn của đánh giá.
      confidence: (r) =>
        r.aspects.length > 0 ? Math.min(...r.aspects.map((t) => t.confidence ?? 1)) : null,
      source: (r) => r.source,
    })
    if (invalidSort) return invalidSort
    return HttpResponse.json(wirePage(paginate(sorted, url), toReviewSearchWire))
  }),

  // Tóm tắt đơn liên quan của một đánh giá, không gồm thông tin nhận hàng (UC16 bước 4).
  http.get(api('/reviews/:id/order'), ({ request, params }) => {
    const [, denied] = authorize(request, REVIEW_SEARCH)
    if (denied) return denied
    const review = db.userReviews.find((r) => r.id === Number(params.id))
    const order =
      review && db.orders.find((o) => o.items.some((i) => i.id === review.order_item_id))
    // Đánh giá nạp từ UIT-ViSFD không gắn với đơn hàng (UC16 luồng 4a).
    if (!review || !order) return fail(404, 'NOT_FOUND', 'Đánh giá này không gắn với đơn hàng.')
    const item = order.items.find((i) => i.id === review.order_item_id)!
    const body: ReviewOrderSummaryWire = {
      order_code: order.code,
      order_status: order.status,
      delivered_at: order.history.find((h) => h.to_status === 'delivered')?.created_at ?? null,
      payment_method: order.payment_method,
      payment_status: paymentOf(order).status,
      product: {
        id: item.product_id,
        name: item.product_name,
        unit_price: item.unit_price,
        quantity: item.quantity,
      },
    }
    return HttpResponse.json(body)
  }),

  // ───────── UC19 ─────────
  http.get(api('/admin/users'), ({ request }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const url = new URL(request.url)
    const invalidPage = pageError(url)
    if (invalidPage) return invalidPage
    const role = url.searchParams.get('role') as UserRole | null
    const list = db.users.filter((u) => !role || u.role === role).map(toUserOut)
    const [sorted, invalidSort] = sortByQuery(list, url, {
      full_name: (u) => u.full_name,
      role: (u) => USER_ROLES.indexOf(u.role),
      is_locked: (u) => (u.is_locked ? 1 : 0),
      last_login_at: (u) => u.last_login_at,
    })
    if (invalidSort) return invalidSort
    return HttpResponse.json(paginate(sorted, url))
  }),

  http.post(api('/admin/users'), async ({ request }) => {
    const [admin, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const body = await readJson<CreateStaffRequest>(request)
    const details: Record<string, string> = {}
    if (!body.full_name?.trim()) details.full_name = 'Vui lòng nhập họ tên'
    if (!body.email?.includes('@')) details.email = 'Email không hợp lệ'
    // Người mua tự đăng ký; quản trị viên chỉ tạo tài khoản nhân viên.
    if (!STAFF_ROLES.includes(body.role as (typeof STAFF_ROLES)[number]))
      details.role = 'Chọn vai trò nhân viên'
    // Mật khẩu ban đầu do quản trị viên đặt, tối thiểu 8 ký tự (UC19 bước 2).
    if ((body.password ?? '').length < 8) details.password = 'Tối thiểu 8 ký tự'
    if (Object.keys(details).length)
      return fail(422, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ.', details)
    if (db.users.some((u) => u.email === body.email)) {
      return fail(409, 'EMAIL_EXISTS', 'Email đã được sử dụng.', { email: 'Email đã được sử dụng' })
    }
    // Quản trị viên trao mật khẩu ban đầu trực tiếp cho nhân viên; lời mời qua email là GĐ2.
    const user: MockUser = {
      id: nextId('user'),
      email: body.email!,
      full_name: body.full_name!.trim(),
      role: body.role!,
      is_locked: false,
      created_at: nowIso(),
      last_login_at: null,
      password: body.password!,
    }
    db.users.push(user)
    audit(admin.full_name, 'user.create', `Tài khoản ${user.email} (${ROLE_LABELS[user.role]})`)
    return HttpResponse.json(toUserOut(user), { status: 201 })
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
    if (body.role !== undefined && body.role !== target.role) {
      target.role = body.role
      audit(admin.full_name, 'user.role', `Tài khoản ${target.email} → ${ROLE_LABELS[body.role]}`)
    }
    if (body.is_locked !== undefined && body.is_locked !== target.is_locked) {
      target.is_locked = body.is_locked
      // Khóa tài khoản → hủy mọi phiên đăng nhập (UC19 bước 4, TC-55).
      if (body.is_locked) revokeAllTokens(target.id)
      audit(
        admin.full_name,
        body.is_locked ? 'user.lock' : 'user.unlock',
        `Tài khoản ${target.email}`,
      )
    }
    return HttpResponse.json(toUserOut(target))
  }),

  http.get(api('/admin/audit-logs'), ({ request }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const url = new URL(request.url)
    const invalidPage = pageError(url)
    if (invalidPage) return invalidPage
    const [sorted, invalidSort] = sortByQuery(db.auditLogs, url, {
      created_at: (l) => l.created_at,
      actor: (l) => l.actor,
      action: (l) => l.action,
      target: (l) => l.target,
    })
    if (invalidSort) return invalidSort
    return HttpResponse.json(
      wirePage(paginate(sorted, url), (l): AuditLogWire => ({
        ...l,
        actor_id: null,
        target_type: l.action.split('.')[0] ?? '',
        target_id: 0,
        detail: null,
      })),
    )
  }),

  // ───────── UC20, UC22 ─────────
  http.get(api('/admin/models'), ({ request }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    return HttpResponse.json(modelsOverview())
  }),

  http.get(api('/admin/models/:id'), ({ request, params }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const model = db.models.find((m) => m.id === Number(params.id))
    return model
      ? HttpResponse.json(toModelOut(model))
      : fail(404, 'NOT_FOUND', 'Không tìm thấy phiên bản.')
  }),

  // Chỉ số theo dõi qua các lượt (UC20, Bảng 5.55). Bộ lọc metric_code, from, to như backend.
  http.get(api('/admin/models/:id/monitoring'), ({ request, params }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const id = Number(params.id)
    if (!db.models.some((m) => m.id === id))
      return fail(404, 'NOT_FOUND', 'Không tìm thấy phiên bản mô hình.')
    refreshRuns()
    const url = new URL(request.url)
    const metric = url.searchParams.get('metric_code')
    const from = url.searchParams.get('from')
    const to = url.searchParams.get('to')
    const points = monitoringFor(id, db.runs).filter(
      (p) =>
        (!metric || p.metric_code === metric) &&
        (!from || p.run_started_at.slice(0, 10) >= from) &&
        (!to || p.run_started_at.slice(0, 10) <= to),
    )
    return HttpResponse.json(points)
  }),

  http.post(api('/admin/models/:id/approve'), ({ request, params }) => {
    const [admin, denied] = authorize(request, ADMIN)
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
    audit(admin.full_name, 'model.approve', `Phiên bản mô hình ${model.name}`)
    return HttpResponse.json({ models: db.models.map(toModelOut), run: toRunOut(run) })
  }),

  http.post(api('/admin/models/:id/reject'), ({ request, params }) => {
    const [admin, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const model = db.models.find((m) => m.id === Number(params.id))
    if (!model) return fail(404, 'NOT_FOUND', 'Không tìm thấy phiên bản.')
    if (model.status !== 'candidate')
      return fail(409, 'INVALID_TRANSITION', 'Chỉ từ chối được phiên bản ứng viên.')
    model.status = 'retired'
    audit(admin.full_name, 'model.reject', `Phiên bản mô hình ${model.name}`)
    return HttpResponse.json({ models: db.models.map(toModelOut) })
  }),

  // Khôi phục phiên bản cũ: ngừng dùng → ứng viên, rồi duyệt theo UC22 như mô hình mới (UC20).
  http.post(api('/admin/models/:id/restore'), ({ request, params }) => {
    const [admin, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const model = db.models.find((m) => m.id === Number(params.id))
    if (!model) return fail(404, 'NOT_FOUND', 'Không tìm thấy phiên bản.')
    if (model.status !== 'retired')
      return fail(409, 'INVALID_TRANSITION', 'Chỉ khôi phục được phiên bản đã ngừng dùng.')
    model.status = 'candidate'
    audit(admin.full_name, 'model.restore', `Phiên bản mô hình ${model.name}`)
    return HttpResponse.json({ models: db.models.map(toModelOut) })
  }),

  // ───────── UC21, UC23 ─────────
  http.get(api('/admin/runs'), ({ request }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    refreshRuns()
    const url = new URL(request.url)
    const invalidPage = pageError(url)
    if (invalidPage) return invalidPage
    return HttpResponse.json(paginate([...db.runs].sort((a, b) => b.id - a.id).map(toRunOut), url))
  }),

  http.get(api('/admin/runs/schedule'), ({ request }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    return HttpResponse.json(toScheduleOut())
  }),

  // Lịch chạy: bật hoặc tắt, chu kỳ theo ngày (1–365), giờ chạy theo giờ Việt Nam (UC21, TC-63).
  http.put(api('/admin/runs/schedule'), async ({ request }) => {
    const [admin, denied] = authorize(request, ADMIN)
    if (denied) return denied
    const body = await readJson<ScheduleInWire>(request)
    const details: Record<string, string> = {}
    if (typeof body.enabled !== 'boolean') details.enabled = 'Bắt buộc'
    const days = body.interval_days
    if (!Number.isInteger(days) || days! < 1 || days! > 365) details.interval_days = 'Từ 1 đến 365'
    if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(body.run_time ?? '')) {
      details.run_time = 'Dạng HH:mm'
    }
    if (Object.keys(details).length) {
      return fail(422, 'VALIDATION_ERROR', 'Lịch chạy không hợp lệ.', details)
    }
    db.schedule = {
      enabled: body.enabled!,
      interval_days: days!,
      run_time: body.run_time!.slice(0, 5),
      set_by: admin.id,
      updated_at: nowIso(),
    }
    audit(
      admin.full_name,
      'batch.schedule_update',
      db.schedule.enabled
        ? `Lịch chạy ${db.schedule.run_time}, ${db.schedule.interval_days === 1 ? 'hằng ngày' : `${db.schedule.interval_days} ngày một lần`}`
        : 'Tắt lịch chạy',
    )
    return HttpResponse.json(toScheduleOut())
  }),

  http.post(api('/admin/runs'), async ({ request }) => {
    const [admin, denied] = authorize(request, ADMIN)
    if (denied) return denied
    refreshRuns()
    if (db.runs.some((r) => r.status === 'running')) {
      return fail(409, 'RUN_IN_PROGRESS', 'Đang có một lượt phân tích chạy.')
    }
    const { scope } = await readJson<CreateRunRequest>(request)
    if (scope !== 'new' && scope !== 'all') {
      return fail(422, 'VALIDATION_ERROR', 'Phạm vi không hợp lệ.', { scope: 'new hoặc all' })
    }
    // Còn lượt chạy lại toàn bộ chờ công bố: không chạy lượt đánh giá mới (UC21 luồng 1b, TC-62).
    if (scope === 'new' && db.runs.some((r) => r.status === 'pending_publish')) {
      return fail(
        409,
        'PUBLISH_PENDING',
        'Đang có lượt chạy lại toàn bộ chờ duyệt công bố; hãy duyệt hoặc từ chối trước.',
      )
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
    audit(
      admin.full_name,
      'run.start',
      `Lượt phân tích #${run.id} (${scope === 'all' ? 'toàn bộ dữ liệu' : 'đánh giá mới'})`,
    )
    // Lượt chỉ gồm đánh giá mới, dùng mô hình đang hoạt động: công bố ngay (UC21 bước 4).
    if (scope === 'new') publish(run)
    return HttpResponse.json(toRunOut(run), { status: 202 })
  }),

  http.get(api('/admin/runs/:id/diff'), ({ request, params }) => {
    const [, denied] = authorize(request, ADMIN)
    if (denied) return denied
    refreshRuns()
    const run = db.runs.find((r) => r.id === Number(params.id))
    if (!run?.diff) return fail(404, 'NOT_FOUND', 'Lượt này chưa có báo cáo khác biệt.')
    return HttpResponse.json(toDiffOut(run.diff))
  }),

  http.post(api('/admin/runs/:id/publish'), async ({ request, params }) => {
    const [admin, denied] = authorize(request, ADMIN)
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
    audit(admin.full_name, 'run.publish', `Lượt phân tích #${run.id}`)
    return HttpResponse.json(toRunOut(run))
  }),

  http.post(api('/admin/runs/:id/reject'), ({ request, params }) => {
    const [admin, denied] = authorize(request, ADMIN)
    if (denied) return denied
    refreshRuns()
    const run = db.runs.find((r) => r.id === Number(params.id))
    if (!run) return fail(404, 'NOT_FOUND', 'Không tìm thấy lượt chạy.')
    if (run.status !== 'pending_publish')
      return fail(409, 'INVALID_TRANSITION', 'Lượt này không ở trạng thái chờ công bố.')
    // Từ chối: số liệu công khai giữ nguyên lượt đang công bố (UC23 luồng 4a).
    run.status = 'rejected'
    audit(admin.full_name, 'run.reject', `Lượt phân tích #${run.id}`)
    return HttpResponse.json(toRunOut(run))
  }),
]
