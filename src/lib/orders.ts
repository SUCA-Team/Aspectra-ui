/** Cách hiển thị thanh toán và thời gian chờ của đơn ở khu bán hàng (MH-12, MH-13). */
import type { PaymentMethod, PaymentStatus } from '@/constants/orders'

/** "COD · chưa thu", "Trực tuyến · đã thanh toán"… */
export function paymentText(method: PaymentMethod, status: PaymentStatus): string {
  if (method === 'cod') {
    if (status === 'succeeded') return 'COD · đã thu tiền'
    if (status === 'failed') return 'COD · không thu'
    return 'COD · chưa thu tiền'
  }
  const map: Record<PaymentStatus, string> = {
    pending: 'Trực tuyến · chờ thanh toán',
    succeeded: 'Trực tuyến · đã thanh toán',
    failed: 'Trực tuyến · thất bại',
    refund_pending: 'Trực tuyến · đã thanh toán',
    refunded: 'Trực tuyến · đã hoàn tiền',
  }
  return map[status]
}

/** Thời gian chờ từ lúc đặt: "Chờ 4 giờ 55 phút". */
export function waitingText(createdAt: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - Date.parse(createdAt)) / 60_000))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const mins = minutes % 60
  if (days > 0) return `Chờ ${days} ngày ${hours} giờ`
  if (hours > 0) return `Chờ ${hours} giờ ${mins} phút`
  return `Chờ ${mins} phút`
}

/** Chờ quá 4 giờ được tô đậm để nhân viên ưu tiên (board MH-12). */
export const WAITING_ALERT_MINUTES = 240

export function waitingMinutes(createdAt: string, now = Date.now()) {
  return Math.max(0, Math.floor((now - Date.parse(createdAt)) / 60_000))
}
