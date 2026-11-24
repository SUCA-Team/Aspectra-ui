/**
 * Kiểu dữ liệu API Giai đoạn 1 — viết tay theo báo cáo Bảng 5.42 (mục 5.3.7).
 *
 * Khi backend FastAPI chạy được, sinh kiểu tự động bằng `npm run gen:api`
 * (ra file src/api/schema.gen.ts) rồi thay dần các kiểu dưới đây bằng kiểu sinh ra,
 * để hai phía luôn khớp nhau như báo cáo yêu cầu.
 *
 * Các trường đánh dấu [ĐỀ XUẤT] chưa có trong Bảng 5.42 nhưng thiết kế giao diện cần
 * → cần thống nhất với người làm backend.
 */
import type { AspectCode, Polarity } from '@/constants/aspects'
import type { UserRole } from '@/constants/roles'

// ───────────────────────── Chung ─────────────────────────

export interface Page<T> {
  items: T[]
  page: number
  total: number
  /** [ĐỀ XUẤT] trả kèm size để tính số trang không cần nhớ tham số đã gửi. */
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

export interface ProductListParams {
  q?: string
  brand_id?: number
  price_min?: number
  price_max?: number
  sort?: ProductSort
  page?: number
  /** Tối đa 50 (lớn hơn → 422). */
  size?: number
}

/** product_status trong CSDL. */
export type ProductStatus = 'active' | 'discontinued'

export interface ProductSummary {
  id: number
  name: string
  /** Bảng 5.42 ghi "brand" — đang giả định là object {id, name}. Cần chốt với backend. */
  brand: Brand
  price: number
  image_url: string | null
  avg_star: number
  review_count: number
  /** [ĐỀ XUẤT] thiết kế MH-01/MH-02 có nhãn "Hết hàng". */
  in_stock?: boolean
  /** [ĐỀ XUẤT] thiết kế có nhãn "Mới" cho sản phẩm chưa đủ dữ liệu đánh giá (QT-03b). */
  is_new?: boolean
}

export interface ProductDetail extends ProductSummary {
  /** Thông số kỹ thuật, lưu JSONB — cấu trúc khác nhau giữa các dòng máy. */
  specs: Record<string, string>
  status?: ProductStatus
}

/** anomaly_flag trong CSDL (quy tắc IQR, mục 5.2.9). */
export type AnomalyFlag = 'none' | 'high_negative' | 'low_negative'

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
  /** Dưới ngưỡng tin cậy τ → hiển thị "chưa chắc chắn". */
  below_tau?: boolean
}

export interface Review {
  id: number
  star: number
  content: string
  /** review_source: dữ liệu UIT-ViSFD hay người mua viết (GĐ2). */
  source?: 'visfd' | 'user'
  created_at?: string | null
  aspects: ReviewAspectLabel[]
}

export interface ReviewListParams {
  aspect?: AspectCode
  polarity?: Polarity
  page?: number
  size?: number
}

export interface AspectInfo {
  code: AspectCode
  name: string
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

// ───────────────────────── Phân tích tức thời (UC06) ─────────────────────────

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
