/**
 * Phase A — luồng mua hàng qua giao diện: MH-05 đăng nhập/đăng ký → MH-06 giỏ hàng → MH-07 đặt
 * hàng → MH-08 thanh toán giả lập → MH-09 kết quả (UC07, UC08, UC24–UC26).
 */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { cartApi } from '@/api'
import { http } from '@/api/client'
import { ACCOUNTS, loginAs, PRODUCTS, SHIPPING } from '@/test/helpers'
import { clickByText, renderAt, text, typeInto, view, waitFor } from '@/test/render-app'

const A51 = PRODUCTS.A51
const NEO_3 = PRODUCTS.NEO_3 // tồn 1

const input = (selector: string) => view().querySelector<HTMLInputElement>(selector)!
const byLabel = (label: string) => {
  const el = [...view().querySelectorAll('label')].find((l) => l.textContent!.startsWith(label))
  if (!el) throw new Error(`Không có nhãn ${label}`)
  return view().querySelector<HTMLInputElement>(`#${CSS.escape(el.htmlFor)}`)!
}
const submit = async (label: string | RegExp) => clickByText(label, 'button')

/** Đặt sẵn giỏ cho người mua bằng API rồi mở trang. */
async function buyerWithCart(lines: [number, number][]) {
  await loginAs(ACCOUNTS.buyer)
  for (const [product_id, quantity] of lines) await cartApi.add({ product_id, quantity })
}

async function fillCheckout() {
  await typeInto(byLabel('Số điện thoại'), '0901 234 567')
  await typeInto(byLabel('Phường / Xã'), 'Phường Bến Thành')
  await typeInto(byLabel('Số nhà, tên đường'), '125 Lê Lợi')
}

describe('MH-05 Đăng nhập, đăng ký', () => {
  it('sai mật khẩu → một thông báo chung; đúng → quay lại ?next=', async () => {
    const router = await renderAt('/login?next=%2Fcart')
    await waitFor(() => text().includes('Chào mừng bạn quay lại.'))
    await typeInto(input('input[type=email]'), ACCOUNTS.buyer)
    await typeInto(input('input[type=password]'), 'sai-mat-khau')
    await submit('Đăng nhập →')
    await waitFor(() => text().includes('Email hoặc mật khẩu không đúng. Vui lòng thử lại.'))

    await typeInto(input('input[type=password]'), 'matkhau123')
    await submit('Đăng nhập →')
    await waitFor(() => router.state.location.pathname === '/cart')
  })

  it('nhân viên đăng nhập không có ?next= → về trang chính của vai trò', async () => {
    const router = await renderAt('/login')
    await waitFor(() => !!view().querySelector('input[type=email]'))
    await typeInto(input('input[type=email]'), ACCOUNTS.sales)
    await typeInto(input('input[type=password]'), 'matkhau123')
    await submit('Đăng nhập →')
    await waitFor(() => router.state.location.pathname === '/sales/orders')
  })

  it('đăng ký: kiểm tra phía client, email trùng báo ngay dưới ô email; hợp lệ → đăng nhập luôn', async () => {
    const router = await renderAt('/login')
    await waitFor(() => text().includes('Đăng ký ngay'))
    await clickByText('Đăng ký ngay', 'a')
    await waitFor(() => router.state.location.pathname === '/register')

    await typeInto(byLabel('Họ và tên'), 'Võ Thị Mai')
    await typeInto(byLabel('Email'), ACCOUNTS.buyer)
    await typeInto(byLabel('Mật khẩu'), '123')
    await submit('Tạo tài khoản →')
    await waitFor(() => text().includes('Mật khẩu cần tối thiểu 8 ký tự.'))

    await typeInto(byLabel('Mật khẩu'), 'matkhau-moi')
    await submit('Tạo tài khoản →')
    await waitFor(() => text().includes('Email đã được sử dụng'))
    expect(text()).toContain('Đăng nhập bằng email này?')

    await typeInto(byLabel('Email'), 'mai.vo@example.com')
    await submit('Tạo tài khoản →')
    await waitFor(() => router.state.location.pathname === '/')
  })
})

describe('MH-06 → MH-09 Luồng đặt hàng', () => {
  it('COD: giỏ hàng → đặt hàng (lỗi theo trường rồi sửa) → kết quả đặt hàng thành công', async () => {
    await buyerWithCart([[A51, 1]])
    const router = await renderAt('/cart')
    await waitFor(() => text().includes('Samsung Galaxy A51'))
    expect(text()).toContain('Giỏ hàng · 1 sản phẩm')
    await act(async () =>
      view()
        .querySelector<HTMLButtonElement>(
          '[aria-label="Số lượng Samsung Galaxy A51"] [aria-label="Tăng"]',
        )!
        .click(),
    )
    await waitFor(() => text().includes('Giỏ hàng · 2 sản phẩm'))
    await submit('Tiến hành đặt hàng')
    await waitFor(() => router.state.location.pathname === '/checkout')

    await waitFor(() => byLabel('Họ và tên').value === 'Nguyễn Văn Minh')
    await typeInto(byLabel('Số điện thoại'), '090123')
    await submit('Xác nhận đặt hàng')
    await waitFor(() => text().includes('Số điện thoại cần 10 chữ số, bắt đầu bằng 0.'))
    expect(text()).toMatch(/Kiểm tra lại \d thông tin được đánh dấu/)

    await fillCheckout()
    await submit('Xác nhận đặt hàng')
    await waitFor(() => router.state.location.pathname.startsWith('/checkout/result/'))
    await waitFor(() => text().includes('Đặt hàng thành công'))
    expect(text()).toContain('Chờ xác nhận')
    expect(text()).toContain('Thanh toán khi nhận hàng')
    expect(text()).toContain('16.010.000 ₫') // 2 × 7.990.000 + 30.000
  })

  it('trực tuyến: đặt hàng → trang thanh toán (không ghi giả lập) → xác nhận đã thanh toán', async () => {
    await buyerWithCart([[A51, 1]])
    const router = await renderAt('/checkout')
    await waitFor(() => text().includes('Thông tin đặt hàng'))
    await fillCheckout()
    await act(async () => input('input[value=mock_online]').click())
    await submit('Đặt hàng và thanh toán')
    await waitFor(() => router.state.location.pathname.startsWith('/payment/'))
    await waitFor(() => text().includes('Quét mã để thanh toán'))
    expect(text()).not.toMatch(/giả lập|mô phỏng/)
    expect(view().querySelector('[aria-label="Mã QR thanh toán"]')).not.toBeNull()
    expect(text()).toContain('8.020.000 ₫')

    await submit('Xác nhận đã thanh toán')
    await waitFor(() => text().includes('Đặt hàng thành công'))
    expect(text()).toContain('✓ Đã thanh toán')
  })

  it('trực tuyến thất bại → đơn hủy, hoàn kho; "Đặt lại đơn hàng" chỉ đặt lại đúng đơn đó, không kèm hàng trong giỏ', async () => {
    await buyerWithCart([[A51, 1]])
    const { data: order } = await http.post(
      '/orders',
      { ...SHIPPING, payment_method: 'mock_online' },
      { headers: { 'Idempotency-Key': 'fail-1' } },
    )
    const router = await renderAt(order.redirect_url)
    await waitFor(() => text().includes('Hủy giao dịch'))
    await submit('Hủy giao dịch')
    await waitFor(() => text().includes('Thanh toán không thành công'))
    expect(text()).toContain('Đã hủy')

    await cartApi.add({ product_id: PRODUCTS.NOTE_9S, quantity: 1 })
    await clickByText('Đặt lại đơn hàng', 'a')
    await waitFor(() => router.state.location.pathname === '/checkout')
    expect(router.state.location.search).toBe(`?buy=${A51}:1`)
    await waitFor(() => text().includes('Đơn hàng (1 sản phẩm)'))
  })

  it('mua ngay: đặt xong chỉ có sản phẩm đó trong đơn, giỏ hàng còn nguyên', async () => {
    await buyerWithCart([[7, 2]])
    const router = await renderAt(`/checkout?buy=${A51}:1`)
    await waitFor(() => text().includes('Thông tin đặt hàng'))
    expect(text()).toContain('Chọn sản phẩm')
    await fillCheckout()
    await submit('Xác nhận đặt hàng')
    await waitFor(() => router.state.location.pathname.startsWith('/checkout/result/'))
    await waitFor(() => text().includes('8.020.000 ₫')) // 7.990.000 + 30.000
    expect((await cartApi.get()).lines.map((l) => [l.product.id, l.quantity])).toEqual([[7, 2]])
  })

  it('mua ngay quá tồn kho → báo còn bao nhiêu, quay về trang sản phẩm; liên kết hỏng không đặt nhầm cả giỏ', async () => {
    await buyerWithCart([[A51, 1]])
    const router = await renderAt(`/checkout?buy=${NEO_3}:99`)
    await waitFor(() => text().includes('Không đặt được sản phẩm này'))
    expect(text()).toMatch(/Kestra Neo 3 chỉ còn \d+ sản phẩm/)
    await clickByText('Về trang sản phẩm', 'a')
    await waitFor(() => router.state.location.pathname === `/products/${NEO_3}`)

    await renderAt('/checkout?buy=abc')
    await waitFor(() => text().includes('Chưa chọn sản phẩm để đặt'))
  })

  it('mở lại trang thanh toán của đơn đã thanh toán → báo đã thanh toán, không cho thanh toán lại', async () => {
    await buyerWithCart([[A51, 1]])
    const { data: order } = await http.post(
      '/orders',
      { ...SHIPPING, payment_method: 'mock_online' },
      { headers: { 'Idempotency-Key': 'paid-1' } },
    )
    await http.post(`/mock-pay/${order.redirect_url.split('/').at(-1)}`, { success: true })
    await renderAt(order.redirect_url)
    await waitFor(() => text().includes('đã được thanh toán'))
    expect(text()).not.toContain('Xác nhận đã thanh toán')
  })

  it('đặt hàng đúng lúc người khác mua chiếc cuối → 409: báo chưa tạo đơn, về giỏ thấy dòng bị đánh dấu', async () => {
    await loginAs(ACCOUNTS.buyer2)
    await cartApi.add({ product_id: NEO_3, quantity: 1 })
    const tokenB = (await loginAs(ACCOUNTS.buyer2)).access_token
    await buyerWithCart([[NEO_3, 1]])
    const router = await renderAt('/checkout')
    await waitFor(() => text().includes('Thông tin đặt hàng'))
    await fillCheckout()

    // Người mua thứ hai đặt trước chiếc cuối cùng.
    await http.post(
      '/orders',
      { ...SHIPPING, payment_method: 'cod' },
      { headers: { Authorization: `Bearer ${tokenB}`, 'Idempotency-Key': 'race-b' } },
    )
    await submit('Xác nhận đặt hàng')
    await waitFor(() => text().includes('Đơn chưa được tạo và bạn chưa bị trừ tiền.'))
    expect(text()).toContain('Không thể đặt hàng')

    await submit('Về giỏ hàng để chỉnh sửa')
    await waitFor(() => router.state.location.pathname === '/cart')
    await waitFor(() => text().includes('Sản phẩm đã hết hàng. Xóa dòng này để tiếp tục đặt hàng.'))
    const proceed = [...view().querySelectorAll('button')].find(
      (b) => b.textContent === 'Tiến hành đặt hàng',
    )!
    expect(proceed.disabled).toBe(true)
  })

  it('giỏ trống → gợi ý tìm máy theo khía cạnh', async () => {
    await loginAs(ACCOUNTS.buyer)
    await renderAt('/cart')
    await waitFor(() => text().includes('Giỏ hàng trống'))
    expect(text()).toContain('Nhận gợi ý theo khía cạnh')
  })
})
