/**
 * UC28 — xử lý đơn hàng (nhân viên bán hàng). Đơn chờ thanh toán không có trong danh sách.
 * Gồm cả bước đánh dấu đã hoàn tiền cho đơn đã thanh toán rồi bị hủy (luồng 3b).
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toOrderDetail, toStaffOrderSummary } from './adapters'
import { http } from './client'
import type {
  StaffOrderCounts,
  StaffOrderListParams,
  StaffOrderPage,
  UpdateOrderStatusRequest,
  UpdatePaymentRequest,
} from './types'
import type { OrderDetailWire, PageWire, StaffOrderSummaryWire } from './wire'

/** Đề xuất BE-16: danh sách đơn của nhân viên kèm `counts`. */
type StaffOrderPageWire = PageWire<StaffOrderSummaryWire> & { counts: StaffOrderCounts }

export const salesApi = {
  list: (params: StaffOrderListParams) =>
    http
      .get<StaffOrderPageWire>('/admin/orders', { params })
      .then((r): StaffOrderPage => ({ ...r.data, items: r.data.items.map(toStaffOrderSummary) })),
  get: (id: number) =>
    http.get<OrderDetailWire>(`/admin/orders/${id}`).then((r) => toOrderDetail(r.data)),
  updateStatus: (id: number, body: UpdateOrderStatusRequest) =>
    http
      .patch<OrderDetailWire>(`/admin/orders/${id}/status`, body)
      .then((r) => toOrderDetail(r.data)),
  updatePayment: (id: number, body: UpdatePaymentRequest) =>
    http
      .patch<OrderDetailWire>(`/admin/orders/${id}/payment`, body)
      .then((r) => toOrderDetail(r.data)),
}

export const salesKeys = {
  all: ['admin', 'orders'] as const,
  list: (params: StaffOrderListParams) => [...salesKeys.all, 'list', params] as const,
  detail: (id: number) => [...salesKeys.all, 'detail', id] as const,
}

export function useStaffOrders(params: StaffOrderListParams) {
  return useQuery({
    queryKey: salesKeys.list(params),
    queryFn: () => salesApi.list(params),
    placeholderData: keepPreviousData,
  })
}

/** Số đơn chờ xác nhận — badge trên thanh điều hướng khu bán hàng (mục 5.3.8). */
export function usePendingOrderCount(enabled: boolean) {
  const { data } = useQuery({
    queryKey: salesKeys.list({ status: 'pending_confirmation', size: 1 }),
    queryFn: () => salesApi.list({ status: 'pending_confirmation', size: 1 }),
    enabled,
    refetchInterval: 60_000,
  })
  return data?.total
}

export function useStaffOrder(id: number) {
  return useQuery({ queryKey: salesKeys.detail(id), queryFn: () => salesApi.get(id) })
}

/**
 * 409 INVALID_TRANSITION khi nhảy cóc hoặc đơn vừa được người khác cập nhật (UC28 luồng 4a, 4b)
 * → tải lại đơn để thấy trạng thái mới.
 */
export function useUpdateOrderStatus(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateOrderStatusRequest) => salesApi.updateStatus(id, body),
    onSuccess: (order) => queryClient.setQueryData(salesKeys.detail(id), order),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: salesKeys.all }),
  })
}

/** "Đánh dấu đã hoàn tiền" kèm ghi chú (UC28 luồng 3b). 409 INVALID_TRANSITION nếu không cần hoàn. */
export function useMarkRefunded(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (note: string) => salesApi.updatePayment(id, { status: 'refunded', note }),
    onSuccess: (order) => queryClient.setQueryData(salesKeys.detail(id), order),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: salesKeys.all }),
  })
}
