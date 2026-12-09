/** Phase B — sau khi mua: MH-10 đơn hàng của tôi (UC27), MH-11 viết đánh giá (UC10, UC-A1). */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { cartApi, createIdempotencyKey, ordersApi, salesApi, type CreateOrderRequest } from '@/api'
import { ACCOUNTS, loginAs, PRODUCTS, SHIPPING } from '@/test/helpers'
import { clickByText, renderAt, text, typeInto, view, waitFor } from '@/test/render-app'

const A51 = PRODUCTS.A51

async function placeOrder(method: CreateOrderRequest['payment_method'] = 'cod') {
  await loginAs(ACCOUNTS.buyer)
  await cartApi.add({ product_id: A51, quantity: 1 })
  return ordersApi.create({ ...SHIPPING, payment_method: method }, createIdempotencyKey())
}

async function advance(orderId: number, steps: ('confirmed' | 'shipping' | 'delivered')[]) {
  await loginAs(ACCOUNTS.sales)
  for (const to of steps) await salesApi.updateStatus(orderId, { to_status: to })
  await loginAs(ACCOUNTS.buyer)
}

const button = (label: string) =>
  [...view().querySelectorAll('button')].find((b) => b.textContent?.trim() === label)!

describe('MH-10 Đơn hàng của tôi', () => {
  it('danh sách → chi tiết; hủy đơn bắt buộc lý do, có bước xác nhận; đơn đã hủy hiện lý do', async () => {
    const order = await placeOrder()
    const router = await renderAt('/account/orders')
    await waitFor(() => text().includes(order.code))
    await clickByText(new RegExp(`^${order.code}`), 'a')
    await waitFor(() => router.state.location.pathname === `/account/orders/${order.id}`)
    await waitFor(() => !!view().querySelector('[aria-label="Lịch sử trạng thái"]'))
    expect(text()).toContain('Nguyễn Văn Minh · 0901234567')

    await clickByText('Hủy đơn')
    await waitFor(() => !!view().querySelector('[role=alertdialog]'))
    await clickByText('Xác nhận hủy')
    expect(text()).toContain('Vui lòng chọn hoặc nhập lý do hủy.')
    const reason = [
      ...view().querySelectorAll<HTMLInputElement>('[role=alertdialog] input[type=radio]'),
    ][0]!
    await act(async () => reason.click())
    await clickByText('Xác nhận hủy')
    await waitFor(() => text().includes('Lý do: Đổi ý, không muốn mua nữa.'))
    expect(text()).toContain('Sản phẩm đã được trả lại kho.')
    expect([...view().querySelectorAll('button')].some((b) => b.textContent === 'Hủy đơn')).toBe(
      false,
    )
  })

  it('nhân viên vừa xác nhận đơn → bấm hủy bị từ chối (409), tải lại trạng thái mới', async () => {
    const order = await placeOrder()
    await renderAt(`/account/orders/${order.id}`)
    await waitFor(() => text().includes('Hủy đơn'))
    // Trong lúc người mua đang xem, nhân viên xác nhận đơn.
    const { http } = await import('@/api/client')
    const sales = await (
      await import('@/api')
    ).authApi.login({
      email: ACCOUNTS.sales,
      password: 'matkhau123',
    })
    await http.patch(
      `/admin/orders/${order.id}/status`,
      { to_status: 'confirmed' },
      { headers: { Authorization: `Bearer ${sales.access_token}` } },
    )
    await clickByText('Hủy đơn')
    await act(async () =>
      view().querySelector<HTMLInputElement>('[role=alertdialog] input[type=radio]')!.click(),
    )
    await clickByText('Xác nhận hủy')
    await waitFor(() => text().includes(`Không thể hủy đơn ${order.code}`))
    await waitFor(() => text().includes('Đơn đã được xác nhận và đang chuẩn bị giao'))
  })

  it('lọc theo trạng thái giữ trên URL; có đủ tab chờ thanh toán và đã xác nhận', async () => {
    const order = await placeOrder('mock_online')
    const router = await renderAt('/account/orders')
    await waitFor(() => text().includes(order.code))
    expect(text()).toContain('Chờ thanh toán')
    expect(text()).toContain('Đã xác nhận')
    await clickByText('Đã hủy', '[role=tab]')
    await waitFor(() => router.state.location.search === '?status=cancelled')
    await waitFor(() => text().includes('Không có đơn nào ở trạng thái này.'))
  })

  it('đơn chờ thanh toán có nút "Thanh toán ngay" mở lại trang thanh toán (UC26 luồng 7b)', async () => {
    const order = await placeOrder('mock_online')
    await renderAt(`/account/orders/${order.id}`)
    await waitFor(() => text().includes('Thanh toán ngay'))
    const link = [...view().querySelectorAll('a')].find((a) => a.textContent === 'Thanh toán ngay')!
    expect(link.getAttribute('href')).toBe(order.redirect_url)
  })
})

describe('MH-11 Viết đánh giá', () => {
  it('đơn đã giao → viết đánh giá → sửa, thêm khía cạnh → xác nhận → hoàn tất; dòng đơn chuyển "Đã đánh giá"', async () => {
    const order = await placeOrder()
    await advance(order.id, ['confirmed', 'shipping', 'delivered'])
    const router = await renderAt(`/account/orders/${order.id}`)
    await waitFor(() => text().includes('Viết đánh giá'))
    await clickByText('Viết đánh giá', 'a')
    await waitFor(() => router.state.location.pathname.endsWith('/review'))
    await waitFor(() => text().includes('Đánh giá Samsung Galaxy A51'))

    await clickByText('Gửi đánh giá')
    expect(text()).toContain('Chọn số sao cho sản phẩm.')
    await act(async () => view().querySelector<HTMLButtonElement>('[aria-label="3 sao"]')!.click())
    await clickByText('Hiệu năng')
    const textarea = view().querySelector<HTMLTextAreaElement>('#review-content')!
    expect(textarea.value).toBe('Hiệu năng: ')
    await typeInto(textarea, 'Hiệu năng: chơi game hay bị giật lag.')
    expect(button('✓ Hiệu năng')).toBeTruthy()
    await clickByText('Gửi đánh giá')

    await waitFor(() => text().includes('Aspectra hiểu đánh giá của bạn như sau'))
    expect(text()).toContain('✓ Đã đăng')
    const perf = view().querySelector('[aria-label="Cảm nhận về Hiệu năng"]')!
    expect(perf.closest('li')!.textContent).toContain('Hệ thống nhận ra')
    await act(async () =>
      [...perf.querySelectorAll('button')].find((b) => b.textContent === 'Trung tính')!.click(),
    )
    expect(perf.closest('li')!.textContent).toContain('Bạn đã sửa · hệ thống đoán Chê')

    await clickByText('+ Pin')
    expect(text()).toContain('Chọn Khen, Trung tính hoặc Chê cho khía cạnh bạn vừa thêm.')
    expect(button('Xác nhận').disabled).toBe(true)
    const pin = view().querySelector('[aria-label="Cảm nhận về Pin"]')!
    await act(async () =>
      [...pin.querySelectorAll('button')].find((b) => b.textContent === 'Khen')!.click(),
    )
    await clickByText('Xác nhận')
    await waitFor(() => text().includes('Cảm ơn bạn đã đánh giá!'))
    expect(text()).toContain('○ Hiệu năng: Trung tính')
    expect(text()).toContain('+ Pin: Khen')

    await clickByText('Về đơn hàng', 'a')
    await waitFor(() => text().includes('✓ Đã đánh giá'))
  })

  it('đánh giá chỉ có câu chung chung → "Chưa nhận ra khía cạnh cụ thể"; Bỏ qua vẫn hoàn tất', async () => {
    const order = await placeOrder()
    await advance(order.id, ['confirmed', 'shipping', 'delivered'])
    const detail = await ordersApi.getMine(order.id)
    await renderAt(`/account/order-items/${detail.items[0]!.id}/review?order=${order.id}`)
    await waitFor(() => !!view().querySelector('#review-content'))
    await act(async () => view().querySelector<HTMLButtonElement>('[aria-label="5 sao"]')!.click())
    await typeInto(view().querySelector('#review-content')!, 'Mua lần thứ hai rồi, sẽ ủng hộ tiếp.')
    await clickByText('Gửi đánh giá')
    await waitFor(() => text().includes('Chưa nhận ra khía cạnh cụ thể'))
    await clickByText('Bỏ qua')
    await waitFor(() => text().includes('Cảm ơn bạn đã đánh giá!'))
  })
})
