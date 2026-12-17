/**
 * UC25, UC26 — đặt hàng và thanh toán; UC27 — theo dõi và hủy đơn của tôi.
 * Đơn của người khác trả 404 (không phải 403) để không lộ mã đơn có tồn tại (mục 5.3.7).
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toMockPayment, toOrderDetail, toOrderSummary, toPage } from './adapters'
import { cartKeys } from './cart'
import { catalogKeys } from './catalog'
import { http } from './client'
import { ApiError } from './errors'
import type {
  CancelOrderRequest,
  CreateOrderRequest,
  CreateOrderResponse,
  MockPayResponse,
  MyOrderListParams,
} from './types'
import type { MockPayPageWire, OrderDetailWire, OrderSummaryWire, PageWire } from './wire'

/**
 * Khóa chống trùng cho POST /orders (tiêu đề Idempotency-Key, NF-07): tạo một lần cho mỗi lần
 * người mua vào trang đặt hàng và giữ nguyên khi bấm lại / mạng gửi lại → backend trả về đơn cũ.
 * Backend nhận khóa dạng uuid. `crypto.randomUUID` chỉ có ở ngữ cảnh an toàn (https, localhost):
 * mở trang bằng http qua địa chỉ mạng nội bộ (thử trên điện thoại) thì tự ghép uuid v4 từ
 * `getRandomValues`, hàm này có ở mọi ngữ cảnh.
 */
export function createIdempotencyKey(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = Array.from(
    crypto.getRandomValues(new Uint8Array(16)),
    (x, i) => (i === 6 ? (x & 0x0f) | 0x40 : i === 8 ? (x & 0x3f) | 0x80 : x), // phiên bản 4, biến thể RFC 9562
  )
  const hex = bytes.map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export const ordersApi = {
  create: (body: CreateOrderRequest, idempotencyKey: string) =>
    http
      .post<CreateOrderResponse>('/orders', body, {
        headers: { 'Idempotency-Key': idempotencyKey },
      })
      .then((r) => r.data),
  getMockPayment: (paymentId: number) =>
    http.get<MockPayPageWire>(`/mock-pay/${paymentId}`).then((r) => toMockPayment(r.data)),
  submitMockPayment: (paymentId: number, success: boolean) =>
    http.post<MockPayResponse>(`/mock-pay/${paymentId}`, { success }).then((r) => r.data),
  listMine: (params: MyOrderListParams) =>
    http
      .get<PageWire<OrderSummaryWire>>('/me/orders', { params })
      .then((r) => toPage(r.data, toOrderSummary)),
  getMine: (id: number) =>
    http.get<OrderDetailWire>(`/me/orders/${id}`).then((r) => toOrderDetail(r.data)),
  cancelMine: (id: number, body: CancelOrderRequest) =>
    http.post<OrderDetailWire>(`/me/orders/${id}/cancel`, body).then((r) => toOrderDetail(r.data)),
}

export const orderKeys = {
  mine: ['me', 'orders'] as const,
  mineList: (params: MyOrderListParams) => [...orderKeys.mine, 'list', params] as const,
  mineDetail: (id: number) => [...orderKeys.mine, 'detail', id] as const,
  mockPayment: (id: number) => ['mock-pay', id] as const,
}

/**
 * Lỗi thường gặp: 409 CART_EMPTY, 409 OUT_OF_STOCK (đưa người mua về giỏ, đánh dấu dòng thiếu
 * hàng — UC25 luồng 3b), 422 theo từng trường (luồng 3a).
 */
export function useCreateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { body: CreateOrderRequest; idempotencyKey: string }) =>
      ordersApi.create(v.body, v.idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cartKeys.cart })
      void queryClient.invalidateQueries({ queryKey: orderKeys.mine })
      void queryClient.invalidateQueries({ queryKey: catalogKeys.all }) // tồn kho đã đổi
    },
    onError: (error) => {
      // Thiếu hàng / giỏ rỗng: giỏ và tồn kho phía máy chủ đã khác → tải lại để đánh dấu dòng.
      if (error instanceof ApiError && ['OUT_OF_STOCK', 'CART_EMPTY'].includes(error.code)) {
        void queryClient.invalidateQueries({ queryKey: cartKeys.cart })
        void queryClient.invalidateQueries({ queryKey: catalogKeys.all })
      }
    },
  })
}

export function useMockPayment(paymentId: number) {
  return useQuery({
    queryKey: orderKeys.mockPayment(paymentId),
    queryFn: () => ordersApi.getMockPayment(paymentId),
  })
}

/** "Xác nhận đã thanh toán" (success = true) hoặc "Hủy giao dịch" (false). 409 khi đã xử lý. */
export function useSubmitMockPayment(paymentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (success: boolean) => ordersApi.submitMockPayment(paymentId, success),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: orderKeys.mockPayment(paymentId) })
      void queryClient.invalidateQueries({ queryKey: orderKeys.mine })
      void queryClient.invalidateQueries({ queryKey: catalogKeys.all })
    },
  })
}

export function useMyOrders(params: MyOrderListParams) {
  return useQuery({
    queryKey: orderKeys.mineList(params),
    queryFn: () => ordersApi.listMine(params),
    placeholderData: keepPreviousData,
  })
}

export function useMyOrder(id: number, enabled = true) {
  return useQuery({
    queryKey: orderKeys.mineDetail(id),
    queryFn: () => ordersApi.getMine(id),
    enabled: enabled && id > 0,
  })
}

/** 409 INVALID_TRANSITION khi đơn đã được xác nhận trở đi (UC27 luồng 5a). */
export function useCancelMyOrder(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CancelOrderRequest) => ordersApi.cancelMine(id, body),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.mineDetail(id), order)
      void queryClient.invalidateQueries({ queryKey: orderKeys.mine })
    },
    // Đơn vừa được xác nhận (409 INVALID_TRANSITION) → tải lại để thấy trạng thái mới.
    onError: () => void queryClient.invalidateQueries({ queryKey: orderKeys.mine }),
  })
}
