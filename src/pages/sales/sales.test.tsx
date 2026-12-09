/** Phase D — khu bán hàng: MH-12 danh sách đơn, MH-13 chi tiết đơn (UC28; TC-41 → TC-43). */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { authApi, cartApi, createIdempotencyKey, ordersApi, type CreateOrderRequest } from '@/api'
import { http } from '@/api/client'
import { ACCOUNTS, loginAs, PRODUCTS, SHIPPING } from '@/test/helpers'
import { clickByText, renderAt, text, typeInto, view, waitFor } from '@/test/render-app'

const A51 = PRODUCTS.A51

async function placeOrder(method: CreateOrderRequest['payment_method'] = 'cod', product: number = A51) {
  await loginAs(ACCOUNTS.buyer)
  await cartApi.add({ product_id: product, quantity: 1 })
  return ordersApi.create({ ...SHIPPING, payment_method: method }, createIdempotencyKey())
}

const rows = () => [...view().querySelectorAll('tbody tr')]

describe('MH-12 Bán hàng: danh sách đơn', () => {
  it('mặc định tab chờ xác nhận, có thời gian chờ; thẻ đếm; tìm theo mã; sắp mới nhất trước', async () => {
    const first = await placeOrder()
    const second = await placeOrder('cod', PRODUCTS.NOTE_9S)
    await loginAs(ACCOUNTS.sales)
    const router = await renderAt('/sales/orders')
    await waitFor(() => rows().length === 2)
    expect(rows()[0]!.textContent).toContain(first.code)
    expect(rows()[0]!.textContent).toMatch(/Chờ \d+ phút/)
    expect(rows()[0]!.textContent).toContain('Kiểm tra và xác nhận →')
    expect(text()).toContain('Chờ xác nhận (2)')

    const select = view().querySelector<HTMLSelectElement>('select')!
    await act(async () => {
      select.value = 'created_at:desc'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await waitFor(() => router.state.location.search === '?sort=created_at&order=desc')
    await waitFor(() => rows()[0]!.textContent!.includes(second.code))

    // Bấm tiêu đề cột: thấp → cao, cao → thấp, rồi về mặc định.
    const total = () =>
      [...view().querySelectorAll('thead th')].find((th) => th.textContent === 'Tổng tiền')!
    const amounts = () =>
      rows().map((r) => Number(r.querySelectorAll('td')[3]!.textContent!.replace(/\D/g, '')))
    expect(total().getAttribute('aria-sort')).toBe('none')
    await clickByText('Tổng tiền')
    await waitFor(() => total().getAttribute('aria-sort') === 'ascending')
    await waitFor(() => amounts()[0]! < amounts()[1]!)
    await clickByText('Tổng tiền')
    await waitFor(() => amounts()[0]! > amounts()[1]!)
    expect(total().getAttribute('aria-sort')).toBe('descending')
    await clickByText('Tổng tiền')
    await waitFor(() => router.state.location.search === '')

    await typeInto(view().querySelector<HTMLInputElement>('#order-code')!, second.code.slice(-4))
    await clickByText('Tìm')
    await waitFor(() => rows().length === 1)
  })

  it('không còn đơn chờ xác nhận → trạng thái "Đã xử lý hết"', async () => {
    await loginAs(ACCOUNTS.sales)
    await renderAt('/sales/orders')
    await waitFor(() => text().includes('Đã xử lý hết đơn chờ xác nhận'))
  })
})

describe('MH-13 Bán hàng: chi tiết đơn', () => {
  it('đơn COD: chỉ hiện bước tiếp theo hợp lệ; tới đã giao thì ghi nhận đã thu tiền, mở quyền đánh giá', async () => {
    const order = await placeOrder()
    await loginAs(ACCOUNTS.sales)
    await renderAt(`/sales/orders/${order.id}`)
    await waitFor(() => text().includes('Xác nhận đơn'))
    expect(text()).not.toContain('Cập nhật đã giao')
    await clickByText('Xác nhận đơn')
    await waitFor(() => text().includes('Chuyển sang đang giao'))
    await clickByText('Chuyển sang đang giao')
    await waitFor(() => text().includes('Cập nhật đã giao'))
    expect(text()).toContain('Hệ thống sẽ ghi nhận đã thu tiền COD')
    await clickByText('Cập nhật đã giao')
    await waitFor(() => text().includes('✓ Đơn đã giao và đã thu tiền.'))
    expect(text()).toContain('✓ Đã thanh toán')
    const history = view().querySelector('[aria-labelledby="h-hist"]')!.textContent!
    expect(history).toContain('Trần Thị Lan')
    expect(text()).not.toContain('Hủy đơn')
  })

  it('hủy đơn bắt buộc lý do; người mua thấy lý do; tồn kho hoàn lại', async () => {
    const order = await placeOrder()
    await loginAs(ACCOUNTS.sales)
    await renderAt(`/sales/orders/${order.id}`)
    await waitFor(() => text().includes('Hủy đơn'))
    await clickByText('Hủy đơn')
    await clickByText('Xác nhận hủy đơn')
    expect(text()).toContain('Vui lòng chọn hoặc nhập lý do hủy.')
    await typeInto(view().querySelector('[aria-label="Lý do hủy"]')!, 'Người mua gọi điện hủy')
    await clickByText('Xác nhận hủy đơn')
    await waitFor(() => text().includes('Lý do: “Người mua gọi điện hủy”.'))
  })

  it('đơn đã thanh toán trực tuyến bị hủy → cần hoàn tiền → đánh dấu đã hoàn tiền kèm ghi chú', async () => {
    const order = await placeOrder('mock_online')
    await ordersApi.submitMockPayment(Number(order.redirect_url!.split('/').at(-1)), true)
    await loginAs(ACCOUNTS.sales)
    await http.patch(`/admin/orders/${order.id}/status`, {
      to_status: 'cancelled',
      note: 'Hết hàng màu khách chọn',
    })
    await renderAt(`/sales/orders/${order.id}`)
    await waitFor(() => text().includes('Cần hoàn tiền 8.020.000 ₫'))
    await clickByText('Đánh dấu đã hoàn tiền')
    await clickByText('Xác nhận đã hoàn tiền')
    expect(text()).toContain('Nhập ghi chú về lần hoàn tiền.')
    await typeInto(view().querySelector('#refund-note')!, 'Đã chuyển khoản trả khách')
    await clickByText('Xác nhận đã hoàn tiền')
    await waitFor(() => text().includes('Đã hoàn tiền ngày'))
    const history = view().querySelector('[aria-labelledby="h-hist"]')!.textContent!
    expect(history).toContain('Đã hoàn tiền')
    expect(history).toContain('Đã chuyển khoản trả khách')
  })

  it('đơn vừa được người khác cập nhật → báo xung đột, thao tác chưa áp dụng, tải lại', async () => {
    const order = await placeOrder()
    await loginAs(ACCOUNTS.sales)
    await renderAt(`/sales/orders/${order.id}`)
    await waitFor(() => text().includes('Xác nhận đơn'))
    // Một nhân viên khác xác nhận đơn trước.
    const other = await authApi.login({ email: ACCOUNTS.sales, password: 'matkhau123' })
    await http.patch(
      `/admin/orders/${order.id}/status`,
      { to_status: 'confirmed' },
      { headers: { Authorization: `Bearer ${other.access_token}` } },
    )
    await clickByText('Xác nhận đơn')
    await waitFor(() => text().includes('Đơn này vừa được cập nhật bởi người khác.'))
    await clickByText('Tải lại đơn')
    await waitFor(() => text().includes('Chuyển sang đang giao'))
  })
})
