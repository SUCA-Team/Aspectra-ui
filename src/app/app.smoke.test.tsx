/**
 * Smoke test: dựng toàn bộ app (router + layout + guard + React Query + mock API) trong jsdom
 * để bảo đảm mọi đường dẫn render được và phân quyền theo sáu khu (RACI, Bảng 5.18) hoạt động.
 */
import { describe, expect, it } from 'vitest'
import { cartApi } from '@/api'
import { AREA_ACCESS, type UserRole } from '@/constants/roles'
import { ACCOUNTS, loginAs } from '@/test/helpers'
import { hasScreen, renderAt, text, view, waitFor } from '@/test/render-app'
import { SCREENS } from './screens'

const EMAIL_BY_ROLE: Record<UserRole, string> = {
  buyer: ACCOUNTS.buyer,
  sales_staff: ACCOUNTS.sales,
  category_manager: ACCOUNTS.category,
  cs_agent: ACCOUNTS.cs,
  admin: ACCOUNTS.admin,
}

describe('App smoke test', () => {
  it('trang chủ: layout mua sắm, hãng từ GET /brands; ghi chú duy nhất là dòng nhắc thanh toán giả lập ở chân trang (mục 5.3.8)', async () => {
    await renderAt('/')
    await waitFor(() => hasScreen('MH-01'))
    expect(text()).toContain('Aspectra')
    expect(text()).toContain('Điều khoản sử dụng')
    const notice = view().querySelector('[data-testid="payment-notice"]')!
    expect(notice.textContent).toMatch(/Thanh toán trực tuyến là giả lập/)
    expect(notice.getAttribute('href')).toBe('/terms#thanh-toan')
    // Ngoài dòng nhắc ở chân trang, màn hình không có ghi chú trình diễn nào khác.
    expect(text().replace(notice.textContent!, '')).not.toMatch(/mô phỏng|giả lập/)
    await waitFor(() => text().includes('Vsmart'))
  })

  it('trang Điều khoản công bố danh mục mô phỏng và thanh toán giả lập (mục 4.1.4)', async () => {
    await renderAt('/terms')
    await waitFor(() => text().includes('Điều khoản sử dụng'))
    expect(text()).toContain('dữ liệu mô phỏng')
    expect(text()).toContain('chỉ là giả lập')
  })

  it.each(Object.values(SCREENS).filter((s) => s.area === 'shop'))(
    '$code render tại $path (công khai)',
    async (screen) => {
      await renderAt(screen.path.replace(/:\w+/g, '1'))
      await waitFor(() => hasScreen(screen.code))
    },
  )

  // Mỗi màn của năm khu có đăng nhập: đúng vai trò thì render, khách bị đưa về /login.
  it.each(Object.values(SCREENS).filter((s) => s.area !== 'shop'))(
    '$code render tại $path với vai trò được phép',
    async (screen) => {
      const role = AREA_ACCESS[screen.area as Exclude<typeof screen.area, 'shop'>][0]!
      await loginAs(EMAIL_BY_ROLE[role])
      await renderAt(screen.path.replace(/:\w+/g, '1'))
      await waitFor(() => hasScreen(screen.code))
    },
  )

  it('giỏ hàng bắt buộc đăng nhập → /login?next=/cart (UC24 luồng 1a)', async () => {
    const router = await renderAt('/cart')
    await waitFor(() => router.state.location.pathname === '/login')
    expect(router.state.location.search).toBe('?next=%2Fcart')
  })

  it('nhân viên vào khu tài khoản người mua → 403 (UC24–UC27 chỉ dành cho Người mua)', async () => {
    await loginAs(ACCOUNTS.sales)
    const router = await renderAt('/account/orders')
    await waitFor(() => router.state.location.pathname === '/403')
  })

  it('người mua vào khu quản trị → 403', async () => {
    await loginAs(ACCOUNTS.buyer)
    const router = await renderAt('/admin/accounts')
    await waitFor(() => router.state.location.pathname === '/403')
  })

  it('CSKH không vào được khu bán hàng (B7 thuộc nhân viên bán hàng)', async () => {
    await loginAs(ACCOUNTS.cs)
    const router = await renderAt('/sales/orders')
    await waitFor(() => router.state.location.pathname === '/403')
  })

  it('quản lý ngành hàng không vào được hàng đợi sàng lọc của CSKH', async () => {
    await loginAs(ACCOUNTS.category)
    const router = await renderAt('/cs/moderation')
    await waitFor(() => router.state.location.pathname === '/403')
  })

  it('sidebar chỉ hiện mục của vai trò đang đăng nhập; mục GĐ2 chưa bật thì ẩn', async () => {
    await loginAs(ACCOUNTS.cs)
    await renderAt('/cs/reviews')
    await waitFor(() => hasScreen('MH-18'))
    const nav = view().querySelector('nav[aria-label="Chăm sóc khách hàng"]')!
    expect(nav.textContent).toContain('Tra cứu đánh giá')
    expect(nav.textContent).toContain('Hàng đợi sàng lọc')
    expect(nav.textContent).not.toContain('Yêu cầu hỗ trợ')
    expect(text()).not.toContain('Khu bán hàng')
  })

  it('nhân viên bán hàng: sidebar có badge số đơn chờ xác nhận', async () => {
    await loginAs(ACCOUNTS.buyer)
    await cartApi.add({ product_id: 12, quantity: 1 })
    const { ordersApi, createIdempotencyKey } = await import('@/api')
    await ordersApi.create(
      { recipient_name: 'A', phone: '0901234567', address: 'B', payment_method: 'cod' },
      createIdempotencyKey(),
    )
    await loginAs(ACCOUNTS.sales)
    await renderAt('/sales/orders')
    await waitFor(() => hasScreen('MH-12'))
    await waitFor(() => !!view().querySelector('[aria-label="1 đang chờ xử lý"]'))
  })

  it('người mua thấy số món trong giỏ trên header (UC24 bước 3)', async () => {
    await loginAs(ACCOUNTS.buyer)
    await cartApi.add({ product_id: 12, quantity: 2 })
    await renderAt('/')
    await waitFor(() => !!view().querySelector('[aria-label="Giỏ hàng, 2 sản phẩm"]'))
  })
})
