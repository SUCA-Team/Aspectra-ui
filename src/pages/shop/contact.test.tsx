/** MH-26 Liên hệ: kênh liên hệ, chân trang; biểu mẫu gửi email là Giai đoạn 2 (BS-47, BE-26). */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { contactApi } from '@/api'
import { PHASE2 } from '@/config/features'
import { ACCOUNTS, expectApiError, loginAs } from '@/test/helpers'
import { clickByText, renderAt, text, typeInto, view, waitFor } from '@/test/render-app'

const byLabel = (label: string) => {
  const el = [...view().querySelectorAll('label')].find((l) => l.textContent!.startsWith(label))!
  return view().querySelector<HTMLInputElement>(`#${CSS.escape(el.htmlFor)}`)!
}
const MESSAGE = {
  full_name: 'Minh',
  email: 'minh@example.com',
  topic: 'product' as const,
  content: 'Cho hỏi máy này còn màu đen không?',
}

describe('Trang liên hệ', () => {
  it('Giai đoạn 1: chỉ hiện hotline, Zalo, email, không có biểu mẫu gửi email', async () => {
    await renderAt('/contact')
    await waitFor(() => text().includes('Gọi hoặc nhắn trực tiếp'))
    expect(PHASE2.contactForm).toBe(false)
    expect(text()).not.toContain('Gửi email')
    // Ô tìm kiếm ở thanh đầu trang cũng là một form (role="search").
    expect(view().querySelector('form:not([role="search"])')).toBeNull()
  })

  it.runIf(PHASE2.contactForm)('khách gửi email: thiếu thông tin báo tại ô; đủ thì báo đã gửi và cho gửi tiếp', async () => {
    await renderAt('/contact')
    await waitFor(() => text().includes('Gửi email cho cửa hàng'))
    await clickByText('Gửi email', 'button[type=submit]')
    await waitFor(() => text().includes('Vui lòng nhập họ và tên'))
    expect(text()).toContain('Nội dung cần ít nhất 10 ký tự')
    await typeInto(byLabel('Họ và tên'), MESSAGE.full_name)
    await typeInto(byLabel('Email của bạn'), MESSAGE.email)
    await typeInto(byLabel('Nội dung'), MESSAGE.content)
    await clickByText('Gửi email', 'button[type=submit]')
    await waitFor(() => text().includes('Đã gửi email'))
    expect(text()).toContain('minh@example.com')
    await clickByText('Gửi email khác')
    expect(byLabel('Họ và tên').value).toBe('Minh')
    expect(byLabel('Nội dung').value).toBe('')
  })

  it.runIf(PHASE2.contactForm)('đã đăng nhập thì điền sẵn họ tên, email; đi từ đơn hàng thì có mã đơn và chủ đề', async () => {
    await loginAs(ACCOUNTS.buyer)
    await renderAt('/contact?order=AS-261130-0001')
    await waitFor(() => byLabel('Email của bạn').value === ACCOUNTS.buyer)
    expect(byLabel('Họ và tên').value).toBe('Nguyễn Văn Minh')
    expect(byLabel('Mã đơn hàng').value).toBe('AS-261130-0001')
    expect(byLabel('Chủ đề').value).toBe('order')
  })

  it('có hotline, Zalo, email ở trang và ở chân trang; số mô phỏng không bấm gọi được', async () => {
    await renderAt('/contact')
    await waitFor(() => text().includes('Gọi hoặc nhắn trực tiếp'))
    const aside = view().querySelector('[aria-label="Kênh liên hệ"]')!
    for (const value of ['1800 0000', '0900 000 000', 'hotro@aspectra.test'])
      expect(aside.textContent).toContain(value)
    const footer = view().querySelector('footer')!
    expect(footer.textContent).toContain('1800 0000')
    expect(footer.textContent).toContain('0900 000 000')
    expect(view().querySelector('a[href^="tel:"], a[href*="zalo"]')).toBeNull()
    expect(footer.querySelector('a[href="/contact"]')).not.toBeNull()
  })

  // Hợp đồng POST /contact giữ sẵn cho Giai đoạn 2 (BE-26).
  it('API: sai dữ liệu → 422 theo trường; gửi quá 5 lần một phút → 429', async () => {
    const error = await expectApiError(
      contactApi.send({ ...MESSAGE, email: 'abc', content: 'ngắn' }),
      422,
      'VALIDATION_ERROR',
    )
    expect(Object.keys(error.fieldErrors).sort()).toEqual(['content', 'email'])
    await act(async () => {
      for (let i = 0; i < 5; i++) await contactApi.send(MESSAGE)
    })
    await expectApiError(contactApi.send(MESSAGE), 429, 'TOO_MANY_REQUESTS')
  })
})
