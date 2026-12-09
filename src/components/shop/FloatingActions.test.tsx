/** Nút Liên hệ và Lên đầu ở góc phải dưới khu mua sắm. */
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ACCOUNTS, loginAs } from '@/test/helpers'
import { clickByText, hasScreen, renderAt, view, waitFor } from '@/test/render-app'

const contact = () => view().querySelector<HTMLButtonElement>('button[aria-label="Liên hệ"]')
const top = () => view().querySelector<HTMLButtonElement>('button[aria-label="Lên đầu trang"]')
const panel = () => view().querySelector<HTMLElement>('section[aria-label="Liên hệ và hỗ trợ"]')
const scrollTo = (y: number) =>
  act(async () => {
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
    window.dispatchEvent(new Event('scroll'))
  })

afterEach(() => {
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
  vi.restoreAllMocks()
})

describe('Nút nổi khu mua sắm', () => {
  it('Lên đầu chỉ hiện khi đã cuộn xuống; bấm thì cuộn về đầu trang', async () => {
    await renderAt('/')
    await waitFor(() => !!contact())
    expect(top()).toBeNull()
    await scrollTo(900)
    expect(top()).not.toBeNull()
    const spy = vi.spyOn(window, 'scrollTo')
    await act(async () => top()!.click())
    expect(spy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    await act(async () => contact()!.click())
    expect(top()).toBeNull()
    await act(async () => contact()!.click())
    expect(top()).not.toBeNull()
    await scrollTo(0)
    expect(top()).toBeNull()
  })

  it('Liên hệ mở khung hỗ trợ; số mô phỏng chỉ hiện chữ; Esc đóng và trả tiêu điểm; chọn mục thì sang trang và đóng', async () => {
    const router = await renderAt('/')
    await waitFor(() => !!contact())
    await act(async () => contact()!.click())
    expect(contact()!.getAttribute('aria-expanded')).toBe('true')
    expect(panel()!.textContent).toContain('1800 0000')
    expect(panel()!.textContent).toContain('0900 000 000')
    // Số mô phỏng: không có liên kết gọi hay mở Zalo.
    expect(panel()!.querySelector('a[href^="tel:"], a[href*="zalo"]')).toBeNull()
    expect(panel()!.querySelector('a[href="/contact"]')!.textContent).toContain('hotro@aspectra.test')
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(contact())

    await act(async () => contact()!.click())
    await clickByText('Hướng dẫn mua hàng', 'section[aria-label="Liên hệ và hỗ trợ"] a')
    await waitFor(() => router.state.location.pathname === '/terms')
    expect(router.state.location.hash).toBe('#mua-hang')
    expect(panel()).toBeNull()
  })

  it('khu nhân viên không có', async () => {
    await loginAs(ACCOUNTS.cs)
    await renderAt('/cs/reviews')
    await waitFor(() => hasScreen('MH-18'))
    expect(contact()).toBeNull()
  })
})
