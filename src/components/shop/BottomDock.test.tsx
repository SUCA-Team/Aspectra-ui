/** Khung đáy màn hình: thanh điều hướng điện thoại (A7), thanh mua dính đáy (A3). */
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cartApi } from '@/api'
import { ACCOUNTS, loginAs, PRODUCTS } from '@/test/helpers'
import { renderAt, text, view, waitFor } from '@/test/render-app'

const nav = () => view().querySelector<HTMLElement>('nav[aria-label="Điều hướng nhanh"]')
const item = (label: string) =>
  [...nav()!.querySelectorAll<HTMLElement>('a, button')].find((e) =>
    e.textContent!.startsWith(label),
  )!

/** Giả vị trí của mọi phần tử rồi báo đã cuộn. */
async function scrollSo(bottom: number) {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    ...new DOMRect(0, bottom - 56, 300, 56),
    top: bottom - 56,
    bottom,
    width: 300,
    height: 56,
  } as DOMRect)
  await act(async () => {
    window.dispatchEvent(new Event('scroll'))
    await new Promise((r) => setTimeout(r, 50))
  })
}
afterEach(() => vi.restoreAllMocks())

describe('Thanh điều hướng điện thoại', () => {
  it('khách: năm mục, Tài khoản dẫn tới đăng nhập; Danh mục mở menu danh mục', async () => {
    await renderAt('/')
    await waitFor(() => !!nav())
    expect([...nav()!.querySelectorAll('a, button')].map((e) => e.textContent)).toEqual([
      'Trang chủ',
      'Danh mục',
      'Gợi ý',
      'Giỏ hàng',
      'Tài khoản',
    ])
    expect(item('Tài khoản').getAttribute('href')).toBe('/login')
    await act(async () => item('Danh mục').click())
    await waitFor(() => !!view().querySelector('nav[aria-label="Danh mục sản phẩm"]'))
  })

  it('người mua: số trong giỏ, Tài khoản là đơn hàng; trang đặt hàng không có thanh', async () => {
    await loginAs(ACCOUNTS.buyer)
    await cartApi.add({ product_id: PRODUCTS.A51, quantity: 2 })
    await renderAt('/')
    await waitFor(() => item('Giỏ hàng').textContent === 'Giỏ hàng2, 2 sản phẩm')
    expect(item('Tài khoản').getAttribute('href')).toBe('/account/orders')
    await renderAt('/checkout')
    await waitFor(() => text().includes('Thông tin đặt hàng'))
    expect(nav()).toBeNull()
  })
})

describe('Thanh mua dính đáy', () => {
  const bar = () => [...view().querySelectorAll('button')].find((b) => b.textContent === 'Mua ngay')

  it('chỉ hiện khi đã cuộn qua hai nút mua; mua đúng số lượng đã chọn', async () => {
    await loginAs(ACCOUNTS.buyer)
    const router = await renderAt(`/products/${PRODUCTS.A51}`)
    await waitFor(() => text().includes('MUA NGAY'))
    await scrollSo(900) // còn ở dưới màn hình
    expect(bar()).toBeUndefined()
    await act(async () => view().querySelector<HTMLButtonElement>('[aria-label="Tăng"]')!.click())
    await scrollSo(-300) // nhảy thẳng qua, không đi ngang màn hình
    expect(bar()).toBeDefined()
    expect(text()).toContain('15.980.000 ₫')
    await act(async () => bar()!.click())
    await waitFor(() => router.state.location.search === `?buy=${PRODUCTS.A51}:2`)
  })

  it('nhân viên và máy hết hàng không có thanh mua', async () => {
    await renderAt(`/products/${PRODUCTS.MAX_20}`)
    await waitFor(() => text().includes('Tạm hết hàng.'))
    await scrollSo(-300)
    expect(bar()).toBeUndefined()
  })
})
