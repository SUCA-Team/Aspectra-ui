/**
 * UC10 — viết đánh giá cho sản phẩm đã nhận và xác nhận khía cạnh;
 * UC16 — tra cứu đánh giá (CSKH, quản lý ngành hàng).
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from './client'
import { orderKeys } from './orders'
import type {
  AspectFeedbackRequest,
  AspectFeedbackResponse,
  Page,
  ReviewSearchItem,
  ReviewSearchParams,
  WriteReviewRequest,
  WriteReviewResponse,
} from './types'

export const reviewsApi = {
  write: (orderItemId: number, body: WriteReviewRequest) =>
    http.post<WriteReviewResponse>(`/order-items/${orderItemId}/review`, body).then((r) => r.data),
  submitAspectFeedback: (reviewId: number, body: AspectFeedbackRequest) =>
    http
      .put<AspectFeedbackResponse>(`/reviews/${reviewId}/aspect-feedback`, body)
      .then((r) => r.data),
  search: (params: ReviewSearchParams) =>
    http.get<Page<ReviewSearchItem>>('/reviews/search', { params }).then((r) => r.data),
}

export const reviewKeys = {
  search: (params: ReviewSearchParams) => ['reviews', 'search', params] as const,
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

export function useReviewSearch(params: ReviewSearchParams) {
  return useQuery({
    queryKey: reviewKeys.search(params),
    queryFn: () => reviewsApi.search(params),
    placeholderData: keepPreviousData,
  })
}
