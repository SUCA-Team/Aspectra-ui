/**
 * Phase E — khu ngành hàng và tra cứu đánh giá: MH-15 tổng quan phản hồi (UC12), MH-16 sản phẩm và
 * tồn kho, MH-17 hồ sơ sản phẩm (UC15), MH-18 tra cứu đánh giá (UC16).
 */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { cartApi, createIdempotencyKey, ordersApi, reviewsApi, salesApi } from '@/api'
import { ACCOUNTS, loginAs, PRODUCTS, SHIPPING } from '@/test/helpers'
import { clickByText, renderAt, text, typeInto, view, waitFor } from '@/test/render-app'

const rows = () => [...view().querySelectorAll('tbody tr')]
const byLabel = (label: string) => {
  const el = [...view().querySelectorAll('label')].find((l) => l.textContent!.startsWith(label))!
  return view().querySelector<HTMLInputElement>(`#${CSS.escape(el.htmlFor)}`)!
}
async function choose(select: HTMLSelectElement, value: string) {
  await act(async () => {
    select.value = value
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

describe('MH-15 Tổng quan phản hồi', () => {
  it('thẻ chỉ số, ma trận có ô chưa đủ dữ liệu; bấm ô → chi tiết phân bố và trung vị, dẫn tới đánh giá', async () => {
    await loginAs(ACCOUNTS.category)
    const router = await renderAt('/category/overview')
    await waitFor(() => !!view().querySelector('#h-detail'))
    expect(text()).toContain('Số đánh giá')
    expect(text()).toContain('Tỉ lệ chê chung')
    expect(text()).toContain('Bị chê nhiều nhất')
    const thin = view().querySelector<HTMLButtonElement>('button[aria-label*="chưa đủ dữ liệu"]')!
    expect(thin.textContent).toMatch(/\d+ lượt/)

    const a51Battery = view().querySelector<HTMLButtonElement>(
      'button[aria-label^="Samsung Galaxy A51, Pin:"]',
    )!
    await act(async () => a51Battery.click())
    await waitFor(() =>
      view().querySelector('#h-detail')!.textContent!.includes('Galaxy A51 · Pin'),
    )
    expect(text()).toContain('Trung vị các sản phẩm')
    const cta = view().querySelector('[aria-labelledby="h-detail"] a')!
    expect(cta.getAttribute('href')).toBe(
      `/category/reviews?product_id=${PRODUCTS.A51}&aspect=BATTERY&polarity=negative`,
    )

    await choose(view().querySelectorAll<HTMLSelectElement>('select')[1]!, '1')
    await waitFor(() => router.state.location.search === '?brand_id=1')
    await waitFor(() =>
      rows().every((r) => r.querySelector('th')!.textContent!.startsWith('Samsung')),
    )
  })
})

describe('Sắp xếp theo cột và số dòng mỗi trang', () => {
  const sortBar = () =>
    [...view().querySelectorAll<HTMLSelectElement>('select')].find((s) =>
      s.closest('label')!.textContent!.startsWith('Sắp xếp'),
    )!
  const pageSize = () =>
    [...view().querySelectorAll<HTMLSelectElement>('select')].find((s) =>
      s.closest('label')?.textContent!.startsWith('Mỗi trang'),
    )!
  const column = (i: number) => rows().map((r) => r.querySelectorAll('td, th')[i]!.textContent!)
  const numbers = (i: number) => column(i).map((t) => Number(t.replace(/\D/g, '')))
  const ascending = (list: number[]) => list.every((n, i) => i === 0 || list[i - 1]! <= n)

  it('MH-16: ô chọn và tiêu đề cột cùng đổi thứ tự; giữ khi đổi số dòng, về trang 1', async () => {
    await loginAs(ACCOUNTS.category)
    const router = await renderAt('/category/products?page=2')
    await waitFor(() => rows().length === 10)
    await choose(sortBar(), 'price:asc')
    await waitFor(() => router.state.location.search === '?sort=price&order=asc')
    await waitFor(() => rows().length === 20 && ascending(numbers(1)))
    await choose(pageSize(), '50')
    await waitFor(() => rows().length === 30 && ascending(numbers(1)))
    expect(text()).toContain('Hiển thị 1–30 trong 30 sản phẩm')

    await clickByText('Giá bán')
    await waitFor(() => ascending(numbers(1).reverse()))
    expect(sortBar().value).toBe('price:desc')
    await clickByText('Sản phẩm', 'thead button')
    await waitFor(() => column(0)[0]!.startsWith('iPhone 7') || column(0)[0]!.startsWith('iPhone'))
  })

  it('MH-15: sắp theo điểm chê của một khía cạnh; ô chưa đủ dữ liệu luôn ở cuối', async () => {
    await loginAs(ACCOUNTS.category)
    await renderAt('/category/overview?sort=BATTERY&order=desc&size=50')
    await waitFor(() => !!view().querySelector('#h-detail'))
    const cells = () => column(3) // Sản phẩm, Chung, Hiệu năng, Pin
    const firstThin = cells().findIndex((t) => t.includes('lượt'))
    const scores = cells().slice(0, firstThin === -1 ? undefined : firstThin)
    expect(scores.length).toBeGreaterThan(3)
    expect(ascending(scores.map((t) => parseInt(t)).reverse())).toBe(true)
    if (firstThin >= 0)
      expect(
        cells()
          .slice(firstThin)
          .every((t) => t.includes('lượt')),
      ).toBe(true)
  })

  it('MH-18: sắp theo số sao cao → thấp', async () => {
    await loginAs(ACCOUNTS.cs)
    const router = await renderAt('/cs/reviews')
    await waitFor(() => view().querySelectorAll('article').length === 10)
    await choose(sortBar(), 'star:desc')
    await waitFor(() => router.state.location.search === '?sort=star&order=desc')
    const stars = () =>
      [...view().querySelectorAll('article [aria-label$="sao"], article .stars')].map((e) =>
        parseInt(e.getAttribute('aria-label') ?? e.textContent!),
      )
    await waitFor(() => {
      const s = stars().filter((n) => !Number.isNaN(n))
      return s.length > 0 && ascending(s.reverse())
    })
  })
})

describe('MH-16 Sản phẩm và tồn kho', () => {
  it('lọc sắp hết / hết hàng, tìm theo tên; không khớp bộ lọc có trạng thái riêng', async () => {
    await loginAs(ACCOUNTS.category)
    const router = await renderAt('/category/products')
    await waitFor(() => rows().length === 20)
    expect(text()).toMatch(/Tất cả \(30\)/)

    await clickByText(/^Sắp hết \(\d+\)$/, '[role=tab]')
    await waitFor(() => router.state.location.search === '?tab=low')
    await waitFor(
      () => rows().length > 0 && rows().every((r) => r.textContent!.includes('sắp hết')),
    )

    await clickByText(/^Hết hàng \(\d+\)$/, '[role=tab]')
    await waitFor(() => rows().length === 1 && rows()[0]!.textContent!.includes('Kestra Max 20'))

    await clickByText(/^Tất cả/, '[role=tab]')
    await typeInto(view().querySelector<HTMLInputElement>('#product-q')!, 'Nokia')
    await act(async () =>
      view()
        .querySelector('form[role=search]')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
    )
    await waitFor(() => text().includes('Không có sản phẩm khớp bộ lọc'))
  })
})

describe('MH-17 Hồ sơ sản phẩm', () => {
  it('thêm sản phẩm: lỗi theo trường, mã trùng (409 SKU_EXISTS) → tạo xong chuyển sang sửa; nhập hàng 10', async () => {
    await loginAs(ACCOUNTS.category)
    const router = await renderAt('/category/products/new')
    await waitFor(() => text().includes('Tạo sản phẩm'))
    await clickByText('Tạo sản phẩm')
    await waitFor(() => text().includes('Vui lòng nhập tên sản phẩm'))
    expect(text()).toContain('Giá phải lớn hơn 0')

    await typeInto(byLabel('Tên sản phẩm'), 'Samsung Galaxy A32')
    await waitFor(
      () => view().querySelectorAll('#' + CSS.escape(byLabel('Hãng').id) + ' option').length > 1,
    )
    await choose(byLabel('Hãng') as unknown as HTMLSelectElement, '1')
    await typeInto(byLabel('Mã sản phẩm'), 'SP-0001')
    await typeInto(byLabel('Giá bán'), '6.490.000')
    await clickByText('Tạo sản phẩm')
    await waitFor(() => text().includes('Mã sản phẩm đã tồn tại'))

    await typeInto(byLabel('Mã sản phẩm'), 'SP-0101')
    await clickByText('Tạo sản phẩm')
    await waitFor(() => /\/category\/products\/\d+\/edit$/.test(router.state.location.pathname))
    await waitFor(() => text().includes('Đã tạo sản phẩm.'))

    const stock = view().querySelector('#ton-kho')!
    expect(stock.textContent).toContain('0 sản phẩm')
    for (let i = 0; i < 9; i++) {
      await act(async () => stock.querySelector<HTMLButtonElement>('[aria-label="Tăng"]')!.click())
    }
    await clickByText('Ghi nhận điều chỉnh')
    await waitFor(() => view().querySelector('#ton-kho')!.textContent!.includes('10 sản phẩm'))
    expect(view().querySelector('#ton-kho ol')!.textContent).toContain('+10')
  })

  it('kiểm kê nhập số đếm thực tế, lịch sử ghi chênh lệch có dấu; ngừng kinh doanh có bước xác nhận', async () => {
    await loginAs(ACCOUNTS.category)
    await renderAt(`/category/products/${PRODUCTS.A51}/edit`)
    await waitFor(() => text().includes('Samsung Galaxy A51'))
    await clickByText('Kiểm kê', '[role=radio]')
    const stock = view().querySelector('#ton-kho')!
    for (let i = 0; i < 3; i++) {
      await act(async () => stock.querySelector<HTMLButtonElement>('[aria-label="Giảm"]')!.click())
    }
    expect(stock.textContent).toContain('Hệ thống ghi phần chênh lệch -3')
    await clickByText('Ghi nhận điều chỉnh')
    await waitFor(() => view().querySelector('#ton-kho')!.textContent!.includes('9 sản phẩm'))
    expect(view().querySelector('#ton-kho ol')!.textContent).toContain('−3')

    await clickByText('Ngừng kinh doanh')
    await waitFor(() => !!view().querySelector('[role=alertdialog]'))
    await clickByText('Xác nhận ngừng')
    await waitFor(() => text().includes('Mở bán lại'))
    expect(text()).toContain('SP-0003 · Ngừng kinh doanh')
  })
})

describe('MH-18 Tra cứu đánh giá', () => {
  it('lọc theo khía cạnh, cực, độ tin cậy; nhãn dưới ngưỡng được đánh dấu', async () => {
    await loginAs(ACCOUNTS.cs)
    const router = await renderAt('/cs/reviews')
    await waitFor(() => /\d+ đánh giá/.test(text()))
    await clickByText('Pin', '[aria-label="Khía cạnh"] button')
    await clickByText('Chê', '[aria-label="Cảm xúc"] button')
    await waitFor(() => router.state.location.search === '?aspect=BATTERY&polarity=negative')
    await choose(view().querySelectorAll<HTMLSelectElement>('select')[1]!, 'true')
    await waitFor(() => router.state.location.search.includes('below_tau=true'))
    await waitFor(() => {
      const items = [...view().querySelectorAll('article')]
      return items.length > 0 && items.every((a) => a.textContent!.includes('dưới ngưỡng'))
    })
  })

  it('đánh giá của người mua mở được tóm tắt đơn, không có thông tin nhận hàng; quản lý ngành hàng vào từ /category/reviews', async () => {
    await loginAs(ACCOUNTS.buyer)
    await cartApi.add({ product_id: PRODUCTS.A51, quantity: 1 })
    const order = await ordersApi.create(
      { ...SHIPPING, payment_method: 'cod' },
      createIdempotencyKey(),
    )
    await loginAs(ACCOUNTS.sales)
    for (const to of ['confirmed', 'shipping', 'delivered'] as const) {
      await salesApi.updateStatus(order.id, { to_status: to })
    }
    await loginAs(ACCOUNTS.buyer)
    const detail = await ordersApi.getMine(order.id)
    await reviewsApi.write(detail.items[0]!.id, { star: 2, content: 'Pin tụt nhanh quá.' })

    await loginAs(ACCOUNTS.category)
    await renderAt('/category/reviews?source=user')
    await waitFor(() => text().includes('Mở đơn liên quan'))
    await clickByText('Mở đơn liên quan')
    await waitFor(() => text().includes(order.code))
    expect(text()).not.toContain(SHIPPING.address)
    expect(text()).not.toContain(SHIPPING.phone)
  })
})
