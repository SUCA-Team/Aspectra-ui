/**
 * Dữ liệu đúng như backend gửi qua mạng ("wire"), trước khi đổi sang kiểu của giao diện
 * (`types.ts`) ở `adapters.ts`.
 *
 * - Phần backend đã có lấy thẳng từ `schema.gen.ts`, sinh bằng `npm run gen:api` từ OpenAPI của
 *   Aspectra-core (bản đầu: commit 29676c8). Backend đổi API thì sinh lại, `tsc` báo chỗ lệch.
 * - Từ 18/12/2026 backend đã có đủ các điểm cuối Giai đoạn 1 (BE-01 → BE-25, BE-29), nên mọi
 *   kiểu ở đây lấy từ `schema.gen.ts`. Chỉ phần Giai đoạn 2 chưa có ở backend (`feedback_target`,
 *   BE-27) còn khai báo tay. Mock (`src/mocks`) trả đúng các kiểu này.
 */
import type { FeedbackTarget } from '@/constants/moderation'
import type { ReviewSearchItem } from './types'
import type { components } from './schema.gen'

type S = components['schemas']

// ───────── Lỗi ─────────

export type ErrorResponseWire = S['ErrorResponse']

// ───────── Danh mục ─────────

/** BE-04: khía cạnh khen hoặc chê nhiều nhất trong các khía cạnh đủ 8 lượt nhắc. */
export type AspectHighlightWire = S['AspectHighlight']

export type ProductCardWire = S['ProductCard']

export type ProductDetailWire = S['ProductDetail']

export type ProductAspectsWire = S['ProductAspects']

/** `feedback_target` thuộc Giai đoạn 2 (BE-27), backend chưa trả. */
export type ReviewOutWire = S['ReviewOut'] & { feedback_target?: FeedbackTarget | null }

export type AspectOutWire = S['AspectOut']

export type RecommendationWire = Omit<S['Recommendation'], 'product'> & {
  product: ProductCardWire
}

export type AnalyzeResponseWire = S['AnalyzeResponse']

// ───────── Giỏ hàng, đặt hàng, thanh toán ─────────

export type CartLineWire = S['CartLine']
export type CartOutWire = S['CartOut']

export type CheckoutOutWire = S['CheckoutOut']

export type MockPayPageWire = S['MockPayPage']

export type PaymentStatusWire = S['PaymentStatus']
export type OrderSummaryWire = S['OrderSummary']
export type OrderItemWire = S['OrderItemOut']
export type StatusChangeWire = S['StatusChange']
export type RefundWire = S['RefundOut']
export type OrderDetailWire = S['OrderDetail']
export type StaffOrderSummaryWire = S['StaffOrderSummary']
export type StaffOrderPageWire = S['StaffOrderPage']

// ───────── Đánh giá sau mua ─────────

export type WriteReviewResponseWire = S['ReviewWritten']
/** `queue`: hàng đợi sàng lọc, Giai đoạn 2 (BE-27); backend chưa trả. */
export type ReviewSearchItemWire = S['ReviewSearchItem'] & { queue?: ReviewSearchItem['queue'] }
export type ReviewOrderSummaryWire = S['ReviewOrderSummary']

// ───────── Quản trị ─────────

export type UserOutWire = S['UserOut']
export type AuditLogWire = S['AuditLogOut']
export type RunOutWire = S['RunOut']
export type DashboardWire = S['DashboardOut']
export type StockMovementWire = S['StockMovementOut']
export type StockMovementCreatedWire = S['StockMovementCreated']
export type ModelOutWire = S['ModelOut']
export type ModelsOverviewWire = S['ModelsOverview']
export type ModelApprovedWire = S['ModelApproved']
export type ModelsChangedWire = S['ModelsChanged']
export type ProductInWire = S['ProductIn']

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
