/**
 * Kiểu dữ liệu API Giai đoạn 1 — viết tay theo báo cáo mục 5.3.7 (Bảng 5.51: khu mua sắm,
 * mua bán và đánh giá) và Phụ lục C (Bảng C.1: khu quản trị; Bảng C.2: danh mục mã lỗi).
 *
 * Khi backend FastAPI chạy được, sinh kiểu tự động bằng `npm run gen:api`
 * (ra file src/api/schema.gen.ts) rồi thay dần các kiểu dưới đây bằng kiểu sinh ra,
 * để hai phía luôn khớp nhau như báo cáo yêu cầu.
 *
 * Báo cáo ghi tên trường bằng lời; tên trường tiếng Anh ở đây là cách frontend đặt, cần thống nhất
 * với backend. Chú thích [GIẢ ĐỊNH] đánh dấu chỗ báo cáo chưa nói rõ cấu trúc; mã BS-xx là chỗ báo cáo
 * cần bổ sung, danh sách ở THAY_DOI_CAN_DUA_VAO_BAO_CAO.md của repo Aspectra-ui-context.
 */
import type { AnomalyFlagCode, AspectCode, DashboardPeriod, Polarity } from '@/constants/aspects'
import type {
  FeedbackTarget,
  LabelReviewStatus,
  ModerationStatus,
  QueueAction,
  QueueKind,
  QueueReasonCode,
  QueueRisk,
  QueueStatus,
  ServiceTarget,
} from '@/constants/moderation'
import type {
  ManualStockReason,
  ModelStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  RunStatus,
  StaffOrderSort,
  StockReason,
} from '@/constants/orders'
import type { UserRole } from '@/constants/roles'

export type { ProductStatus }

// ───────────────────────── Chung ─────────────────────────

/**
 * Phân trang (quy ước dưới Bảng 5.51): page bắt đầu từ 1; size mặc định 20, riêng danh sách đánh
 * giá mặc định 10; tối đa 50. Phản hồi gồm items, page, size, total.
 */
export interface Page<T> {
  items: T[]
  page: number
  size: number
  total: number
}

export interface PageParams {
  page?: number
  size?: number
}

/**
 * Sắp xếp theo cột ở khu nhân viên. Chưa có trong Bảng 5.51 và Phụ lục C (đề xuất BS-42); cột không
 * hợp lệ → 422 VALIDATION_ERROR.
 */
export interface SortParams<K extends string> {
  sort_by?: K
  order?: 'asc' | 'desc'
}

/**
 * Cấu trúc lỗi thống nhất (mục 5.3.7): mã lỗi dạng chữ (Bảng C.2), thông điệp cho người dùng,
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
  brand: Brand
  price: number
  image_url: string | null
  /** 0 khi chưa có đánh giá (backend trả null). */
  avg_star: number
  review_count: number
  /** Danh sách sản phẩm của backend chưa trả tồn kho (BE-03); không có thì không hiện "Tạm hết hàng". */
  stock?: number
  /** Chưa có khía cạnh nào đạt 8 lượt nhắc — trạng thái sản phẩm mới ở QT-03b. */
  is_new: boolean
  /**
   * Khía cạnh được khen / bị chê nhiều nhất trong các khía cạnh đủ 8 lượt nhắc, không tính Đánh giá
   * chung. Chưa có trong Bảng 5.51 (đề xuất BS-38) nên để tùy chọn: thiếu thì thẻ ẩn nhãn này.
   */
  top_praise?: AspectHighlight | null
  top_complaint?: AspectHighlight | null
}

export interface AspectHighlight {
  aspect: AspectCode
  /** Tỉ lệ khen (hoặc chê) 0..1 trên n_total. */
  ratio: number
  n_total: number
}

export interface ProductDetail extends ProductSummary {
  stock: number
  images: string[]
  description: string | null
  /** Thông số kỹ thuật, lưu JSONB — cấu trúc khác nhau giữa các dòng máy. */
  specs: Record<string, string>
  status: ProductStatus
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

/**
 * review_source (Bảng 5.44): visfd = nạp từ UIT-ViSFD; user = người mua viết sau khi nhận hàng,
 * hiển thị nhãn "Đã mua hàng". Đánh giá không hiển thị thông tin định danh người viết (mục 4.1.4).
 */
export type ReviewSource = 'visfd' | 'user'

export interface Review {
  id: number
  star: number
  content: string
  source: ReviewSource
  created_at: string | null
  aspects: ReviewAspectLabel[]
  /** Đối tượng phản hồi (Bảng 5.7); không có trường này coi là về sản phẩm. */
  feedback_target?: FeedbackTarget
}

/** Sắp xếp mới nhất trước; size mặc định 10, tối đa 50. */
export interface ReviewListParams extends PageParams {
  aspect?: AspectCode
  polarity?: Polarity
  /**
   * Đề xuất BS-44: mặc định product; service là gộp người bán, vận chuyển, nền tảng (mục phản hồi
   * dịch vụ riêng, Bảng 5.8).
   */
  target?: 'product' | 'service' | ServiceTarget
}

export interface AspectInfo {
  code: AspectCode
  name: string
  display_order: number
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

/** Số liệu của một khía cạnh được chọn (Bảng 5.51). */
export interface RecommendationAspectScore {
  aspect: AspectCode
  smoothed_score: number
  n_pos: number
  n_total: number
  enough_data: boolean
}

export interface Recommendation {
  product: ProductSummary
  /** Trung bình các điểm đã làm mịn ở những khía cạnh được chọn, 0..1. */
  score: number
  /** Ví dụ: "được xếp cao vì 87% đánh giá khen pin trên 54 lượt nhắc". */
  explanation: string
  insufficient_data: boolean
  aspect_scores: RecommendationAspectScore[]
}

export interface RecommendationResponse {
  items: Recommendation[]
}

// ───────────────────────── Phân tích tức thời (UC06) và UC-A1 ─────────────────────────

export interface AnalyzeRequest {
  /** 1–1.000 ký tự; sai → 422 TEXT_INVALID. */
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

/** Sản phẩm trong dòng giỏ: backend trả phẳng trên dòng, `brand.name` có thể rỗng. */
export type CartProduct = Pick<ProductSummary, 'id' | 'name' | 'brand' | 'price' | 'image_url'> & {
  stock: number
}

export interface CartLine {
  product: CartProduct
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
  /** ≥ 1; tổng trong giỏ không vượt tồn kho (409 OUT_OF_STOCK). */
  quantity: number
}

// ───────────────────────── Đặt hàng, thanh toán (UC25, UC26) ─────────────────────────

/** Một dòng đặt thẳng, không qua giỏ. */
export interface DirectOrderItem {
  product_id: number
  /** ≥ 1; vượt tồn kho → 409 OUT_OF_STOCK. */
  quantity: number
}

export interface CreateOrderRequest {
  recipient_name: string
  phone: string
  address: string
  note?: string
  payment_method: PaymentMethod
  /**
   * Mua ngay, đặt lại đơn (đề xuất BS-45): có trường này thì đơn chỉ gồm các dòng đó và giỏ hàng giữ
   * nguyên; không có thì đặt cả giỏ như Bảng 5.51.
   */
  items?: DirectOrderItem[]
}

export interface CreateOrderResponse {
  id: number
  code: string
  status: OrderStatus
  total: number
  /** Chỉ có khi mock_online: đường dẫn tương đối của giao diện, dạng /payment/{payment_id}. */
  redirect_url: string | null
}

/** GET /mock-pay/{payment_id}: "id và mã đơn, số tiền, nội dung chuyển khoản, trạng thái thanh toán". */
export interface MockPayment {
  payment_id: number
  /** [GIẢ ĐỊNH] "id" trong Bảng 5.51 hiểu là id của đơn, để mở kết quả đặt hàng (MH-09). */
  order_id: number
  order_code: string
  amount: number
  /** Nội dung chuyển khoản hiển thị cho người mua: mã đơn. */
  transfer_content: string
  /** Chuỗi mã hóa trong mã QR (backend: `qr_content`). */
  qr_content: string
  status: PaymentStatus
}

export interface MockPayRequest {
  /** true: "Thanh toán thành công"; false: "Thanh toán thất bại" (UC26 bước 7, luồng 7a). */
  success: boolean
}

export interface MockPayResponse {
  order_id: number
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
  /** Ảnh đại diện của sản phẩm. Chưa có trong Bảng 5.51 (đề xuất BS-40) nên để tùy chọn. */
  image_url?: string | null
  /** Có quyền viết đánh giá (đơn đã giao, dòng chưa có đánh giá). */
  can_review: boolean
  reviewed: boolean
  /** Backend chưa trả (BE-07). */
  review_id: number | null
}

/**
 * Một dòng order_status_history (mục 5.3.5: mọi lần đổi trạng thái có lịch sử kèm người thực
 * hiện). Bảng 5.45: trạng thái trước khác trạng thái sau.
 */
export interface OrderStatusEvent {
  from_status: OrderStatus | null
  to_status: OrderStatus
  /** Backend chưa trả người thực hiện (BE-07). */
  actor?: string | null
  note?: string | null
  created_at: string
}

/**
 * [GIẢ ĐỊNH] Lần đánh dấu đã hoàn tiền (UC28 luồng 3b). Không ghi vào order_status_history được
 * vì trạng thái đơn giữ nguyên (CHECK trước ≠ sau ở Bảng 5.45) — giao diện ghép vào dòng thời gian.
 */
export interface RefundRecord {
  actor: string
  note: string | null
  refunded_at: string
}

export interface OrderSummary {
  id: number
  code: string
  created_at: string
  total: number
  status: OrderStatus
  payment_method: PaymentMethod
  payment_status: PaymentStatus
  /** Tổng số máy trong đơn (cộng số lượng các dòng). */
  item_count: number
  /** MH-10 hiện tên sản phẩm đầu và số dòng; backend chưa trả (BE-08). */
  first_item_name?: string
  line_count?: number
}

/** GET /me/orders/{id} và GET /admin/orders/{id}. */
export interface OrderDetail extends OrderSummary {
  items: OrderItem[]
  shipping: ShippingInfo
  subtotal: number
  shipping_fee: number
  cancel_reason: string | null
  history: OrderStatusEvent[]
  /**
   * Mã thanh toán của đơn, để người mua thanh toán lại đơn đang chờ thanh toán (UC26 luồng 7b,
   * BS-36). Backend đã trả; null khi đơn chưa có thanh toán.
   */
  payment_id: number | null
  /** Chỉ có sau khi nhân viên đánh dấu đã hoàn tiền. */
  refund: RefundRecord | null
}

export interface MyOrderListParams extends PageParams {
  status?: OrderStatus
}

export interface CancelOrderRequest {
  /** Bắt buộc; thiếu → 422 VALIDATION_ERROR. */
  reason: string
}

export type StaffOrderColumn =
  'code' | 'created_at' | 'customer_name' | 'total' | 'status' | 'payment'

export interface StaffOrderListParams extends PageParams, SortParams<StaffOrderColumn> {
  status?: OrderStatus
  /** Tìm theo mã đơn. */
  q?: string
  sort?: StaffOrderSort
}

export interface StaffOrderSummary extends OrderSummary {
  customer_name: string
  /** Cờ cần hoàn tiền (payment_status = refund_pending). */
  refund_pending: boolean
}

/** Thẻ đếm MH-12: số đơn theo từng trạng thái và số đơn cần hoàn tiền. */
export type StaffOrderCounts = Partial<Record<OrderStatus, number>> & { refund_pending: number }

export interface StaffOrderPage extends Page<StaffOrderSummary> {
  counts: StaffOrderCounts
}

export interface UpdateOrderStatusRequest {
  to_status: OrderStatus
  /** Bắt buộc khi hủy (lý do). */
  note?: string
}

/** PATCH /admin/orders/{id}/payment — chỉ áp dụng cho thanh toán đang cần hoàn tiền. */
export interface UpdatePaymentRequest {
  status: 'refunded'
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
  period?: DashboardPeriod
  brand_id?: number
}

export interface DashboardCell {
  aspect: AspectCode
  /** Điểm chê đã làm mịn 0..1. */
  smoothed_negative: number
  n_pos: number
  n_neg: number
  n_neu: number
  n_total: number
  enough_data: boolean
  /** Giai đoạn 1 luôn "none"; cảnh báo hiển thị ở Giai đoạn 2 (UC13). */
  anomaly: AnomalyFlag
}

export interface DashboardRow {
  product: Pick<ProductSummary, 'id' | 'name' | 'brand'>
  cells: DashboardCell[]
}

export interface DashboardResponse {
  /** null khi chưa có lượt phân tích nào được công bố. */
  run_id: number | null
  /**
   * Mốc tính các khoảng 7, 30, 90 ngày: ngày đăng mới nhất của các đánh giá được tính, không quá
   * hôm nay (DACN_03 mục 36). Dữ liệu mẫu UIT-ViSFD dừng ở 08/2020 nên mốc là ngày đó.
   */
  as_of: string | null
  /** Thẻ chỉ số: số đánh giá, số sản phẩm, tỉ lệ chê chung. */
  summary: { review_count: number; product_count: number; negative_rate: number }
  rows: DashboardRow[]
  /**
   * Trung vị điểm chê của từng khía cạnh trên các sản phẩm đủ dữ liệu (chi tiết ô, UC12 bước 4).
   * Khía cạnh chưa có sản phẩm nào đủ dữ liệu thì không có mặt.
   */
  aspect_medians: { aspect: AspectCode; median_negative: number }[]
}

/** UC15 — sản phẩm và tồn kho. */
export interface AdminProduct extends ProductDetail {
  sku: string
}

export type StockState = 'low' | 'out'

export type AdminProductColumn = 'name' | 'price' | 'stock' | 'avg_star' | 'status'

export interface AdminProductListParams extends PageParams, SortParams<AdminProductColumn> {
  q?: string
  brand_id?: number
  /** low: tồn kho từ 1 đến 5; out: bằng 0. */
  stock_state?: StockState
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
  /** Phần thay đổi có dấu: + nhập, − xuất; với kiểm kê là phần chênh lệch hệ thống tự tính. */
  quantity: number
  note?: string | null
  actor: string | null
  order_code?: string | null
  created_at: string
}

/**
 * restock: quantity là số nhập thêm; damage (hư hỏng, thất lạc): số mất đi;
 * stocktake: số đếm thực tế, hệ thống ghi phần chênh lệch có dấu vào lịch sử.
 */
export interface CreateStockMovementRequest {
  reason: ManualStockReason
  quantity: number
  note?: string
}

export interface CreateStockMovementResponse {
  stock: number
  movement: StockMovement
}

// ───────────────────────── Liên hệ (đề xuất BS-47) ─────────────────────────

export type ContactTopic = 'order' | 'product' | 'warranty' | 'feedback' | 'other'

/** POST /contact: máy chủ gửi email tới cửa hàng; không cần đăng nhập, không có mã theo dõi. */
export interface ContactRequest {
  full_name: string
  /** Cửa hàng trả lời về địa chỉ này. */
  email: string
  topic: ContactTopic
  order_code?: string
  /** 10–2.000 ký tự. */
  content: string
}

export interface ContactResponse {
  id: number
}

/** UC16 — tra cứu đánh giá. */
export type ReviewSearchColumn = 'created_at' | 'star' | 'product' | 'confidence' | 'source'

export interface ReviewSearchParams extends PageParams, SortParams<ReviewSearchColumn> {
  product_id?: number
  aspect?: AspectCode
  polarity?: Polarity
  below_tau?: boolean
  source?: ReviewSource
  q?: string
}

export interface ReviewSearchItem extends Review {
  product: Pick<ProductSummary, 'id' | 'name'>
  /** Có đơn liên quan hay không (đánh giá nạp từ UIT-ViSFD không gắn đơn — UC16 luồng 4a). */
  has_order: boolean
  /** Mục hàng đợi sàng lọc mới nhất của đánh giá này (BS-43); null khi chưa từng vào hàng đợi. */
  queue?: { id: number; status: QueueStatus } | null
}

/**
 * GET /reviews/{id}/order: tóm tắt đơn liên quan cho CSKH và quản lý ngành hàng, KHÔNG gồm thông
 * tin nhận hàng (chỉ nhân viên bán hàng cần để xử lý đơn, UC28). 404 khi đánh giá không gắn đơn.
 */
export interface ReviewOrderSummary {
  order_code: string
  order_status: OrderStatus
  delivered_at: string | null
  payment_status: PaymentStatus
  product: { id: number; name: string; unit_price: number; quantity: number }
}

// ───────────────────────── Hàng đợi sàng lọc (UC17) ─────────────────────────
// Bảng B.7, C.1. Ba trạng thái xử lý, nhận và trả lại mục: đề xuất BS-43.

export type QueueColumn = 'risk' | 'created_at' | 'updated_at' | 'star' | 'product'

/**
 * GET /review-queue. Không có sort_by thì xếp theo trạng thái: cần xử lý theo rủi ro cao trước, cùng
 * mức thì chờ lâu trước; đang xử lý thì mục của mình trước; đã xử lý thì mới nhất trước.
 */
export interface QueueListParams extends PageParams, SortParams<QueueColumn> {
  status?: QueueStatus
  kind?: QueueKind
  /** Tìm trong nội dung bình luận và tên sản phẩm. */
  q?: string
  /** Chỉ mục mình đang giữ hoặc đã xử lý. */
  mine?: boolean
}

export interface QueuePerson {
  id: number
  full_name: string
}

export interface QueueReason {
  code: QueueReasonCode
  /** Khía cạnh liên quan, với lý do về nhãn. */
  aspect?: AspectCode
  /** Diễn giải thêm của hệ thống hoặc ghi chú của nhân viên. */
  detail?: string | null
}

export interface QueueLabel {
  aspect: AspectCode
  /** null: mô hình không nhận ra, người viết thêm vào. */
  model_polarity: Polarity | null
  confidence: number | null
  below_tau: boolean
  /** Người viết sửa thành cực này, null là bỏ khía cạnh; không có trường này là không sửa. */
  author_polarity?: Polarity | null
  /** Cực đang có hiệu lực: của mô hình, hoặc CSKH đã chốt; null là không nhắc. */
  polarity: Polarity | null
  /** null: nhãn không thuộc diện rà soát. */
  review_status: LabelReviewStatus | null
}

export interface QueueReview {
  id: number
  star: number
  content: string
  source: ReviewSource
  created_at: string | null
  product: Pick<ProductSummary, 'id' | 'name'>
  has_order: boolean
  moderation_status: ModerationStatus
  feedback_target: FeedbackTarget
}

export interface QueueResolution {
  action: QueueAction
  target: FeedbackTarget | null
  reason: string | null
  /** Số nhãn đã hiệu chỉnh, vào kho dữ liệu phản hồi cho QT-04. */
  changed_labels: number
  resolver: QueuePerson
  resolved_at: string
}

export interface QueueItem {
  id: number
  kind: QueueKind
  status: QueueStatus
  risk: QueueRisk
  reasons: QueueReason[]
  review: QueueReview
  labels: QueueLabel[]
  /** Người đang giữ mục; null khi chưa ai nhận. */
  assignee: QueuePerson | null
  claimed_at: string | null
  /** Người gọi đang giữ mục này. Máy chủ tính để giao diện không lặp lại quy tắc. */
  is_mine: boolean
  /** Người gọi nhận được mục: chưa ai nhận, hoặc người giữ để quá thời hạn. */
  can_claim: boolean
  resolution: QueueResolution | null
  created_at: string
  updated_at: string
}

/** Dòng lịch sử; actor null là hệ thống. */
export interface QueueEvent {
  type: 'created' | 'claimed' | 'released' | 'resolved'
  actor: string | null
  note: string | null
  created_at: string
}

export interface QueueItemDetail extends QueueItem {
  history: QueueEvent[]
}

export interface QueuePage extends Page<QueueItem> {
  /** Số mục theo trạng thái với cùng kind và q (không tính bộ lọc status, mine). */
  counts: Record<QueueStatus, number>
  /** Số mục người gọi đã xử lý trong ngày. */
  my_resolved_today: number
}

/** POST /review-queue: chuyển một đánh giá vào hàng đợi từ MH-18 (UC16 bước 4). */
export interface EnqueueReviewRequest {
  review_id: number
  kind: QueueKind
  note?: string
}

/** POST /review-queue/{id}/resolve (Bảng C.1). */
export interface ResolveQueueRequest {
  action: QueueAction
  /** Toàn bộ nhãn sau khi sửa; bắt buộc với correct, có thể kèm retarget. */
  labels?: AspectFeedbackItem[]
  /** Bắt buộc với retarget. */
  target?: FeedbackTarget
  /** Bắt buộc với reject; với retarget là ghi chú cho bộ phận nhận. */
  reason?: string
}

/** UC19 — tài khoản và phân quyền. */
export interface AdminUser {
  id: number
  email: string
  full_name: string
  role: UserRole
  is_locked: boolean
  created_at?: string
  last_login_at?: string | null
}

export type AdminUserColumn = 'full_name' | 'role' | 'is_locked' | 'last_login_at'

export interface AdminUserListParams extends PageParams, SortParams<AdminUserColumn> {
  role?: UserRole
}

/**
 * Quản trị viên đặt mật khẩu ban đầu (tối thiểu 8 ký tự) và trao trực tiếp cho nhân viên;
 * lời mời qua email thuộc Giai đoạn 2 (UC19).
 */
export interface CreateStaffRequest {
  full_name: string
  email: string
  role: Exclude<UserRole, 'buyer'>
  password: string
}

export interface UpdateUserRequest {
  role?: UserRole
  is_locked?: boolean
}

export type AuditLogColumn = 'created_at' | 'actor' | 'action' | 'target'

export interface AuditLogListParams extends PageParams, SortParams<AuditLogColumn> {}

/** GET /admin/audit-logs: người thực hiện, thao tác, đối tượng, thời điểm; mới nhất trước. */
export interface AuditLog {
  id: number
  actor: string
  /** [GIẢ ĐỊNH] mã thao tác dạng chữ, ví dụ user.create, user.lock, model.approve. */
  action: string
  target: string
  created_at: string
}

/** UC20, UC22 — phiên bản mô hình. */
export interface ModelVersion {
  id: number
  name: string
  status: ModelStatus
  created_at: string
  /** Chỉ số trên tập kiểm thử. */
  /** Phiên bản chưa có số đo (mô hình giả) thì để trống. */
  metrics: {
    aspect_macro_f1?: number
    sentiment_macro_f1?: number
    /**
     * Ghi chú cách đo F1 cảm xúc khi số không phải của riêng phiên bản, ví dụ "trung bình ba hạt
     * giống" (v1.0: báo cáo chỉ có số trung bình, Bảng 7.1). Giao diện hiện cạnh con số.
     */
    sentiment_macro_f1_note?: string
    ece?: number
    per_aspect_f1?: Partial<Record<AspectCode, number>>
  }
  /** Tham số T (nhiệt độ hiệu chuẩn) và τ (ngưỡng tin cậy) của phiên bản. */
  params: { temperature: number; tau: number; other_threshold?: number }
  /** Chỉ số vận hành (UC20 bước 2) — chỉ phiên bản đang hoạt động có. */
  ops?: {
    analyze_latency_p95_ms?: number
    below_tau_ratio?: number
    author_correction_ratio?: number
  }
}

/** Tham số làm mịn hiện hành của từng khía cạnh (bảng aspect_priors), không thuộc phiên bản. */
export interface AspectPrior {
  aspect: AspectCode
  p_global: number
  c: number
}

/**
 * GET /admin/models: danh sách phiên bản, C hiện hành của từng khía cạnh, số nhãn đã hiệu chỉnh
 * tích lũy và mốc 780 đánh giá cho chu kỳ kế tiếp (QT-04).
 */
export interface ModelsOverview {
  items: ModelVersion[]
  aspect_priors: AspectPrior[]
  corrected_labels: number
  label_target: number
  /** Số ngày kể từ lần huấn luyện mô hình đang hoạt động; mốc bắt đầu chu kỳ mới (QT-04). */
  days_since_training?: number | null
  retrain_after_days?: number
}

/** Bảng 5.55. label_review_correction_rate thuộc Giai đoạn 2 (cần hàng đợi rà soát nhãn). */
export type MonitorMetric =
  | 'author_correction_rate'
  | 'label_review_correction_rate'
  | 'below_tau_rate'
  | 'prediction_psi'
  | 'oov_rate'
  | 'mean_length'
  | 'latency_p95_ms'

/** Một chỉ số của một lượt chạy (bảng run_metrics). Cách đọc nền, ngưỡng: constants/monitoring.ts. */
export interface MonitoringPoint {
  run_id: number
  run_started_at: string
  value: number
  baseline: number | null
  /** Cận trên; null khi lượt không được xét (chưa đủ mẫu hoặc chưa có nền). */
  threshold: number | null
  sample_size: number
  flagged: boolean
}

/** GET /admin/models/{id}/monitoring, gom theo chỉ số, mỗi chuỗi xếp lượt cũ trước. */
export type ModelMonitoring = Partial<Record<MonitorMetric, MonitoringPoint[]>>

export interface ModelDecisionRequest {
  note?: string
}

/** UC21, UC23 — lượt chạy batch. */
export interface AnalysisRun {
  id: number
  model_id: number
  /** Backend chưa trả (BE-13); không có thì giao diện tra trong danh sách phiên bản. */
  model_name?: string | null
  status: RunStatus
  /** Lượt chạy lại toàn bộ dữ liệu (đi qua hai điểm duyệt) hay lượt chỉ gồm đánh giá mới. */
  full_rerun: boolean
  /** [GIẢ ĐỊNH] lượt do lịch tự động tạo (luôn scope = new). */
  scheduled?: boolean
  started_at: string
  finished_at?: string | null
  /** Tiến độ 0–1. */
  progress: number
}

export interface CreateRunRequest {
  /** new: chỉ đánh giá mới; all: toàn bộ dữ liệu. */
  scope: 'new' | 'all'
}

export interface RunDiffReport {
  run_id: number
  /** Số sản phẩm đổi hạng và biên độ lớn nhất. */
  rank_changes: number
  max_rank_shift: number
  /** Thay đổi sản phẩm đứng đầu từng khía cạnh. */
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
  /** Ô (sản phẩm, khía cạnh) vào (entered = true) hoặc ra khỏi trạng thái chưa đủ dữ liệu. */
  enough_data_changes: { name: string; aspect?: AspectCode; entered: boolean }[]
}

export interface PublishRunRequest {
  sample_checked: boolean
  note?: string
}

/** GET, PUT /admin/runs/schedule: chạy mỗi `interval_days` ngày vào một giờ; lượt theo lịch scope = new. */
export interface RunSchedule {
  enabled: boolean
  /** 1–365; 1 là hằng ngày. */
  interval_days: number
  /** "HH:mm", giờ Việt Nam. */
  run_time: string
  /** Máy chủ tính; null khi lịch tắt. */
  next_run_at?: string | null
}
