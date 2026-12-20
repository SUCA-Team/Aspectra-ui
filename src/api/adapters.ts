/**
 * Đổi dữ liệu backend (`wire.ts`) sang kiểu giao diện dùng (`types.ts`). Component chỉ thấy kiểu
 * của `types.ts`, nên backend đổi tên trường thì chỉ sửa ở đây.
 *
 * Trường backend chưa trả (đề xuất BE-xx) được điền giá trị an toàn: giao diện ẩn phần dùng tới
 * trường đó thay vì lỗi.
 */
import { isAspectCode, POLARITIES, type Polarity } from '@/constants/aspects'
import type {
  AdminProduct,
  AdminUser,
  AnalysisRun,
  AnalyzeResponse,
  AspectHighlight,
  AspectInfo,
  AspectStat,
  AuditLog,
  Cart,
  DashboardResponse,
  MockPayment,
  ModelMonitoring,
  ModelsOverview,
  ModelVersion,
  OrderDetail,
  OrderSummary,
  Page,
  ProductDetail,
  ProductSummary,
  RecommendationResponse,
  Review,
  ReviewOrderSummary,
  ReviewSearchItem,
  RunDiffReport,
  RunSchedule,
  StaffOrderSummary,
  UpsertProductRequest,
  WriteReviewResponse,
} from './types'
import type {
  AnalyzeResponseWire,
  AspectHighlightWire,
  AspectOutWire,
  AuditLogWire,
  CartOutWire,
  DashboardWire,
  DiffOutWire,
  MockPayPageWire,
  ModelOutWire,
  ModelsOverviewWire,
  MonitoringPointWire,
  OrderDetailWire,
  OrderSummaryWire,
  PageWire,
  ProductAspectsWire,
  ProductCardWire,
  ProductDetailWire,
  ProductInWire,
  RecommendationWire,
  ReviewOrderSummaryWire,
  ReviewOutWire,
  ReviewSearchItemWire,
  RunOutWire,
  ScheduleInWire,
  ScheduleOutWire,
  StaffOrderSummaryWire,
  UserOutWire,
  WriteReviewResponseWire,
} from './wire'

const isPolarity = (v: string): v is Polarity => (POLARITIES as readonly string[]).includes(v)

export function toPage<W, T>(page: PageWire<W>, map: (item: W) => T): Page<T> {
  return { ...page, items: page.items.map(map) }
}

// ───────── Danh mục ─────────

function toHighlight(
  h: AspectHighlightWire | null | undefined,
): AspectHighlight | null | undefined {
  if (!h) return h
  return isAspectCode(h.aspect_code)
    ? { aspect: h.aspect_code, ratio: h.ratio, n_total: h.n_total }
    : null
}

export function toProductSummary(c: ProductCardWire): ProductSummary {
  return {
    id: c.id,
    name: c.name,
    brand: { id: c.brand_id ?? 0, name: c.brand },
    price: c.price,
    image_url: c.image_url,
    avg_star: c.avg_star ?? 0,
    review_count: c.review_count,
    stock: c.stock,
    is_new: c.is_new ?? false,
    top_praise: toHighlight(c.top_praise),
    top_complaint: toHighlight(c.top_complaint),
  }
}

/** Nhãn và đơn vị cho khóa thông số của backend (`products.specs`, JSONB). Khóa lạ giữ nguyên. */
export const SPEC_LABELS: Record<string, { label: string; unit?: string }> = {
  man_hinh: { label: 'Màn hình' },
  chip: { label: 'Chip' },
  ram_gb: { label: 'RAM', unit: 'GB' },
  rom_gb: { label: 'Bộ nhớ trong', unit: 'GB' },
  pin_mah: { label: 'Pin', unit: 'mAh' },
  camera_sau: { label: 'Camera sau' },
  camera_truoc: { label: 'Camera trước' },
  he_dieu_hanh: { label: 'Hệ điều hành' },
}

export function toSpecs(specs: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(specs)) {
    if (value === null || value === undefined || value === '') continue
    const known = SPEC_LABELS[key]
    const text = typeof value === 'object' ? JSON.stringify(value) : String(value)
    out[known?.label ?? key] = known?.unit ? `${text} ${known.unit}` : text
  }
  return out
}

export function toProductDetail(d: ProductDetailWire): ProductDetail {
  return {
    ...toProductSummary(d),
    stock: d.stock,
    images: d.images.length > 0 ? d.images : d.image_url ? [d.image_url] : [],
    description: d.description ?? null,
    specs: toSpecs(d.specs),
    status: d.status === 'discontinued' ? 'discontinued' : 'active',
  }
}

export function toAspectStats(w: ProductAspectsWire): AspectStat[] {
  return w.aspects.flatMap((a) =>
    isAspectCode(a.code)
      ? [
          {
            aspect: a.code,
            n_pos: a.n_pos,
            n_neg: a.n_neg,
            n_neu: a.n_neu,
            n_total: a.n_total,
            smoothed_score: a.smoothed_score,
            enough_data: a.enough_data,
            anomaly: a.anomaly,
          },
        ]
      : [],
  )
}

export function toReview(r: ReviewOutWire): Review {
  return {
    id: r.id,
    star: r.star,
    content: r.content,
    source: r.source ?? 'visfd',
    created_at: r.posted_at,
    aspects: r.labels.flatMap((l) =>
      isAspectCode(l.aspect_code) ? [{ aspect: l.aspect_code, polarity: l.polarity }] : [],
    ),
    feedback_target: r.feedback_target ?? undefined,
  }
}

export function toAspectInfo(a: AspectOutWire): AspectInfo {
  return { code: a.code as AspectInfo['code'], name: a.name_vi, display_order: a.sort_order }
}

export function toRecommendations(list: RecommendationWire[]): RecommendationResponse {
  return {
    items: list.map((r) => ({
      product: toProductSummary(r.product),
      score: r.score,
      explanation: r.explanation,
      insufficient_data: !r.enough_data,
      aspect_scores: r.aspects.flatMap((a) =>
        isAspectCode(a.code)
          ? [
              {
                aspect: a.code,
                smoothed_score: a.smoothed_score,
                n_pos: Math.round((a.positive_rate ?? 0) * a.n_total),
                n_total: a.n_total,
                enough_data: a.enough_data,
              },
            ]
          : [],
      ),
    })),
  }
}

export function toAnalyze(w: AnalyzeResponseWire): AnalyzeResponse {
  return {
    aspects: w.aspects.flatMap((a) =>
      isAspectCode(a.aspect_code)
        ? [
            {
              aspect: a.aspect_code,
              polarity: a.polarity,
              confidence: a.confidence,
              below_tau: a.below_tau,
            },
          ]
        : [],
    ),
    truncated: w.truncated,
    other_review: w.is_others,
  }
}

// ───────── Giỏ hàng, đơn hàng, thanh toán ─────────

export function toCart(w: CartOutWire): Cart {
  return {
    lines: w.lines.map((l) => ({
      product: {
        id: l.product_id,
        name: l.name,
        brand: { id: 0, name: l.brand ?? '' },
        price: l.unit_price,
        image_url: l.image_url,
        stock: l.stock,
      },
      quantity: l.quantity,
      unit_price: l.unit_price,
      line_total: l.line_total,
      available: l.available,
    })),
    subtotal: w.subtotal,
  }
}

export function toMockPayment(w: MockPayPageWire): MockPayment {
  return {
    payment_id: w.payment_id,
    order_id: w.order_id,
    order_code: w.order_code,
    amount: w.amount,
    transfer_content: w.order_code,
    qr_content: w.qr_content,
    status: w.payment_status,
  }
}

export function toOrderSummary(w: OrderSummaryWire): OrderSummary {
  return {
    id: w.id,
    code: w.code,
    created_at: w.created_at,
    total: w.total,
    status: w.status,
    payment_method: w.payment_method,
    payment_status: w.payment_status ?? 'pending',
    item_count: w.item_count,
    first_item_name: w.first_item_name,
    line_count: w.line_count,
  }
}

export function toStaffOrderSummary(w: StaffOrderSummaryWire): StaffOrderSummary {
  return { ...toOrderSummary(w), customer_name: w.customer_name, refund_pending: w.refund_pending }
}

export function toOrderDetail(w: OrderDetailWire): OrderDetail {
  return {
    ...toOrderSummary(w),
    items: w.items.map((i) => ({
      id: i.id,
      product_id: i.product_id,
      product_name: i.product_name,
      unit_price: i.unit_price,
      quantity: i.quantity,
      line_total: i.line_total,
      image_url: i.image_url ?? null,
      can_review: i.can_review,
      reviewed: i.reviewed,
      review_id: i.review_id ?? null,
    })),
    shipping: {
      recipient_name: w.recipient_name,
      phone: w.phone,
      address: w.address,
      note: w.note,
    },
    subtotal: w.subtotal,
    shipping_fee: w.shipping_fee,
    cancel_reason: w.cancel_reason,
    history: w.history.map((h) => ({
      from_status: h.from_status,
      to_status: h.to_status,
      actor: h.actor_name ?? null,
      note: h.note,
      created_at: h.created_at,
    })),
    payment_id: w.payment_id,
    refund: w.refund
      ? { actor: w.refund.actor_name, note: w.refund.note, refunded_at: w.refund.refunded_at }
      : null,
  }
}

export function toWriteReview(w: WriteReviewResponseWire): WriteReviewResponse {
  return { review: toReview(w.review), analysis: toAnalyze(w.analysis) }
}

// ───────── Quản trị ─────────

export function toAdminUser(w: UserOutWire): AdminUser {
  return {
    id: w.id,
    email: w.email,
    full_name: w.full_name,
    role: w.role,
    is_locked: w.is_locked,
    created_at: w.created_at,
    last_login_at: w.last_login_at ?? null,
  }
}

export function toRun(w: RunOutWire): AnalysisRun {
  return {
    id: w.id,
    model_id: w.model_version_id,
    model_name: w.model_name ?? null,
    status: w.status,
    full_rerun: w.scope === 'all',
    scheduled: w.scheduled,
    started_at: w.started_at,
    finished_at: w.finished_at,
    progress: w.total ? (w.processed ?? 0) / w.total : w.status === 'running' ? 0 : 1,
  }
}

/** Backend trả một danh sách phẳng (lượt, chỉ số); giao diện vẽ từng chỉ số theo thời gian. */
export function toMonitoring(points: MonitoringPointWire[]): ModelMonitoring {
  const out: ModelMonitoring = {}
  for (const { metric_code, ...p } of points) (out[metric_code] ??= []).push(p)
  for (const series of Object.values(out))
    series.sort(
      (a, b) => Date.parse(a.run_started_at) - Date.parse(b.run_started_at) || a.run_id - b.run_id,
    )
  return out
}

export function toSchedule(w: ScheduleOutWire): RunSchedule {
  return {
    enabled: w.enabled,
    interval_days: w.interval_days,
    run_time: w.run_time.slice(0, 5),
    next_run_at: w.next_run_at,
  }
}

export function toScheduleIn(s: RunSchedule): ScheduleInWire {
  return { enabled: s.enabled, interval_days: s.interval_days, run_time: s.run_time }
}

export function toDiff(w: DiffOutWire): RunDiffReport {
  return {
    run_id: w.run_id,
    rank_changes: w.products_rank_changed,
    max_rank_shift: w.max_rank_change,
    top_changes: w.top_changes.flatMap((c) =>
      isAspectCode(c.aspect_code)
        ? [{ aspect: c.aspect_code, before: c.old_top ?? '—', after: c.new_top ?? '—' }]
        : [],
    ),
    polarity_flip_ratio: w.flip_rate,
    sample_check_required: w.flip_rate > w.flip_threshold,
    flip_samples: w.flip_samples.flatMap((s) =>
      s.changes.flatMap((ch) =>
        isAspectCode(ch.aspect_code) && isPolarity(ch.old) && isPolarity(ch.new)
          ? [
              {
                review_id: s.review_id,
                content: s.content,
                aspect: ch.aspect_code,
                before: ch.old,
                after: ch.new,
              },
            ]
          : [],
      ),
    ),
    enough_data_changes: [
      ...w.entered_enough_data.map((c) => ({
        name: c.product,
        aspect: isAspectCode(c.aspect_code) ? c.aspect_code : undefined,
        entered: true,
      })),
      ...w.left_enough_data.map((c) => ({
        name: c.product,
        aspect: isAspectCode(c.aspect_code) ? c.aspect_code : undefined,
        entered: false,
      })),
    ],
  }
}

// ───────── Khu nhân viên (UC12, UC15, UC16) ─────────

/** UC16: nhãn của lượt đã công bố, kể cả nhãn dưới τ kèm độ tin cậy. */
export function toReviewSearchItem(w: ReviewSearchItemWire): ReviewSearchItem {
  return {
    id: w.id,
    star: w.star,
    content: w.content,
    source: w.source,
    created_at: w.posted_at,
    aspects: w.labels.flatMap((l) =>
      isAspectCode(l.aspect_code)
        ? [
            {
              aspect: l.aspect_code,
              polarity: l.polarity,
              confidence: l.confidence,
              below_tau: l.below_tau,
            },
          ]
        : [],
    ),
    product: w.product,
    has_order: w.has_order,
    ...(w.queue !== undefined && { queue: w.queue }),
  }
}

export function toReviewOrderSummary(w: ReviewOrderSummaryWire): ReviewOrderSummary {
  return {
    order_code: w.order_code,
    order_status: w.order_status,
    delivered_at: w.delivered_at,
    // Mọi đơn đều có bản ghi thanh toán từ lúc đặt; thiếu chỉ khi dữ liệu hỏng.
    payment_status: w.payment_status ?? 'pending',
    product: w.product,
  }
}

/** UC15: như trang sản phẩm, thêm mã sản phẩm. Thông số hiện theo nhãn tiếng Việt. */
export function toAdminProduct(w: ProductDetailWire): AdminProduct {
  return { ...toProductDetail(w), sku: w.sku }
}

const SPEC_KEY_BY_LABEL = Object.fromEntries(
  Object.entries(SPEC_LABELS).map(([key, { label, unit }]) => [label, { key, unit }]),
)

/**
 * Ngược với `toSpecs`: nhãn tiếng Việt về lại khóa của backend, bỏ đơn vị, số về lại kiểu số
 * ("RAM": "8 GB" → ram_gb: 8). Nhờ vậy sửa sản phẩm không đổi khóa thông số đang lưu.
 */
export function toSpecsIn(specs: Record<string, string>): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [label, raw] of Object.entries(specs)) {
    const known = SPEC_KEY_BY_LABEL[label]
    let value = raw.trim()
    if (known?.unit && value.endsWith(` ${known.unit}`))
      value = value.slice(0, -known.unit.length - 1)
    out[known?.key ?? label] = known?.unit && /^\d+(\.\d+)?$/.test(value) ? Number(value) : value
  }
  return out
}

export function toProductIn(body: UpsertProductRequest): ProductInWire {
  return { ...body, specs: toSpecsIn(body.specs) }
}

/** UC12: bỏ khía cạnh chưa có sản phẩm nào đủ dữ liệu khỏi danh sách trung vị. */
export function toDashboard(w: DashboardWire): DashboardResponse {
  return {
    run_id: w.run_id,
    as_of: w.as_of,
    summary: w.summary,
    rows: w.rows.map((r) => ({
      product: r.product,
      cells: r.cells.flatMap((c) => (isAspectCode(c.aspect) ? [{ ...c, aspect: c.aspect }] : [])),
    })),
    aspect_medians: w.aspect_medians.flatMap((m) =>
      isAspectCode(m.aspect) && m.median_negative !== null
        ? [{ aspect: m.aspect, median_negative: m.median_negative }]
        : [],
    ),
  }
}

// ───────── Mô hình (UC20, UC22), nhật ký thao tác ─────────

const numberOr = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined)

/**
 * F1 hai tác vụ là cột riêng của `model_versions`; ECE, F1 từng khía cạnh và ghi chú nằm trong
 * `metrics` (JSON do script huấn luyện ghi).
 */
export function toModel(w: ModelOutWire): ModelVersion {
  const m = w.metrics as Record<string, unknown>
  const perAspect = m.per_aspect_f1
  return {
    id: w.id,
    name: w.name,
    status: w.status,
    created_at: w.created_at,
    metrics: {
      aspect_macro_f1: w.f1_aspect ?? numberOr(m.aspect_macro_f1),
      sentiment_macro_f1: w.f1_sentiment ?? numberOr(m.sentiment_macro_f1),
      sentiment_macro_f1_note:
        typeof m.sentiment_macro_f1_note === 'string' ? m.sentiment_macro_f1_note : undefined,
      ece: numberOr(m.ece),
      per_aspect_f1:
        perAspect && typeof perAspect === 'object'
          ? (Object.fromEntries(
              Object.entries(perAspect).filter(
                ([k, v]) => isAspectCode(k) && typeof v === 'number',
              ),
            ) as ModelVersion['metrics']['per_aspect_f1'])
          : undefined,
    },
    params: { temperature: w.temperature, tau: w.tau, other_threshold: w.others_threshold },
  }
}

export function toModelsOverview(w: ModelsOverviewWire): ModelsOverview {
  return {
    items: w.items.map(toModel),
    aspect_priors: w.aspect_priors.flatMap((p) =>
      isAspectCode(p.aspect_code)
        ? [{ aspect: p.aspect_code, p_global: p.p_global, c: p.c_value }]
        : [],
    ),
    corrected_labels: w.corrected_reviews,
    label_target: w.corrected_target,
    days_since_training: w.days_since_training,
    retrain_after_days: w.retrain_after_days,
  }
}

/**
 * Chỉ số vận hành ở đầu trang mô hình (UC20 bước 2): giá trị ở lượt batch gần nhất **có mẫu** của
 * phiên bản đang hoạt động (Bảng 5.55). Lượt không có đánh giá mới nào ghi 0 với cỡ mẫu 0; lấy
 * lượt đó sẽ hiện 0 ms, 0% và báo ngoài ngưỡng sai.
 */
export function toOps(monitoring: ModelMonitoring): ModelVersion['ops'] {
  const last = (code: keyof ModelMonitoring) =>
    monitoring[code]?.findLast((p) => p.sample_size > 0)?.value
  const ops = {
    analyze_latency_p95_ms: last('latency_p95_ms'),
    below_tau_ratio: last('below_tau_rate'),
    author_correction_ratio: last('author_correction_rate'),
  }
  return Object.values(ops).some((v) => v !== undefined) ? ops : undefined
}

export function toAuditLog(w: AuditLogWire): AuditLog {
  return {
    id: w.id,
    actor: w.actor,
    action: w.action,
    target: w.target,
    created_at: w.created_at,
  }
}
