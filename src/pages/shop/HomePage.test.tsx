/** MH-01 · Trang chủ và danh mục (UC01; TC-01 → TC-04 ở mức giao diện). */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { clickByText, renderAt, text, view, waitFor } from '@/test/render-app'

/** Thẻ trong lưới danh mục, không tính các thẻ ở phần gợi ý phía trên. */
const cards = () => [
  ...view().querySelectorAll<HTMLElement>('section[aria-labelledby="h-catalog"] article.card'),
]

const footerSelectId = () =>
  CSS.escape(
    [...view().querySelectorAll('label')].find((l) => l.textContent!.startsWith('Mỗi trang'))!
      .htmlFor,
  )
async function choose(select: HTMLSelectElement, value: string) {
  await act(async () => {
    select.value = value
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

describe('MH-01 Trang chủ và danh mục', () => {
  it('lưới 20 sản phẩm mỗi trang, phân trang theo số; thẻ có giá, số sao, nhãn Mới về / Tạm hết hàng', async () => {
    const router = await renderAt('/')
    await waitFor(() => cards().length > 0)
    expect(cards()).toHaveLength(20)
    expect(text()).toContain('Hiển thị 1–20 trong 30 sản phẩm')
    expect(cards()[0]!.querySelector('a')!.getAttribute('href')).toMatch(/^\/products\/\d+$/)
    expect(cards()[0]!.textContent).toMatch(/₫/)
    const max20 = cards().find((c) => c.textContent!.includes('Kestra Max 20'))!
    expect(max20.textContent).toContain('Tạm hết hàng')

    await clickByText('2')
    await waitFor(() => router.state.location.search === '?page=2')
    await waitFor(() => cards().length === 10)
    expect(text()).toContain('Hiển thị 21–30 trong 30 sản phẩm')
    // Galaxy A50 chỉ có 2 đánh giá, chưa khía cạnh nào đủ 8 lượt nhắc.
    const a50 = cards().find((c) => c.querySelector('a')!.textContent === 'Samsung Galaxy A50')!
    expect(a50.textContent).toContain('Mới về')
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

  it('trang chủ có banner theo nhu cầu, bảng xếp hạng, gợi ý theo túi tiền; tìm hoặc lọc thì ẩn', async () => {
    const router = await renderAt('/')
    const banner = () => view().querySelector('section[aria-label="Gợi ý theo nhu cầu"]')
    await waitFor(() =>
      /Xiaomi Redmi Note 9S: 100% khen pin trên 9 lượt nhắc/.test(banner()!.textContent!),
    )
    await clickByText('Chụp ảnh đẹp')
    await waitFor(() => /khen camera trên \d+ lượt nhắc/.test(banner()!.textContent!))

    const ranks = () => [...view().querySelectorAll('section[aria-labelledby="h-rank"] ol')]
    await waitFor(() => ranks().length === 3 && ranks().every((l) => l.children.length === 5))
    expect(ranks()[0]!.children[0]!.textContent).toMatch(/Redmi Note 9S.*79.*9 lượt/)

    const budget = () => view().querySelector('section[aria-labelledby="h-budget"]')!
    await waitFor(() => budget().querySelectorAll('article.card').length === 10)
    await clickByText('Trên 13 triệu')
    await waitFor(() => budget().textContent!.includes('iPhone 7 Plus'))
    expect(router.state.location.search).toBe('')

    await clickByText('Apple')
    await waitFor(() => router.state.location.search === '?brand_id=4')
    expect(banner()).toBeNull()
    expect(view().querySelector('section[aria-labelledby="h-rank"]')).toBeNull()
  })

  it('thẻ nêu khía cạnh được khen nhất và hay bị chê, luôn kèm số lượt nhắc (BS-38)', async () => {
    await renderAt('/')
    await waitFor(() => cards().length > 0)
    const iphone = cards().find((c) => c.textContent!.includes('iPhone 7 Plus'))!
    expect(iphone.querySelector('.corner')!.textContent).toBe('100% khen camera 21 lượt')
    expect(iphone.textContent).toMatch(/Hay bị chê: pin \d+%, \d+ lượt/)
    expect(iphone.querySelector('[aria-label="Thêm vào giỏ: iPhone 7 Plus"]')).not.toBeNull()
  })

  it('chọn số sản phẩm mỗi trang: giữ trên URL, về trang 1, không quay lại phần giới thiệu', async () => {
    const router = await renderAt('/?page=2')
    await waitFor(() => cards().length === 10)
    const size = view().querySelector<HTMLSelectElement>('#' + footerSelectId())!
    expect([...size.options].map((o) => o.value)).toEqual(['10', '20', '50'])
    await choose(size, '10')
    await waitFor(() => router.state.location.search === '?size=10')
    await waitFor(() => cards().length === 10)
    expect(text()).toContain('Hiển thị 1–10 trong 30 sản phẩm')
    expect(view().querySelector('section[aria-label="Cam kết của cửa hàng"]')).toBeNull()
  })

  it('trang vượt danh sách → về trang cuối', async () => {
    const router = await renderAt('/?page=9&size=10')
    await waitFor(() => router.state.location.search === '?page=3&size=10')
    await waitFor(() => cards().length === 10)
  })

  it('sắp xếp giá thấp → cao', async () => {
    const router = await renderAt('/')
    await waitFor(() => cards().length > 0)
    await clickByText('Giá thấp → cao')
    await waitFor(() => router.state.location.search === '?sort=price_asc')
    await waitFor(() => cards()[0]!.textContent!.includes('Tano C1'))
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
