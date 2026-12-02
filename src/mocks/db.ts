/**
 * Kho dữ liệu trong bộ nhớ của mock API. Mọi handler đọc / ghi qua đây; `resetMockDb()` đưa về
 * trạng thái gốc (test gọi sau mỗi test case). Không mô phỏng giao dịch hay khóa dòng — JavaScript
 * chạy đơn luồng nên các yêu cầu đồng thời được xử lý lần lượt, đủ để thử TC-33.
 */
import type {
  AdminProduct,
  AnalysisRun,
  AnalyzeAspect,
  AspectFeedbackResponse,
  AuditLog,
  ModelVersion,
  OrderStatusEvent,
  RefundRecord,
  ReviewAspectLabel,
  RunDiffReport,
  ShippingInfo,
  StockMovement,
} from '@/api/types'
import type { OrderStatus, PaymentMethod, PaymentStatus } from '@/constants/orders'
import { PRODUCTS } from './data/catalog'
import { seedModeration, seedQueue } from './data/queue'
import { SEED_USERS, type MockUser } from './data/users'

export { SHIPPING_FEE } from '@/constants/orders'
/** Lượt đã công bố ban đầu; số liệu khía cạnh gốc gắn với lượt này. */
export const BASE_RUN_ID = 14
/** Ngưỡng tỉ lệ đảo cực bắt buộc kiểm tay — giá trị minh họa 3% (UC23, quy tắc nghiệp vụ). */
export const FLIP_CHECK_THRESHOLD = 0.03

export interface MockOrderItem {
  id: number
  product_id: number
  product_name: string
  unit_price: number
  quantity: number
  review_id: number | null
}

export interface MockOrder {
  id: number
  code: string
  user_id: number
  created_at: string
  status: OrderStatus
  payment_method: PaymentMethod
  shipping: ShippingInfo
  items: MockOrderItem[]
  subtotal: number
  shipping_fee: number
  total: number
  cancel_reason: string | null
  history: OrderStatusEvent[]
  refund: RefundRecord | null
}

export interface MockPayment {
  id: number
  order_id: number
  amount: number
  status: PaymentStatus
}

export interface MockUserReview {
  id: number
  order_item_id: number
  product_id: number
  user_id: number
  star: number
  content: string
  created_at: string
  /** Nhãn của mô hình — không đổi khi người viết sửa (aspect_sentiments). */
  aspects: AnalyzeAspect[]
  /** Phần người viết sửa (review_aspect_feedback), lưu tách. */
  feedback: AspectFeedbackResponse['items'] | null
}

export type MockRun = AnalysisRun & { diff?: RunDiffReport }

function seedModels(): ModelVersion[] {
  return [
    {
      id: 1,
      name: 'v1.1',
      status: 'retired',
      created_at: '2026-09-15T08:00:00Z',
      metrics: { aspect_macro_f1: 0.842, sentiment_macro_f1: 0.751, ece: 0.061 },
      params: { temperature: 1.38, tau: 0.8, other_threshold: 0.5 },
    },
    {
      id: 2,
      name: 'v1.2',
      status: 'active',
      created_at: '2026-10-20T08:00:00Z',
      metrics: {
        aspect_macro_f1: 0.861,
        sentiment_macro_f1: 0.774,
        ece: 0.034,
        per_aspect_f1: { BATTERY: 0.88, CAMERA: 0.85, PERFORMANCE: 0.83, STORAGE: 0.62 },
      },
      params: { temperature: 1.42, tau: 0.8, other_threshold: 0.5 },
      ops: {
        analyze_latency_p95_ms: 121,
        below_tau_ratio: 0.21,
        author_correction_ratio: 0.06,
      },
    },
    {
      id: 3,
      name: 'v1.3',
      status: 'candidate',
      created_at: '2026-11-20T08:00:00Z',
      metrics: {
        aspect_macro_f1: 0.868,
        sentiment_macro_f1: 0.789,
        ece: 0.029,
        per_aspect_f1: { BATTERY: 0.89, CAMERA: 0.86, PERFORMANCE: 0.84, STORAGE: 0.6 },
      },
      params: { temperature: 1.35, tau: 0.8, other_threshold: 0.5 },
    },
  ]
}

function seedRuns(): MockRun[] {
  return [
    {
      id: 13,
      model_id: 2,
      status: 'superseded',
      full_rerun: true,
      started_at: '2026-10-20T09:00:00Z',
      finished_at: '2026-10-20T09:40:00Z',
      progress: 1,
    },
    {
      id: BASE_RUN_ID,
      model_id: 2,
      status: 'published',
      full_rerun: false,
      scheduled: true,
      started_at: '2026-11-23T02:00:00Z',
      finished_at: '2026-11-23T02:06:00Z',
      progress: 1,
    },
  ]
}

function seedStockMovements(products: AdminProduct[]): Map<number, StockMovement[]> {
  const map = new Map<number, StockMovement[]>()
  for (const p of products) {
    map.set(p.id, [
      {
        id: p.id,
        reason: 'restock',
        quantity: p.stock,
        note: 'Nhập hàng đầu kỳ',
        actor: 'Đỗ Minh Quân',
        created_at: '2026-10-01T03:00:00Z',
      },
    ])
  }
  return map
}

function seedAuditLogs(): AuditLog[] {
  return [
    {
      id: 2,
      actor: 'Lê Hoàng Nam',
      action: 'user.create',
      target: 'Tài khoản banhang@aspectra.test (Nhân viên bán hàng)',
      created_at: '2026-11-20T02:15:00Z',
    },
    {
      id: 1,
      actor: 'Lê Hoàng Nam',
      action: 'model.approve',
      target: 'Phiên bản mô hình v1.2',
      created_at: '2026-10-20T08:55:00Z',
    },
  ]
}

function createState() {
  const products = structuredClone(PRODUCTS)
  return {
    products,
    users: structuredClone(SEED_USERS) as MockUser[],
    /** token → userId; token bị hủy khi đăng xuất hoặc tài khoản bị khóa. */
    tokens: new Map<string, number>(),
    carts: new Map<number, Map<number, number>>(),
    orders: [] as MockOrder[],
    payments: [] as MockPayment[],
    idempotency: new Map<string, number>(),
    userReviews: [] as MockUserReview[],
    stockMovements: seedStockMovements(products),
    models: seedModels(),
    runs: seedRuns(),
    publishedRunId: BASE_RUN_ID,
    /** Lịch chạy định kỳ (UC21), như bảng batch_schedule; lượt theo lịch chỉ gồm đánh giá mới. */
    schedule: {
      enabled: true,
      interval_days: 1,
      run_time: '02:00',
      set_by: 4 as number | null,
      updated_at: '2026-11-20T02:00:00Z',
    },
    /** Số đánh giá có phần người viết sửa, tích lũy cho chu kỳ kế tiếp (QT-04, mốc 780). */
    correctedLabels: 132,
    auditLogs: seedAuditLogs(),
    /** Hàng đợi sàng lọc (UC17). */
    queue: seedQueue(),
    /** Trạng thái hiển thị và đối tượng phản hồi; không có dòng là visible, product. */
    moderation: seedModeration(),
    /** Nhãn CSKH đã chốt, đè lên nhãn của mô hình. */
    settledLabels: new Map<number, ReviewAspectLabel[]>(),
    analyzeHits: [] as number[],
    /** Thời điểm các lần gửi trang liên hệ, để giới hạn số lượt. */
    contactHits: [] as number[],
    /** Thời gian một lượt chạy lại toàn bộ "chạy" trước khi sang chờ công bố. Test đặt 0. */
    runDurationMs: 1500,
    seq: {
      order: 0,
      item: 0,
      payment: 0,
      review: 1000,
      movement: 1000,
      user: 100,
      token: 0,
      product: 100,
      audit: 100,
      queue: 100,
      contact: 0,
    },
  }
}

export type MockState = ReturnType<typeof createState>

export let db = createState()

/** Nạp lại trạng thái đã lưu (src/mocks/persist.ts — chỉ dùng trong trình duyệt). */
export function loadMockDb(state: MockState) {
  // Trạng thái lưu từ bản cũ có thể thiếu phần mới thêm: bù bằng dữ liệu gốc.
  const fresh = createState()
  db = { ...fresh, ...state, seq: { ...fresh.seq, ...state.seq } }
}

export function resetMockDb(
  overrides?: Partial<Pick<ReturnType<typeof createState>, 'runDurationMs'>>,
) {
  db = createState()
  Object.assign(db, overrides)
}

export function nextId(key: keyof (typeof db)['seq']): number {
  db.seq[key] += 1
  return db.seq[key]
}

export const nowIso = () => new Date().toISOString()
