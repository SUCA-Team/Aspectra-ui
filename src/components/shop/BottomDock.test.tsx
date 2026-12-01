/** Khung đáy màn hình: thanh điều hướng điện thoại (A7), thanh mua dính đáy (A3). */
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cartApi } from '@/api'
import { ACCOUNTS, loginAs } from '@/test/helpers'
import { renderAt, text, view, waitFor } from '@/test/render-app'

const nav = () => view().querySelector<HTMLElement>('nav[aria-label="Điều hướng nhanh"]')
const item = (label: string) =>
  [...nav()!.querySelectorAll<HTMLElement>('a, button')].find((e) =>
    e.textContent!.startsWith(label),
  )!

/** Trình theo dõi giả: test tự báo phần tử đã ra khỏi màn hình. */
function stubObserver() {
  const callbacks: ((top: number, visible: boolean) => void)[] = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (e: unknown[]) => void) {
        callbacks.push((top, visible) =>
          cb([{ isIntersecting: visible, boundingClientRect: { top } }]),
        )
      }
      observe() {}
      disconnect() {}
    },
  )
  return (top: number, visible: boolean) =>
    act(async () => callbacks.forEach((cb) => cb(top, visible)))
}
afterEach(() => vi.unstubAllGlobals())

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
    await cartApi.add({ product_id: 12, quantity: 2 })
    await renderAt('/')
    await waitFor(() => item('Giỏ hàng').textContent === 'Giỏ hàng2')
    expect(item('Tài khoản').getAttribute('href')).toBe('/account/orders')
    await renderAt('/checkout')
    await waitFor(() => text().includes('Thông tin đặt hàng'))
    expect(nav()).toBeNull()
  })
})

describe('Thanh mua dính đáy', () => {
  const bar = () => [...view().querySelectorAll('button')].find((b) => b.textContent === 'Mua ngay')

  it('chỉ hiện khi đã cuộn qua hai nút mua; mua đúng số lượng đã chọn', async () => {
    const report = stubObserver()
    await loginAs(ACCOUNTS.buyer)
    const router = await renderAt('/products/12')
    await waitFor(() => text().includes('MUA NGAY'))
    await report(500, false) // còn ở dưới màn hình
    expect(bar()).toBeUndefined()
    await act(async () => view().querySelector<HTMLButtonElement>('[aria-label="Tăng"]')!.click())
    await report(-300, false)
    expect(bar()).toBeDefined()
    expect(text()).toContain('12.580.000 ₫')
    await act(async () => bar()!.click())
    await waitFor(() => router.state.location.search === '?buy=12:2')
  })

  it('nhân viên và máy hết hàng không có thanh mua', async () => {
    const report = stubObserver()
    await renderAt('/products/20')
    await waitFor(() => text().includes('Tạm hết hàng.'))
    await report(-300, false)
    expect(bar()).toBeUndefined()
  })
})
