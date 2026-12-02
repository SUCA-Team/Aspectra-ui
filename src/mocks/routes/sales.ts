/** Mock UC28 — xử lý đơn hàng của nhân viên bán hàng (Bảng 5.51). */
import { http, HttpResponse } from 'msw'
import type { StaffOrderCounts, UpdateOrderStatusRequest, UpdatePaymentRequest } from '@/api/types'
import type { StaffOrderSummaryWire } from '@/api/wire'
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  STAFF_CANCELLABLE,
  STAFF_NEXT_STATUS,
  STAFF_ORDER_SORTS,
  type OrderStatus,
  type StaffOrderSort,
} from '@/constants/orders'
import { db } from '../db'
import { api, authorize, fail, pageError, paginate, readJson, sortByQuery } from '../http'
import {
  actorName,
  changeStatus,
  markRefunded,
  paymentOf,
  toOrderDetail,
  toOrderSummary,
} from '../orders'

const SALES = ['sales_staff'] as const

export const salesHandlers = [
  http.get(api('/admin/orders'), ({ request }) => {
    const [, denied] = authorize(request, SALES)
    if (denied) return denied
    const url = new URL(request.url)
    const invalidPage = pageError(url)
    if (invalidPage) return invalidPage
    const status = url.searchParams.get('status') as OrderStatus | null
    const sort = (url.searchParams.get('sort') ?? 'waiting_longest') as StaffOrderSort
    if (!STAFF_ORDER_SORTS.includes(sort)) {
      return fail(422, 'VALIDATION_ERROR', 'Cách sắp xếp không hợp lệ.', {
        sort: 'waiting_longest hoặc newest',
      })
    }
    const q = url.searchParams.get('q')?.trim().toUpperCase()
    // Đơn chờ thanh toán không hiện trong danh sách cần xử lý (UC28, quy tắc nghiệp vụ).
    const visible = db.orders.filter((o) => o.status !== 'pending_payment')
    const list: StaffOrderSummaryWire[] = visible
      .filter((o) => (!status || o.status === status) && (!q || o.code.includes(q)))
      // waiting_longest: chờ lâu nhất trước; newest: mới nhất trước.
      .sort((a, b) =>
        sort === 'newest' ? b.id - a.id : a.created_at.localeCompare(b.created_at) || a.id - b.id,
      )
      .map((o) => ({
        ...toOrderSummary(o),
        customer_name: o.shipping.recipient_name,
        refund_pending: paymentOf(o).status === 'refund_pending',
      }))
    const counts: StaffOrderCounts = {
      refund_pending: visible.filter((o) => paymentOf(o).status === 'refund_pending').length,
    }
    for (const s of ORDER_STATUSES) {
      if (s !== 'pending_payment') counts[s] = visible.filter((o) => o.status === s).length
    }
    const [sorted, invalidSort] = sortByQuery(list, url, {
      code: (o) => o.code,
      created_at: (o) => `${o.created_at}#${String(o.id).padStart(6, '0')}`,
      customer_name: (o) => o.customer_name,
      total: (o) => o.total,
      // Theo tiến trình xử lý đơn, không theo chữ cái.
      status: (o) => ORDER_STATUSES.indexOf(o.status),
      payment: (o) => PAYMENT_STATUSES.indexOf(o.payment_status ?? 'pending'),
    })
    if (invalidSort) return invalidSort
    return HttpResponse.json({ ...paginate(sorted, url), counts })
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
    const body = await readJson<UpdateOrderStatusRequest>(request)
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

  // Đánh dấu đã hoàn tiền — chỉ áp dụng cho thanh toán đang cần hoàn tiền (UC28 luồng 3b).
  http.patch(api('/admin/orders/:id/payment'), async ({ request, params }) => {
    const [user, denied] = authorize(request, SALES)
    if (denied) return denied
    const order = db.orders.find((o) => o.id === Number(params.id))
    if (!order) return fail(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.')
    const body = await readJson<UpdatePaymentRequest>(request)
    if (body.status !== 'refunded') {
      return fail(422, 'VALIDATION_ERROR', 'Trạng thái thanh toán không hợp lệ.', {
        status: 'Chỉ nhận refunded',
      })
    }
    if (paymentOf(order).status !== 'refund_pending') {
      return fail(409, 'INVALID_TRANSITION', 'Đơn này không có khoản cần hoàn tiền.')
    }
    markRefunded(order, actorName(user), body.note?.trim())
    return HttpResponse.json(toOrderDetail(order))
  }),
]
