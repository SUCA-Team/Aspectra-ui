/** Phase C — MH-03 gợi ý theo khía cạnh (UC04), MH-04 phân tích tức thời (UC06). */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { analyzeApi } from '@/api'
import { ACCOUNTS, loginAs } from '@/test/helpers'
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

  it('vị trí thứ 5, 10, 15… dành cho máy chưa đủ dữ liệu, xen trong danh sách (UC04 bước 5)', async () => {
    await renderAt('/recommend?aspects=CAMERA&size=20')
    await waitFor(() => cards().length > 5)
    const thin = (c: Element) => !!c.querySelector('.tag.insufficient')
    // Không còn khối riêng ở cuối trang.
    expect(text()).not.toContain('Chưa đủ dữ liệu để xếp hạng')
    expect(cards().slice(0, 4).some(thin)).toBe(false)
    const fifth = cards()[4]!
    expect(thin(fifth)).toBe(true)
    expect(fifth.textContent).toContain('#5')
    expect(fifth.textContent).toContain('Chưa đủ dữ liệu')
    expect(fifth.querySelector('p')!.textContent).toMatch(
      /Chưa đủ dữ liệu ở camera \(\d+ lượt nhắc\)/,
    )
    // Máy chưa đủ dữ liệu không đứng ở vị trí khác 5, 10, 15… khi vẫn còn máy đủ dữ liệu xếp sau.
    const lastReady = cards().findLastIndex((c) => !thin(c))
    cards()
      .slice(0, lastReady)
      .forEach((c, i) => {
        if (thin(c)) expect((i + 1) % 5).toBe(0)
      })
    expect(text()).toMatch(/\d+ sản phẩm, trong đó \d+ máy chưa đủ dữ liệu/)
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
    await clickByText('Áp dụng khoảng giá')
    await waitFor(() => text().includes('Không có máy nào trong khoảng giá này'))
    await clickByText('Bỏ giới hạn giá')
    await waitFor(() => router.state.location.search === '?aspects=BATTERY')
  })

  it('câu giải thích: "Được xếp cao" chỉ ở nhóm đầu, hạng sau trung tính; nêu khía cạnh thiếu dữ liệu (6a)', async () => {
    const url = '/recommend?aspects=BATTERY,CAMERA,PRICE'
    await renderAt(url)
    await waitFor(() => cards().length > 0)
    const sentences = () => cards().map((c) => c.querySelector('p')!.textContent!)
    expect(
      sentences()
        .slice(0, 3)
        .every((t) => t.startsWith('Được xếp cao vì')),
    ).toBe(true)
    expect(
      sentences()
        .slice(3)
        .some((t) => t.includes('Được xếp cao')),
    ).toBe(false)

    // Q6, luồng 6a: máy có khía cạnh đã chọn dưới 8 lượt nhắc mang nhãn "Chưa đủ dữ liệu"; câu
    // giải thích nêu khía cạnh thiếu dữ liệu kèm số lượt nhắc, dòng khía cạnh không hiện tỉ lệ.
    const thinCards = cards().filter((c) => c.querySelector('.tag.insufficient'))
    expect(thinCards.length).toBeGreaterThan(0)
    for (const c of thinCards) {
      expect(c.querySelector('p')!.textContent).toMatch(/Chưa đủ dữ liệu ở .+\(\d+ lượt nhắc\)/)
      expect(c.textContent).toMatch(/Chưa đủ dữ liệu · \d+ lượt/)
    }
    for (const c of cards().filter((c) => !c.querySelector('.tag.insufficient'))) {
      expect(c.textContent).not.toMatch(/Chưa đủ dữ liệu/)
    }
  })

  it('ô khoảng giá: gõ thiếu số 0, giá từ lớn hơn giá đến → báo lỗi tại ô, không đổi tiêu chí', async () => {
    const router = await renderAt('/recommend?aspects=BATTERY&page=2')
    await waitFor(() => cards().length > 0)
    const input = (label: string) =>
      view().querySelector<HTMLInputElement>(`[aria-label="${label}"]`)!
    const before = router.state.location.search

    // Rời ô mà không sửa gì thì không về trang 1.
    await act(async () =>
      input('Giá từ').dispatchEvent(new FocusEvent('focusout', { bubbles: true })),
    )
    expect(router.state.location.search).toBe(before)

    await typeInto(input('Giá đến'), '7')
    await clickByText('Áp dụng khoảng giá')
    expect(text()).toContain('Nhập đủ số tiền, ví dụ 7.000.000 cho 7 triệu.')
    expect(input('Giá đến').getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(input('Giá đến'))

    await typeInto(input('Giá từ'), '9.000.000')
    await typeInto(input('Giá đến'), '4.000.000')
    await clickByText('Áp dụng khoảng giá')
    expect(text()).toContain('Giá từ đang lớn hơn giá đến.')
    expect(router.state.location.search).toBe(before)

    await typeInto(input('Giá từ'), '4.000.000')
    await typeInto(input('Giá đến'), '9.000.000')
    await clickByText('Áp dụng khoảng giá')
    await waitFor(() => router.state.location.search === '?aspects=BATTERY&min=4000000&max=9000000')
    expect(text()).not.toContain('Giá từ đang lớn hơn giá đến.')
  })

  it('URL có khoảng giá ngược → nói đúng lỗi thay vì "không có máy nào"', async () => {
    const router = await renderAt('/recommend?aspects=BATTERY&min=9000000&max=4000000')
    await waitFor(() => text().includes('Khoảng giá chưa đúng'))
    expect(text()).not.toContain('Không có máy nào')
    await clickByText('Bỏ giới hạn giá')
    await waitFor(() => router.state.location.search === '?aspects=BATTERY')
    await waitFor(() => cards().length > 0)
  })

  it('số trang vượt danh sách → hiện trang cuối, không để danh sách rỗng', async () => {
    await renderAt('/recommend?aspects=BATTERY&page=99')
    await waitFor(() => cards().length > 0)
    const current = view().querySelector('.pg [aria-current="page"]')!.textContent
    expect(cards()[0]!.textContent).toContain(`#${(Number(current) - 1) * 5 + 1}`)
  })

  it('bỏ chọn tất cả → về trạng thái chưa chọn; nhiều khía cạnh thì thẻ hiện bốn, còn lại mở thêm', async () => {
    const router = await renderAt('/recommend?aspects=BATTERY,CAMERA,PRICE,SCREEN,DESIGN,STORAGE')
    await waitFor(() => cards().length > 0)
    expect(text()).toContain('Xếp hạng theo 6 khía cạnh đã chọn')
    const rows = () => cards()[0]!.querySelectorAll('.rc-body .grid').length
    expect(rows()).toBe(4)
    await clickByText('Xem thêm 2 khía cạnh')
    expect(rows()).toBe(6)
    await clickByText('Bỏ chọn')
    await waitFor(() => router.state.location.search === '')
    expect(text()).toContain('Hãy chọn ít nhất một khía cạnh')
  })

  it('thanh danh mục không sáng "Điện thoại" ở trang gợi ý; nút trên thẻ có tên riêng từng máy', async () => {
    await renderAt('/recommend?aspects=BATTERY')
    await waitFor(() => cards().length > 0)
    expect(view().querySelector('nav[aria-label="Danh mục"] [aria-current]')).toBeNull()
    const name = cards()[0]!.querySelector('.h3')!.textContent
    expect(cards()[0]!.querySelector('.rc-act button')!.getAttribute('aria-label')).toBe(
      `Thêm vào giỏ: ${name}`,
    )
    expect(cards()[0]!.querySelector('.rc-act a')!.getAttribute('aria-label')).toBe(
      `Xem đánh giá: ${name}`,
    )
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

describe('MH-03 với tài khoản người mua', () => {
  it('thêm vào giỏ → nút và vùng thông báo cùng nói đã thêm', async () => {
    await loginAs(ACCOUNTS.buyer)
    await renderAt('/recommend?aspects=BATTERY')
    await waitFor(() => cards().length > 0)
    const name = cards()[0]!.querySelector('.h3')!.textContent
    const button = () => cards()[0]!.querySelector<HTMLButtonElement>('.rc-act button')!
    await act(async () => button().click())
    await waitFor(() => button().textContent!.includes('Đã thêm vào giỏ'))
    expect(button().getAttribute('aria-label')).toBe(`Đã thêm vào giỏ: ${name}`)
    expect(cards()[0]!.querySelector('[role="status"]')!.textContent).toBe(
      `Đã thêm ${name} vào giỏ hàng.`,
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
