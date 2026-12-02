/**
 * Dữ liệu đúng như backend gửi qua mạng ("wire"), trước khi đổi sang kiểu của giao diện
 * (`types.ts`) ở `adapters.ts`.
 *
 * - Phần backend đã có lấy thẳng từ `schema.gen.ts`, sinh bằng `npm run gen:api` từ OpenAPI của
 *   Aspectra-core (bản đầu: commit 29676c8). Backend đổi API thì sinh lại, `tsc` báo chỗ lệch.
 * - Trường hoặc điểm cuối backend **chưa có** khai báo ở đây với chú thích mã BE-xx
 *   (`DOI_CHIEU_BACKEND.md` của Aspectra-ui-context): đó là đề xuất của frontend, đặt tên theo
 *   cách backend đang đặt (snake_case, `aspect_code`). Mock (`src/mocks`) trả đúng các kiểu này.
 */
import type { FeedbackTarget } from '@/constants/moderation'
import type { components } from './schema.gen'

type S = components['schemas']

// ───────── Lỗi ─────────

export type ErrorResponseWire = S['ErrorResponse']

// ───────── Danh mục ─────────

/** BE-04: khía cạnh khen hoặc chê nhiều nhất trong các khía cạnh đủ 8 lượt nhắc. */
export interface AspectHighlightWire {
  aspect_code: string
  ratio: number
  n_total: number
}

/** Trường đề xuất thêm vào thẻ sản phẩm (BE-03, BE-04). */
export interface ProductCardExtras {
  brand_id?: number
  stock?: number
  is_new?: boolean
  top_praise?: AspectHighlightWire | null
  top_complaint?: AspectHighlightWire | null
}

export type ProductCardWire = S['ProductCard'] & ProductCardExtras

/** BE-05: nhiều ảnh, mô tả. */
export type ProductDetailWire = S['ProductDetail'] &
  ProductCardExtras & { images?: string[]; description?: string | null }

export type ProductAspectsWire = S['ProductAspects']

/** BE-06: nguồn đánh giá; `feedback_target` thuộc Giai đoạn 2 (BE-27). */
export type ReviewOutWire = S['ReviewOut'] & {
  source?: 'visfd' | 'user'
  feedback_target?: FeedbackTarget | null
}

export type AspectOutWire = S['AspectOut']

export type RecommendationWire = Omit<S['Recommendation'], 'product'> & {
  product: ProductCardWire
}

export type AnalyzeResponseWire = S['AnalyzeResponse']

// ───────── Giỏ hàng, đặt hàng, thanh toán ─────────

/** Tên hãng trong dòng giỏ: đề xuất, backend chưa trả. */
export type CartLineWire = S['CartLine'] & { brand?: string }
export type CartOutWire = Omit<S['CartOut'], 'lines'> & { lines: CartLineWire[] }

export type CheckoutOutWire = S['CheckoutOut']

export type MockPayPageWire = S['MockPayPage']

/** BE-29: thêm `refunded`. */
export type PaymentStatusWire = S['PaymentStatus'] | 'refunded'

/** BE-08: tên sản phẩm đầu và số dòng của đơn. */
export type OrderSummaryWire = Omit<S['OrderSummary'], 'payment_status'> & {
  payment_status: PaymentStatusWire | null
  first_item_name?: string
  line_count?: number
}

/** BE-07: ảnh của dòng đơn, mã đánh giá đã viết. */
export type OrderItemWire = S['OrderItemOut'] & {
  image_url?: string | null
  review_id?: number | null
}

/** BE-07: người thực hiện. */
export type StatusChangeWire = S['StatusChange'] & { actor_name?: string | null }

/** BE-29 */
export interface RefundWire {
  actor_name: string
  note: string | null
  refunded_at: string
}

export type OrderDetailWire = Omit<S['OrderDetail'], 'items' | 'history' | 'payment_status'> & {
  payment_status: PaymentStatusWire | null
  items: OrderItemWire[]
  history: StatusChangeWire[]
  first_item_name?: string
  line_count?: number
  refund?: RefundWire | null
}

/** BE-16: danh sách đơn của nhân viên = đơn tóm tắt kèm tên khách, cờ cần hoàn tiền. */
export type StaffOrderSummaryWire = OrderSummaryWire & {
  customer_name: string
  refund_pending: boolean
}

// ───────── Đánh giá sau mua (BE-17, chưa có ở backend) ─────────

export interface WriteReviewResponseWire {
  review: ReviewOutWire
  analysis: AnalyzeResponseWire
}

// ───────── Quản trị ─────────

/** `last_login_at`: đề xuất BE-12. */
export type UserOutWire = S['UserOut'] & { last_login_at?: string | null }

/** BE-13: lượt theo lịch hay bấm tay, tên phiên bản mô hình. */
export type RunOutWire = S['RunOut'] & { scheduled?: boolean; model_name?: string | null }

export type ScheduleOutWire = S['ScheduleOut']
export type ScheduleInWire = S['ScheduleIn']
export type DiffOutWire = S['DiffOut']
export type MonitoringPointWire = S['MonitoringPoint']

export interface PageWire<T> {
  items: T[]
  page: number
  size: number
  total: number
}
