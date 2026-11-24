/**
 * Kiểu dữ liệu API Giai đoạn 1 — viết tay theo báo cáo mục 5.3.7 (Bảng 5.51: khu mua sắm,
 * mua bán và đánh giá) và Phụ lục C (Bảng C.1: khu quản trị).
 *
 * Khi backend FastAPI chạy được, sinh kiểu tự động bằng `npm run gen:api`
 * (ra file src/api/schema.gen.ts) rồi thay dần các kiểu dưới đây bằng kiểu sinh ra,
 * để hai phía luôn khớp nhau như báo cáo yêu cầu.
 *
 * Quy ước chú thích:
 * - [ĐỀ XUẤT]: báo cáo chưa ghi nhưng màn hình trong Bảng 5.52 cần → thống nhất với backend.
 * - [GIẢ ĐỊNH]: báo cáo chỉ ghi tên trường chung chung, frontend đang đoán cấu trúc.
 * Danh sách đầy đủ kèm vị trí trong báo cáo: docs/report/can-bo-sung-bao-cao.md (BS-01 → BS-27).
 */
import type { AnomalyFlagCode, AspectCode, Polarity } from '@/constants/aspects'
import type {
  ManualStockReason,
  ModelStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  RunStatus,
  StockReason,
} from '@/constants/orders'
import type { UserRole } from '@/constants/roles'

export type { ProductStatus }

// ───────────────────────── Chung ─────────────────────────

export interface Page<T> {
  items: T[]
  page: number
  total: number
  /** [ĐỀ XUẤT] trả kèm size để tính số trang không cần nhớ tham số đã gửi. */
  size?: number
}

export interface PageParams {
  page?: number
  size?: number
}

/**
 * Cấu trúc lỗi thống nhất (mục 5.3.7): mã lỗi dạng chữ, thông điệp cho người dùng,
 * chi tiết theo từng trường nếu có.
 */
export interface ApiErrorBody {
  code: string
  message: string
  details?: Record<string, string>
}

// ───────────────────────── Danh mục (UC01, UC02, UC03) ─────────────────────────

export interface Brand {
  id: number
  name: string
}

export type ProductSort = 'price_asc' | 'price_desc' | 'rating' | 'newest'

export interface ProductListParams extends PageParams {
  q?: string
  brand_id?: number
  price_min?: number
  price_max?: number
  sort?: ProductSort
}

export interface ProductSummary {
  id: number
  name: string
  /** [GIẢ ĐỊNH] Bảng 5.51 ghi "brand"; đang giả định là object {id, name}. */
  brand: Brand
  price: number
  image_url: string | null
  avg_star: number
  review_count: number
  /** [ĐỀ XUẤT] số lượng còn (products.stock) — MH-02 "số lượng còn", nhãn "Hết hàng". */
  stock?: number
  /** [ĐỀ XUẤT] nhãn "Sản phẩm mới" chưa đủ dữ liệu đánh giá (QT-03b). */
  is_new?: boolean
  /** [ĐỀ XUẤT] MH-01: thẻ sản phẩm hiện "khía cạnh được khen nhiều" (Bảng 5.52). */
  top_aspect?: { aspect: AspectCode; positive_ratio: number; n_total: number } | null
}

export interface ProductDetail extends ProductSummary {
  /** Thông số kỹ thuật, lưu JSONB — cấu trúc khác nhau giữa các dòng máy. */
  specs: Record<string, string>
  description?: string | null
  status?: ProductStatus
}

/** anomaly_flag trong CSDL (quy tắc IQR, mục 5.2.9). */
export type AnomalyFlag = AnomalyFlagCode

export interface AspectStat {
  aspect: AspectCode
  n_pos: number
  n_neg: number
  n_neu: number
  n_total: number
  /** Điểm đã làm mịn 0..1: (n_pos + C·P_global) / (n_total + C), C = 8. */
  smoothed_score: number
  /** false khi n_total < 8 → hiển thị "chưa đủ dữ liệu thống kê". */
  enough_data: boolean
  anomaly: AnomalyFlag
}

export interface ReviewAspectLabel {
  aspect: AspectCode
  polarity: Polarity
  confidence?: number
  /** Dưới ngưỡng tin cậy τ → hiển thị "chưa chắc chắn"; chưa tính vào thống kê. */
  below_tau?: boolean
}

/** review_source. Đánh giá không hiển thị thông tin định danh người viết (mục 4.1.4). */
export type ReviewSource = 'visfd' | 'user'

export interface Review {
  id: number
  star: number
  content: string
  source?: ReviewSource
  created_at?: string | null
  aspects: ReviewAspectLabel[]
}

export interface ReviewListParams extends PageParams {
  aspect?: AspectCode
  polarity?: Polarity
}

export interface AspectInfo {
  code: AspectCode
  name: string
  /** [ĐỀ XUẤT] thứ tự hiển thị lưu trong bảng aspects (mục 5.3.5). */
  display_order?: number
}

// ───────────────────────── Gợi ý (UC04) ─────────────────────────

export interface RecommendationParams {
  /** Ít nhất một mã; gửi dạng lặp khóa: aspects=BATTERY&aspects=CAMERA. */
  aspects: AspectCode[]
  price_min?: number
  price_max?: number
  /** Tối đa 20. */
  limit?: number
}

export interface Recommendation {
  product: ProductSummary
  /** Trung bình các điểm đã làm mịn ở những khía cạnh được chọn, 0..1. */
  score: number
  /** Ví dụ: "được xếp cao vì 87% đánh giá khen pin trên 54 lượt nhắc". */
  explanation: string
  insufficient_data: boolean
  /** [ĐỀ XUẤT] điểm từng khía cạnh đã chọn để vẽ thanh như thiết kế MH-03. */
  aspect_scores?: {
    aspect: AspectCode
    smoothed_score: number
    n_total: number
    enough_data: boolean
  }[]
}

export interface RecommendationResponse {
  items: Recommendation[]
}

// ───────────────────────── Phân tích tức thời (UC06) và UC-A1 ─────────────────────────

export interface AnalyzeRequest {
  /** 1–1.000 ký tự. */
  text: string
}

export interface AnalyzeAspect {
  aspect: AspectCode
  polarity: Polarity
  confidence: number
  below_tau: boolean
}

export interface AnalyzeResponse {
  aspects: AnalyzeAspect[]
  /** Văn bản dài hơn 160 token bị cắt. */
  truncated: boolean
  /** Cờ nhãn "Đánh giá khác" (bài toán nhị phân riêng). */
  other_review: boolean
}

// ───────────────────────── Tài khoản (UC07, UC08) ─────────────────────────

export interface RegisterRequest {
  email: string
  /** Tối thiểu 8 ký tự. */
  password: string
  full_name: string
}

export interface RegisterResponse {
  id: number
  email: string
  role: 'buyer'
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
  /** Số giây. */
  expires_in: number
  role: UserRole
}

export interface CurrentUser {
  id: number
  email: string
  full_name: string
  role: UserRole
}

// ───────────────────────── Giỏ hàng (UC24) ─────────────────────────

export interface CartLine {
  product: ProductSummary
  quantity: number
  /** Đơn giá hiện hành (UC24 bước 5). */
  unit_price: number
  line_total: number
  /** false khi hết hàng hoặc ngừng bán: dòng được đánh dấu, không tính tạm tính (luồng 5a). */
  available: boolean
}

export interface Cart {
  lines: CartLine[]
  subtotal: number
}

export interface AddCartItemRequest {
  product_id: number
  /** ≥ 1; tổng trong giỏ không vượt tồn kho (409). */
  quantity: number
}

// ───────────────────────── Đặt hàng, thanh toán (UC25, UC26) ─────────────────────────

export interface CreateOrderRequest {
  recipient_name: string
  phone: string
  address: string
  note?: string
  payment_method: PaymentMethod
}

export interface CreateOrderResponse {
  /** [ĐỀ XUẤT] trả kèm id để mở MH-09 / MH-10, vì GET /me/orders/{id} dùng id. */
  id?: number
  code: string
  status: OrderStatus
  total: number
  /** Chỉ có khi payment_method = mock_online: địa chỉ trang thanh toán giả lập (MH-08). */
  redirect_url?: string | null
}

export interface MockPayment {
  payment_id: number
  order_code: string
  amount: number
  /** [ĐỀ XUẤT] MH-08 hiện nội dung chuyển khoản và trạng thái "Đơn đã thanh toán". */
  transfer_content?: string
  status?: PaymentStatus
  order_id?: number
}

export interface MockPayRequest {
  /** true: "Xác nhận đã thanh toán"; false: "Hủy giao dịch". */
  success: boolean
}

export interface MockPayResponse {
  order_id?: number
  order_code: string
  order_status: OrderStatus
  payment_status: PaymentStatus
}

// ───────────────────────── Đơn hàng của tôi (UC27) và xử lý đơn (UC28) ─────────────────────────

export interface ShippingInfo {
  recipient_name: string
  phone: string
  address: string
  note?: string | null
}

export interface OrderItem {
  id: number
  product_id: number
  /** Bản chụp tên và đơn giá tại thời điểm mua. */
  product_name: string
  unit_price: number
  quantity: number
  line_total: number
  /** Có quyền viết đánh giá (đơn đã giao, dòng chưa có đánh giá). */
  can_review: boolean
  review_id: number | null
}

export interface OrderStatusEvent {
  from_status: OrderStatus | null
  to_status: OrderStatus
  /** Người thực hiện (mục 5.3.5: mọi lần đổi trạng thái có lịch sử kèm người thực hiện). */
  actor: string
  note?: string | null
  created_at: string
}

export interface OrderSummary {
  id: number
  code: string
  created_at: string
  total: number
  status: OrderStatus
  payment_method: PaymentMethod
  payment_status: PaymentStatus
  /** [ĐỀ XUẤT] MH-10 hiện tên sản phẩm đầu và số dòng ở danh sách. */
  item_count?: number
}

export interface OrderDetail extends OrderSummary {
  items: OrderItem[]
  shipping: ShippingInfo
  subtotal: number
  shipping_fee: number
  cancel_reason?: string | null
  history: OrderStatusEvent[]
}

export interface MyOrderListParams extends PageParams {
  status?: OrderStatus
}

export interface CancelOrderRequest {
  reason: string
}

export interface StaffOrderListParams extends PageParams {
  status?: OrderStatus
  /** Tìm theo mã đơn. */
  q?: string
}

/** [ĐỀ XUẤT] MH-12 có thẻ đếm theo trạng thái và số đơn cần hoàn tiền. */
export interface StaffOrderPage extends Page<OrderSummary & { customer_name?: string }> {
  counts?: Partial<Record<OrderStatus, number>> & { refund_pending?: number }
}

export interface UpdateOrderStatusRequest {
  to_status: OrderStatus
  /** Bắt buộc khi hủy (lý do). */
  note?: string
}

// ───────────────────────── Đánh giá sau mua (UC10) ─────────────────────────

export interface WriteReviewRequest {
  star: number
  /** 1–1.000 ký tự. */
  content: string
}

export interface WriteReviewResponse {
  review: Review
  /** Kết quả UC-A1 hiển thị ngay cho người viết; KHÔNG làm đổi số liệu công khai. */
  analysis: AnalyzeResponse
}

export interface AspectFeedbackItem {
  aspect_code: AspectCode
  /** null nghĩa là người viết bỏ khía cạnh này. */
  polarity: Polarity | null
}

export interface AspectFeedbackRequest {
  items: AspectFeedbackItem[]
}

export interface AspectFeedbackResponse {
  review_id: number
  items: (AspectFeedbackItem & {
    model_polarity: Polarity | null
    model_confidence: number | null
    /** Khác mô hình → chờ rà soát ở hàng đợi (UC17, Giai đoạn 2). */
    differs_from_model: boolean
  })[]
}

// ───────────────────────── Khu quản trị (Phụ lục C) ─────────────────────────

/** UC12 — bảng điều khiển. */
export interface DashboardParams {
  /** [GIẢ ĐỊNH] khoảng thời gian, ví dụ "30d", "90d", "all". */
  period?: string
  brand_id?: number
}

export interface DashboardCell {
  aspect: AspectCode
  /** Điểm chê đã làm mịn 0..1. */
  smoothed_negative: number
  n_total: number
  enough_data: boolean
  anomaly: AnomalyFlag
}

export interface DashboardRow {
  product: Pick<ProductSummary, 'id' | 'name' | 'brand'>
  cells: DashboardCell[]
}

export interface DashboardResponse {
  run_id: number
  /** [ĐỀ XUẤT] thẻ chỉ số tổng hợp trên MH-15. */
  summary?: { review_count: number; product_count: number; negative_ratio: number }
  rows: DashboardRow[]
}

/** UC15 — sản phẩm và tồn kho. */
export interface AdminProduct extends ProductDetail {
  sku: string
  stock: number
  status: ProductStatus
  images?: string[]
}

export interface AdminProductListParams extends PageParams {
  q?: string
  brand_id?: number
  /** [GIẢ ĐỊNH] lọc "sắp hết", "hết hàng" (UC15 bước 1). */
  stock_state?: 'low' | 'out'
  status?: ProductStatus
}

export interface UpsertProductRequest {
  name: string
  brand_id: number
  sku: string
  /** > 0 */
  price: number
  description?: string
  specs: Record<string, string>
  images?: string[]
}

export interface StockMovement {
  id: number
  reason: StockReason
  /** Số lượng có dấu: + nhập, − xuất. */
  quantity: number
  note?: string | null
  actor: string | null
  order_code?: string | null
  created_at: string
}

export interface CreateStockMovementRequest {
  reason: ManualStockReason
  quantity: number
  note?: string
}

export interface CreateStockMovementResponse {
  stock: number
  movement: StockMovement
}

/** UC16 — tra cứu đánh giá. */
export interface ReviewSearchParams extends PageParams {
  product_id?: number
  aspect?: AspectCode
  polarity?: Polarity
  below_tau?: boolean
  source?: ReviewSource
  q?: string
}

export interface ReviewSearchItem extends Review {
  product: Pick<ProductSummary, 'id' | 'name'>
  /** Có khi đánh giá do người mua viết: để "mở đơn liên quan" (UC16 bước 4). */
  order_id?: number | null
}

/** UC19 — tài khoản và phân quyền. */
export interface AdminUser {
  id: number
  email: string
  full_name: string
  role: UserRole
  is_locked: boolean
  last_login_at?: string | null
}

export interface AdminUserListParams extends PageParams {
  role?: UserRole
}

export interface CreateStaffRequest {
  full_name: string
  email: string
  role: Exclude<UserRole, 'buyer'>
}

export interface UpdateUserRequest {
  role?: UserRole
  is_locked?: boolean
}

/** UC20, UC22 — phiên bản mô hình. */
export interface ModelVersion {
  id: number
  name: string
  status: ModelStatus
  created_at: string
  /** Chỉ số trên tập kiểm thử. */
  metrics: {
    aspect_macro_f1: number
    sentiment_macro_f1: number
    ece?: number
    per_aspect_f1?: Partial<Record<AspectCode, number>>
  }
  params: { temperature: number; tau: number; other_threshold?: number; smoothing_c?: number }
  /** Chỉ số vận hành (UC20 bước 2). */
  ops?: {
    analyze_latency_p95_ms?: number
    below_tau_ratio?: number
    author_correction_ratio?: number
    corrected_labels?: number
  }
}

export interface ModelDecisionRequest {
  note?: string
}

/** UC21, UC23 — lượt chạy batch. */
export interface AnalysisRun {
  id: number
  model_id: number
  status: RunStatus
  /** Lượt chạy lại toàn bộ dữ liệu (đi qua hai điểm duyệt) hay lượt theo lịch (công bố ngay). */
  full_rerun: boolean
  started_at: string
  finished_at?: string | null
  /** [ĐỀ XUẤT] tiến độ để vẽ thanh "đang chạy lại" (MH-23). */
  progress?: number
}

export interface CreateRunRequest {
  /** new: chỉ đánh giá mới; all: toàn bộ dữ liệu. */
  scope: 'new' | 'all'
}

export interface RunDiffReport {
  run_id: number
  rank_changes: number
  max_rank_shift: number
  top_changes: { aspect: AspectCode; before: string; after: string }[]
  polarity_flip_ratio: number
  /** Vượt ngưỡng → bắt buộc xác nhận đã kiểm mẫu trước khi duyệt công bố. */
  sample_check_required: boolean
  flip_samples: {
    review_id: number
    content: string
    aspect: AspectCode
    before: Polarity
    after: Polarity
  }[]
  enough_data_changes: { product_id: number; name: string; entered: boolean }[]
}

export interface PublishRunRequest {
  sample_checked: boolean
  note?: string
}
