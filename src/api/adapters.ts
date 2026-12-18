/**
 * Đổi dữ liệu backend (`wire.ts`) sang kiểu giao diện dùng (`types.ts`). Component chỉ thấy kiểu
 * của `types.ts`, nên backend đổi tên trường thì chỉ sửa ở đây.
 *
 * Trường backend chưa trả (đề xuất BE-xx) được điền giá trị an toàn: giao diện ẩn phần dùng tới
 * trường đó thay vì lỗi.
 */
import { isAspectCode, POLARITIES, type Polarity } from '@/constants/aspects'
import type {
  AdminUser,
  AnalysisRun,
  AnalyzeResponse,
  AspectHighlight,
  AspectInfo,
  AspectStat,
  Cart,
  MockPayment,
  ModelMonitoring,
  OrderDetail,
  OrderSummary,
  Page,
  ProductDetail,
  ProductSummary,
  RecommendationResponse,
  Review,
  RunDiffReport,
  RunSchedule,
  StaffOrderSummary,
  WriteReviewResponse,
} from './types'
import type {
  AnalyzeResponseWire,
  AspectHighlightWire,
  AspectOutWire,
  CartOutWire,
  DiffOutWire,
  MockPayPageWire,
  MonitoringPointWire,
  OrderDetailWire,
  OrderSummaryWire,
  PageWire,
  ProductAspectsWire,
  ProductCardWire,
  ProductDetailWire,
  RecommendationWire,
  ReviewOutWire,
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
