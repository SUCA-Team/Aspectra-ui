/**
 * UC17 — hàng đợi sàng lọc bình luận (CSKH). GET /review-queue và POST …/resolve theo Bảng C.1; nhận,
 * trả lại, chi tiết và chuyển tay từ MH-18 là đề xuất BS-43. Chưa có backend thì tắt
 * PHASE2.moderation (src/config/features.ts) là mọi lối vào tự ẩn.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { adminKeys } from './admin'
import { http } from './client'
import type {
  EnqueueReviewRequest,
  QueueItemDetail,
  QueueListParams,
  QueuePage,
  ResolveQueueRequest,
} from './types'

export const moderationApi = {
  list: (params: QueueListParams) =>
    http.get<QueuePage>('/review-queue', { params }).then((r) => r.data),
  get: (id: number) => http.get<QueueItemDetail>(`/review-queue/${id}`).then((r) => r.data),
  enqueue: (body: EnqueueReviewRequest) =>
    http.post<QueueItemDetail>('/review-queue', body).then((r) => r.data),
  claim: (id: number) =>
    http.post<QueueItemDetail>(`/review-queue/${id}/claim`).then((r) => r.data),
  release: (id: number) =>
    http.post<QueueItemDetail>(`/review-queue/${id}/release`).then((r) => r.data),
  resolve: (id: number, body: ResolveQueueRequest) =>
    http.post<QueueItemDetail>(`/review-queue/${id}/resolve`, body).then((r) => r.data),
}

export const moderationKeys = {
  all: ['review-queue'] as const,
  list: (params: QueueListParams) => [...moderationKeys.all, 'list', params] as const,
  detail: (id: number) => [...moderationKeys.all, 'detail', id] as const,
}

/** Nhiều chuyên viên cùng xử lý nên tự tải lại đều đặn. */
const REFRESH_MS = 30_000

export function useReviewQueue(params: QueueListParams) {
  return useQuery({
    queryKey: moderationKeys.list(params),
    queryFn: () => moderationApi.list(params),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  })
}

/** Số bình luận cần xử lý — badge trên thanh điều hướng khu CSKH. */
export function usePendingCommentCount(enabled: boolean) {
  const params: QueueListParams = { status: 'pending', size: 1 }
  const { data } = useQuery({
    queryKey: moderationKeys.list(params),
    queryFn: () => moderationApi.list(params),
    enabled,
    refetchInterval: 60_000,
  })
  return data?.counts.pending
}

export function useQueueItem(id: number) {
  return useQuery({
    queryKey: moderationKeys.detail(id),
    queryFn: () => moderationApi.get(id),
    refetchInterval: REFRESH_MS,
  })
}

/**
 * Ghi kết quả vào chi tiết rồi tải lại danh sách, bộ đếm, MH-18 và tiến độ nhãn đã hiệu chỉnh của
 * MH-22 (QT-04).
 */
function useQueueMutation<T>(mutationFn: (input: T) => Promise<QueueItemDetail>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (item) => queryClient.setQueryData(moderationKeys.detail(item.id), item),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: moderationKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['reviews'] })
      void queryClient.invalidateQueries({ queryKey: adminKeys.models })
    },
  })
}

/**
 * Nhận xử lý: cần xử lý → đang xử lý. 409 INVALID_TRANSITION khi người khác vừa nhận,
 * 409 ALREADY_REVIEWED khi mục đã xử lý xong (UC17 luồng 3a).
 */
export function useClaimItem() {
  return useQueueMutation((id: number) => moderationApi.claim(id))
}

/** Trả lại hàng đợi: đang xử lý → cần xử lý; chỉ người đang giữ. */
export function useReleaseItem() {
  return useQueueMutation((id: number) => moderationApi.release(id))
}

/** Một trong bốn thao tác của UC17 bước 3: đang xử lý → đã xử lý; chỉ người đang giữ. */
export function useResolveItem() {
  return useQueueMutation((input: { id: number; body: ResolveQueueRequest }) =>
    moderationApi.resolve(input.id, input.body),
  )
}

/** UC16 bước 4: chuyển một đánh giá vào hàng đợi; đã có mục chưa xong thì trả về mục đó. */
export function useEnqueueReview() {
  return useQueueMutation((body: EnqueueReviewRequest) => moderationApi.enqueue(body))
}
