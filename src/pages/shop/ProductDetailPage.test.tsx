/** MH-02 · Chi tiết sản phẩm (UC02, UC03, UC24; TC-05 → TC-09, TC-29 ở mức giao diện). */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { cartApi } from '@/api'
import { ACCOUNTS, addUnreviewedProduct, loginAs, PRODUCTS } from '@/test/helpers'
import { clickByText, renderAt, text, view, waitFor } from '@/test/render-app'

/** Tồn 12; Thiết kế chỉ 3 lượt nhắc, Lưu trữ chưa ai nhắc. */
const A51 = `/products/${PRODUCTS.A51}`
const MAX_20 = `/products/${PRODUCTS.MAX_20}` // hết hàng

const aspectRows = () => [...view().querySelectorAll('#khia-canh button[aria-pressed]')]
const reviewArticles = () => [...view().querySelectorAll('#danh-gia article')]

describe('MH-02 Chi tiết sản phẩm', () => {
  it('giá, tình trạng còn hàng, mười khía cạnh kèm số lượt nhắc; khía cạnh dưới 8 lượt hiện "chưa đủ dữ liệu"', async () => {
    await renderAt(A51)
    await waitFor(() => aspectRows().length === 10)
    expect(text()).toContain('7.990.000 ₫')
    expect(text()).toContain('Còn hàng (12 sản phẩm)')
    const design = aspectRows().find((r) => r.textContent!.startsWith('Thiết kế'))!
    expect(design.textContent).toContain('Chưa đủ dữ liệu thống kê (cần ít nhất 8 lượt nhắc)')
    expect(design.textContent).toContain('3 lượt')
    expect(design.textContent).not.toMatch(/% khen/)
    expect(text()).toContain('Người mua nói gì')
  })

  it('đánh giá không hiện tên người viết; bấm một khía cạnh rồi chọn Chê → chỉ đánh giá chê khía cạnh đó (UC03)', async () => {
    const router = await renderAt(A51)
    await waitFor(() => reviewArticles().length > 0)
    expect(text()).toContain('Đánh giá lịch sử')

    const battery = aspectRows().find((r) => r.textContent!.startsWith('Pin'))!
    await act(async () => (battery as HTMLButtonElement).click())
    await waitFor(() => router.state.location.search === '?aspect=BATTERY')
    await clickByText(/^Chê \(\d+\)$/, '#danh-gia button')
    await waitFor(() => router.state.location.search === '?aspect=BATTERY&polarity=negative')
    await waitFor(
      () =>
        reviewArticles().length > 0 &&
        reviewArticles().every((a) => a.textContent!.includes('Pin: chê')),
    )
  })

  it('tấm kính: chưa chọn thì đọc Đánh giá chung; bấm Pin hiện câu đánh giá thật, nút Chê mở đúng đánh giá chê; bấm Pin lần nữa thì bỏ chọn', async () => {
    const router = await renderAt(A51)
    await waitFor(() => aspectRows().length === 10)
    const panel = () => view().querySelector('#khia-canh .aspect-spot')!
    expect(panel().getAttribute('aria-label')).toBe('Chi tiết khía cạnh Đánh giá chung')
    expect(aspectRows().some((r) => r.getAttribute('aria-pressed') === 'true')).toBe(false)

    const battery = () => aspectRows().find((r) => r.textContent!.startsWith('Pin'))!
    await act(async () => (battery() as HTMLButtonElement).click())
    await waitFor(() => panel().querySelectorAll('blockquote').length === 2)
    expect(battery().getAttribute('aria-pressed')).toBe('true')
    expect(panel().textContent).toMatch(/\d+ trong \d+ lượt nhắc là khen/)
    const captions = [...panel().querySelectorAll('figcaption')].map((c) => c.textContent)
    expect(captions[0]).toContain('+ Khen')
    expect(captions[1]).toContain('− Chê')

    const complaints = [...panel().querySelectorAll('button')].find((b) =>
      b.textContent!.endsWith('lượt chê về Pin'),
    )!
    await act(async () => complaints.click())
    await waitFor(() => router.state.location.search === '?aspect=BATTERY&polarity=negative')

    await act(async () => (battery() as HTMLButtonElement).click())
    await waitFor(() => router.state.location.search === '')
    expect(panel().getAttribute('aria-label')).toBe('Chi tiết khía cạnh Đánh giá chung')
  })

  it('tấm kính của khía cạnh dưới 8 lượt nhắc không có tỉ lệ; cực không có lượt nào thì nút tắt', async () => {
    await renderAt(`${A51}?aspect=DESIGN`)
    await waitFor(() => aspectRows().length === 10)
    const panel = view().querySelector('#khia-canh .aspect-spot')!
    expect(panel.textContent).toContain('mới có 3 lượt nhắc, cần ít nhất 8 lượt')
    expect(panel.textContent).not.toContain('%')
    const none = [...panel.querySelectorAll('button')].find((b) =>
      b.textContent!.includes('xem các lượt trung tính về Thiết kế'),
    )
    expect(none!.disabled).toBe(true)
  })

  it('khía cạnh chưa ai nhắc tới: nói rõ và không mở danh sách rỗng', async () => {
    await renderAt(`${A51}?aspect=STORAGE`)
    await waitFor(() => aspectRows().length === 10)
    const panel = view().querySelector('#khia-canh .aspect-spot')!
    expect(panel.textContent).toContain('Chưa có đánh giá nào nhắc tới khía cạnh này')
    expect([...panel.querySelectorAll('button')].every((b) => b.disabled)).toBe(true)
  })

  it('phản hồi dịch vụ nằm ở mục riêng, không lẫn vào đánh giá sản phẩm; lọc theo loại giữ trên URL; không có thì ẩn mục', async () => {
    const router = await renderAt(A51)
    const service = () => [...view().querySelectorAll('#phan-hoi-dich-vu article')]
    await waitFor(() => service().length === 3 && reviewArticles().length > 0)
    expect(reviewArticles().some((a) => a.textContent!.includes('Giao trễ hai ngày'))).toBe(false)
    expect(text()).toContain('Không tính vào điểm của máy')
    await clickByText('Giao hàng, đóng gói', '#phan-hoi-dich-vu button')
    await waitFor(() => router.state.location.search === '?service=shipping')
    await waitFor(() => service().length === 1)
    expect(service()[0]!.textContent).toContain('Giao trễ hai ngày')
  })

  it('máy không có phản hồi dịch vụ thì không hiện mục này', async () => {
    await renderAt(`/products/${PRODUCTS.A50}`)
    await waitFor(() => reviewArticles().length > 0)
    expect(view().querySelector('#phan-hoi-dich-vu')).toBeNull()
  })

  it('chưa đăng nhập bấm Thêm vào giỏ → sang đăng nhập rồi quay lại trang sản phẩm (UC24 luồng 1a)', async () => {
    const router = await renderAt(A51)
    await waitFor(() => text().includes('Thêm vào giỏ'))
    await clickByText('Thêm vào giỏ')
    await waitFor(() => router.state.location.pathname === '/login')
    expect(router.state.location.search).toBe(`?next=${encodeURIComponent(A51)}`)
  })

  it('người mua chọn số lượng 2 rồi thêm vào giỏ → báo đã thêm, số trên giỏ hàng tăng', async () => {
    await loginAs(ACCOUNTS.buyer)
    await renderAt(A51)
    await waitFor(() => text().includes('Thêm vào giỏ'))
    await act(async () => view().querySelector<HTMLButtonElement>('[aria-label="Tăng"]')!.click())
    await clickByText('Thêm vào giỏ')
    await waitFor(() => text().includes('Đã thêm 2 sản phẩm vào giỏ hàng.'))
    await waitFor(() =>
      [...view().querySelectorAll('header a')].some((a) =>
        a.textContent!.includes('Giỏ hàng, 2 sản phẩm'),
      ),
    )
  })

  it('Mua ngay → đặt hàng chỉ với sản phẩm này, đúng số lượng; hàng trong giỏ không bị kèm theo và giữ nguyên', async () => {
    await loginAs(ACCOUNTS.buyer)
    await cartApi.add({ product_id: PRODUCTS.NOTE_9S, quantity: 2 })
    const router = await renderAt(A51)
    await waitFor(() => text().includes('MUA NGAY'))
    const buyNow = [...view().querySelectorAll('button')].find((b) =>
      b.textContent!.startsWith('MUA NGAY'),
    )!
    await act(async () => view().querySelector<HTMLButtonElement>('[aria-label="Tăng"]')!.click())
    await act(async () => buyNow.click())
    await waitFor(() => router.state.location.pathname === '/checkout')
    expect(router.state.location.search).toBe(`?buy=${PRODUCTS.A51}:2`)
    await waitFor(() => text().includes('Đơn hàng (2 sản phẩm)'))
    expect(text()).toContain('Samsung Galaxy A51')
    expect(text()).not.toContain('Xiaomi Redmi Note 9S')
    expect(text()).toContain('2 sản phẩm trong giỏ hàng vẫn giữ nguyên')
    expect((await cartApi.get()).lines.map((l) => [l.product.id, l.quantity])).toEqual([[7, 2]])
  })

  it('chưa đăng nhập bấm Mua ngay → đăng nhập rồi tới thẳng bước đặt hàng của sản phẩm đó', async () => {
    const router = await renderAt(A51)
    await waitFor(() => text().includes('MUA NGAY'))
    const buyNow = [...view().querySelectorAll('button')].find((b) =>
      b.textContent!.startsWith('MUA NGAY'),
    )!
    await act(async () => buyNow.click())
    await waitFor(() => router.state.location.pathname === '/login')
    expect(new URLSearchParams(router.state.location.search).get('next')).toBe(
      `/checkout?buy=${PRODUCTS.A51}:1`,
    )
  })

  it('hết hàng: giá mờ, nút "Hết hàng" bị khóa, gợi ý xem máy tương tự', async () => {
    await renderAt(MAX_20)
    await waitFor(() => text().includes('Tạm hết hàng.'))
    const btn = [...view().querySelectorAll('button')].find((b) => b.textContent === 'Hết hàng')!
    expect(btn.disabled).toBe(true)
    expect(text()).toContain('Xem máy tương tự')
  })

  it('sản phẩm mới chưa có đánh giá: không có biểu đồ khía cạnh, có thông báo riêng', async () => {
    await renderAt(`/products/${addUnreviewedProduct()}`)
    await waitFor(() => text().includes('Sản phẩm mới, chưa có đánh giá.'))
    expect(text()).toContain('Chưa có đánh giá nào')
    expect(view().querySelector('#khia-canh')).toBeNull()
  })

  it('mã sản phẩm không tồn tại → trang không tìm thấy', async () => {
    await renderAt('/products/9999')
    await waitFor(() => text().includes('404'))
  })
})
