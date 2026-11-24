/** Mock UC28 — xử lý đơn hàng của nhân viên bán hàng (Bảng 5.51). */
import { http, HttpResponse } from 'msw'
import type { UpdateOrderStatusRequest } from '@/api/types'
import {
  ORDER_STATUSES,
  STAFF_CANCELLABLE,
  STAFF_NEXT_STATUS,
  type OrderStatus,
} from '@/constants/orders'
import { db } from '../db'
import { api, authorize, fail, paginate } from '../http'
import { actorName, changeStatus, paymentOf, toOrderDetail, toOrderSummary } from '../orders'

const SALES = ['sales_staff'] as const

export const salesHandlers = [
  http.get(api('/admin/orders'), ({ request }) => {
    const [, denied] = authorize(request, SALES)
    if (denied) return denied
    const url = new URL(request.url)
    const status = url.searchParams.get('status') as OrderStatus | null
    const q = url.searchParams.get('q')?.trim().toUpperCase()
    // Đơn chờ thanh toán không hiện trong danh sách cần xử lý (UC28, quy tắc nghiệp vụ).
    const visible = db.orders.filter((o) => o.status !== 'pending_payment')
    const list = visible
      .filter((o) => (!status || o.status === status) && (!q || o.code.includes(q)))
      // Sắp theo thời gian chờ: chờ lâu nhất trước.
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((o) => ({
        ...toOrderSummary(o),
        customer_name: o.shipping.recipient_name,
      }))
    const counts: Record<string, number> = {}
    for (const s of ORDER_STATUSES) {
      if (s !== 'pending_payment') counts[s] = visible.filter((o) => o.status === s).length
    }
    counts.refund_pending = visible.filter((o) => paymentOf(o).status === 'refund_pending').length
    return HttpResponse.json({ ...paginate(list, url), counts })
  }),

  http.get(api('/admin/orders/:id'), ({ request, params }) => {
    const [, denied] = authorize(request, SALES)
    if (denied) return denied
    const order = db.orders.find((o) => o.id === Number(params.id))
    if (!order) return fail(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.')
    return HttpResponse.json(toOrderDetail(order))
  }),

  http.patch(api('/admin/orders/:id/status'), async ({ request, params }) => {
    const [user, denied] = authorize(request, SALES)
    if (denied) return denied
    const order = db.orders.find((o) => o.id === Number(params.id))
    if (!order) return fail(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.')
    const body = (await request.json()) as Partial<UpdateOrderStatusRequest>
    const to = body.to_status
    if (!to || !ORDER_STATUSES.includes(to)) {
      return fail(422, 'VALIDATION_ERROR', 'Trạng thái không hợp lệ.', {
        to_status: 'Không hợp lệ',
      })
    }
    if (to === 'cancelled') {
      if (!STAFF_CANCELLABLE.includes(order.status)) {
        return fail(409, 'INVALID_TRANSITION', 'Đơn ở trạng thái này không hủy được.')
      }
      // Hủy đơn bắt buộc nhập lý do (UC28 luồng 3a).
      if (!body.note?.trim()) {
        return fail(422, 'VALIDATION_ERROR', 'Vui lòng nhập lý do hủy.', {
          note: 'Bắt buộc khi hủy',
        })
      }
    } else if (STAFF_NEXT_STATUS[order.status] !== to) {
      // Không nhảy cóc, ví dụ chờ xác nhận → đã giao (UC28 luồng 4a, TC-41).
      return fail(409, 'INVALID_TRANSITION', 'Bước chuyển trạng thái không hợp lệ.')
    }
    changeStatus(order, to, actorName(user), body.note?.trim())
    return HttpResponse.json(toOrderDetail(order))
  }),
]
