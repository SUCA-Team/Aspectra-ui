/** Phase C — MH-03 gợi ý theo khía cạnh (UC04), MH-04 phân tích tức thời (UC06). */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { analyzeApi } from '@/api'
import { clickByText, renderAt, text, typeInto, view, waitFor } from '@/test/render-app'

const cards = () => [...view().querySelectorAll('article.rc')]

describe('MH-03 Gợi ý theo khía cạnh', () => {
  it('chưa chọn khía cạnh → nhắc chọn; chọn Pin → xếp hạng kèm điểm, % khen và số lượt nhắc', async () => {
    const router = await renderAt('/recommend')
    await waitFor(() => text().includes('Hãy chọn ít nhất một khía cạnh'))
    await clickByText('Pin')
    await waitFor(() => router.state.location.search === '?aspects=BATTERY')
    await waitFor(() => cards().length > 0)
    expect(cards()).toHaveLength(5)
    expect(cards()[0]!.textContent).toContain('#1')
    expect(cards()[0]!.textContent).toMatch(/\d+ điểm · \d+% khen · \d+ lượt/)
    expect(cards()[0]!.textContent).toContain('Điểm phù hợp')
    expect(text()).toContain('Xếp hạng theo Pin')

    await clickByText('Giá cả')
    await waitFor(() => router.state.location.search === '?aspects=BATTERY%2CPRICE')
    await waitFor(() => text().includes('Xếp hạng theo Pin, Giá cả'))
  })

  it('sản phẩm mới chưa đủ dữ liệu nằm ở khu riêng, không xếp hạng chung', async () => {
    await renderAt('/recommend?aspects=CAMERA')
    await waitFor(() => text().includes('Máy mới, chưa đủ dữ liệu để xếp hạng'))
    const fresh = view().querySelector('h2.h3')!.parentElement!
    expect(fresh.textContent).toContain('Samsung Galaxy A31')
    expect(cards().some((c) => c.textContent!.includes('Galaxy A31'))).toBe(false)
  })

  it('khoảng giá "Dưới 4 triệu" giữ trên URL; khoảng giá không có máy → gợi ý bỏ giới hạn', async () => {
    const router = await renderAt('/recommend?aspects=BATTERY')
    await waitFor(() => cards().length > 0)
    await clickByText('Dưới 4 triệu')
    await waitFor(() => router.state.location.search.includes('max=3999999'))
    await waitFor(() =>
      cards().every((c) => {
        const price = Number(c.querySelector('.price')!.textContent!.replace(/\D/g, ''))
        return price < 4_000_000
      }),
    )

    const max = view().querySelector<HTMLInputElement>('[aria-label="Giá đến"]')!
    await typeInto(max, '1.000.000')
    await act(async () => max.dispatchEvent(new FocusEvent('focusout', { bubbles: true })))
    await waitFor(() => text().includes('Không có máy nào trong khoảng giá này'))
    await clickByText('Bỏ giới hạn giá')
    await waitFor(() => router.state.location.search === '?aspects=BATTERY')
  })

  it('khách bấm Thêm vào giỏ → đăng nhập rồi quay lại trang gợi ý', async () => {
    const router = await renderAt('/recommend?aspects=BATTERY')
    await waitFor(() => cards().length > 0)
    await act(async () =>
      cards()[0]!.querySelector<HTMLButtonElement>('button[aria-label^="Thêm"]')!.click(),
    )
    await waitFor(() => router.state.location.pathname === '/login')
    expect(router.state.location.search).toBe(
      `?next=${encodeURIComponent('/recommend?aspects=BATTERY')}`,
    )
  })
})

describe('MH-04 Phân tích tức thời', () => {
  const textarea = () => view().querySelector<HTMLTextAreaElement>('#analyze-text')!

  it('văn bản rỗng → báo lỗi tại ô nhập, không gọi mô hình', async () => {
    await renderAt('/analyze')
    await waitFor(() => !!textarea())
    await clickByText('Phân tích →')
    expect(text()).toContain('! Hãy nhập từ 1 đến 1.000 ký tự.')
    expect(text()).toContain('Kết quả phân tích sẽ hiện ở đây.')
  })

  it('văn bản mẫu → từng khía cạnh với cực và độ tin cậy, khía cạnh không được nhắc', async () => {
    await renderAt('/analyze')
    await waitFor(() => !!textarea())
    await clickByText('Khen camera, chê pin')
    expect(textarea().value).toContain('Camera chụp rất nét')
    await clickByText('Phân tích →')
    await waitFor(() => /Nhận ra \d khía cạnh/.test(text()))
    const items = [...view().querySelectorAll('[aria-label="Kết quả phân tích"] li')]
    expect(items.find((li) => li.textContent!.startsWith('Camera'))!.textContent).toContain(
      '+ Khen',
    )
    expect(items.find((li) => li.textContent!.startsWith('Pin'))!.textContent).toContain('− Chê')
    expect(text()).toContain('Không được nhắc tới')
    expect(text()).toContain('Văn bản bạn nhập không được lưu.')
  })

  it('nhãn dưới ngưỡng τ hiện "Chưa chắc chắn"; câu không có khía cạnh → thông báo riêng', async () => {
    await renderAt('/analyze')
    await waitFor(() => !!textarea())
    await typeInto(textarea(), 'Giá này cũng tạm chấp nhận được.')
    await clickByText('Phân tích →')
    await waitFor(() => text().includes('Chưa chắc chắn'))

    await clickByText('Không có khía cạnh')
    await clickByText('Phân tích →')
    await waitFor(() => text().includes('Không tìm thấy khía cạnh nào'))
  })

  it('vượt 10 lượt mỗi phút → đếm ngược theo Retry-After, khóa nút', async () => {
    for (let i = 0; i < 10; i++) await analyzeApi.analyze({ text: 'Pin tốt.' })
    await renderAt('/analyze')
    await waitFor(() => !!textarea())
    await typeInto(textarea(), 'Pin tốt.')
    await clickByText('Phân tích →')
    await waitFor(() => text().includes('Bạn đã phân tích 10 lần trong một phút'))
    const btn = [...view().querySelectorAll('button')].find((b) =>
      b.textContent!.startsWith('Phân tích ('),
    )!
    expect(btn.disabled).toBe(true)
    expect(btn.textContent).toMatch(/Phân tích \(\d+ giây\)/)
  })
})
