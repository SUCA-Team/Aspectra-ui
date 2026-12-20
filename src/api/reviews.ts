/**
 * UC10 — viết đánh giá cho sản phẩm đã nhận và xác nhận khía cạnh;
 * UC16 — tra cứu đánh giá (CSKH, quản lý ngành hàng).
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toPage, toReviewOrderSummary, toReviewSearchItem, toWriteReview } from './adapters'
import { http } from './client'
import { orderKeys } from './orders'
import type {
  AspectFeedbackRequest,
  AspectFeedbackResponse,
  Page,
  ReviewOrderSummary,
  ReviewSearchItem,
  ReviewSearchParams,
  WriteReviewRequest,
} from './types'
import type {
  PageWire,
  ReviewOrderSummaryWire,
  ReviewSearchItemWire,
  WriteReviewResponseWire,
} from './wire'

export const reviewsApi = {
  write: (orderItemId: number, body: WriteReviewRequest) =>
    http
      .post<WriteReviewResponseWire>(`/order-items/${orderItemId}/review`, body)
      .then((r) => toWriteReview(r.data)),
  submitAspectFeedback: (reviewId: number, body: AspectFeedbackRequest) =>
    http
      .put<AspectFeedbackResponse>(`/reviews/${reviewId}/aspect-feedback`, body)
      .then((r) => r.data),
  search: (params: ReviewSearchParams) =>
    http
      .get<PageWire<ReviewSearchItemWire>>('/reviews/search', { params })
      .then((r): Page<ReviewSearchItem> => toPage(r.data, toReviewSearchItem)),
  /** Tóm tắt đơn liên quan, không gồm thông tin nhận hàng; 404 khi đánh giá không gắn đơn. */
  getOrderSummary: (reviewId: number) =>
    http
      .get<ReviewOrderSummaryWire>(`/reviews/${reviewId}/order`)
      .then((r): ReviewOrderSummary => toReviewOrderSummary(r.data)),
}

export const reviewKeys = {
  search: (params: ReviewSearchParams) => ['reviews', 'search', params] as const,
  order: (reviewId: number) => ['reviews', 'order', reviewId] as const,
}

/**
 * Lỗi: 403 dòng đơn không thuộc người mua; 409 ORDER_NOT_DELIVERED, ALREADY_REVIEWED; 422 nội dung.
 * Phản hồi kèm kết quả phân tích để hiện bước "Xác nhận khía cạnh" (MH-11).
 */
export function useWriteReview(orderItemId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: WriteReviewRequest) => reviewsApi.write(orderItemId, body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: orderKeys.mine }),
  })
}

/** Gửi một lần duy nhất (409 FEEDBACK_EXISTS). Bước này không bắt buộc ("Bỏ qua"). */
export function useSubmitAspectFeedback(reviewId: number) {
  return useMutation({
    mutationFn: (body: AspectFeedbackRequest) => reviewsApi.submitAspectFeedback(reviewId, body),
  })
}

/** UC16 bước 4: chỉ gọi khi kết quả có `has_order` (đánh giá UIT-ViSFD không gắn đơn). */
export function useReviewOrderSummary(reviewId: number | null) {
  return useQuery({
    queryKey: reviewKeys.order(reviewId ?? 0),
    queryFn: () => reviewsApi.getOrderSummary(reviewId!),
    enabled: reviewId !== null,
  })
}

export function useReviewSearch(params: ReviewSearchParams) {
  return useQuery({
    queryKey: reviewKeys.search(params),
    queryFn: () => reviewsApi.search(params),
    placeholderData: keepPreviousData,
  })
}
