/** MH-01 · Trang chủ và danh mục (UC01; TC-01 → TC-04 ở mức giao diện). */
import { describe, expect, it } from 'vitest'
import { clickByText, renderAt, text, view, waitFor } from '@/test/render-app'

const cards = () => [...view().querySelectorAll<HTMLAnchorElement>('a.card')]

describe('MH-01 Trang chủ và danh mục', () => {
  it('lưới 20 sản phẩm mỗi trang, phân trang theo số; thẻ có giá, số sao, nhãn Mới về / Tạm hết hàng', async () => {
    const router = await renderAt('/')
    await waitFor(() => cards().length > 0)
    expect(cards()).toHaveLength(20)
    expect(text()).toContain('Hiển thị 1–20 trong 23 sản phẩm')
    expect(cards()[0]!.getAttribute('href')).toMatch(/^\/products\/\d+$/)
    expect(cards()[0]!.textContent).toMatch(/₫/)

    await clickByText('2')
    await waitFor(() => router.state.location.search === '?page=2')
    await waitFor(() => cards().length === 3)
    expect(text()).toContain('Hiển thị 21–23 trong 23 sản phẩm')
    // Galaxy A31 chưa có khía cạnh nào đủ 8 lượt nhắc; Galaxy A50 hết hàng.
    const a31 = cards().find((c) => c.textContent!.includes('Galaxy A31'))!
    expect(a31.textContent).toContain('Mới về')
    expect(a31.textContent).toContain('Chưa có đánh giá')
    const a50 = cards().find((c) => c.textContent!.includes('Galaxy A50'))!
    expect(a50.textContent).toContain('Tạm hết hàng')
  })

  it('lọc theo hãng và mức giá giữ trên URL, hiện chip "Đang lọc"; bỏ lọc từng chip', async () => {
    const router = await renderAt('/')
    await waitFor(() => text().includes('Vsmart') && cards().length > 0)
    await clickByText('Samsung')
    await waitFor(() => router.state.location.search === '?brand_id=1')
    await waitFor(() => cards().every((c) => c.textContent!.includes('Samsung')))
    await clickByText('4 – 7 triệu')
    await waitFor(() => router.state.location.search === '?brand_id=1&price=p2')
    expect(text()).toContain('Đang lọc')
    await waitFor(() => cards().length > 0 && cards().length < 8)

    const dropBrand = view().querySelector<HTMLButtonElement>('[aria-label="Bỏ lọc Samsung"]')!
    await waitFor(() => !!dropBrand)
    dropBrand.click()
    await waitFor(() => router.state.location.search === '?price=p2')
  })

  it('sắp xếp giá thấp → cao', async () => {
    const router = await renderAt('/')
    await waitFor(() => cards().length > 0)
    await clickByText('Giá thấp → cao')
    await waitFor(() => router.state.location.search === '?sort=price_asc')
    await waitFor(() => cards()[0]!.textContent!.includes('Vsmart Joy 3'))
  })

  it('tìm từ ô tìm kiếm: không có kết quả → gợi ý bỏ bớt bộ lọc', async () => {
    const router = await renderAt('/?q=Nokia&brand_id=5')
    await waitFor(() => text().includes('Không tìm thấy điện thoại phù hợp'))
    expect(text()).toContain('Kết quả cho “Nokia”')
    expect(text()).toContain('Thử bỏ bớt một bộ lọc')
    await clickByText('Xóa tất cả bộ lọc')
    await waitFor(() => router.state.location.search === '')
    await waitFor(() => cards().length === 20)
  })
})
