/**
 * Giao diện khi nối backend thật (env.mocks = false): phần backend chưa có (src/config/backend.ts)
 * phải tự ẩn. Dữ liệu vẫn lấy từ mock để dựng màn hình.
 */
import { describe, expect, it, vi } from 'vitest'
import { ACCOUNTS, loginAs } from '@/test/helpers'
import { renderAt, text, view, waitFor } from '@/test/render-app'

vi.mock('@/config/env', () => ({ env: { apiBaseUrl: '/api/v1', mocks: false } }))

describe('Nối backend thật: phần backend chưa có thì ẩn', () => {
  it('MH-02 không có Mua ngay (BE-01), vẫn thêm vào giỏ được', async () => {
    await renderAt('/products/12')
    await waitFor(() => text().includes('Thêm vào giỏ'))
    expect(text()).not.toMatch(/mua ngay/i)
  })

  it('khu bán hàng chưa có API (BE-16): hiện trang chờ, không gọi API', async () => {
    await loginAs(ACCOUNTS.sales)
    await renderAt('/sales/orders')
    await waitFor(() => text().includes('Chức năng đang được hoàn thiện'))
    expect(view().querySelector('[data-screen="MH-12"]')).toBeNull()
  })

  it('MH-21 không có nhật ký thao tác (BE-22), tiêu đề cột không sắp xếp (BE-12)', async () => {
    await loginAs(ACCOUNTS.admin)
    await renderAt('/admin/accounts')
    await waitFor(() => text().includes('Lê Hoàng Nam'))
    expect(text()).not.toContain('Nhật ký thao tác')
    expect(view().querySelector('th button')).toBeNull()
    // Menu quản trị ẩn Mô hình phân tích (BE-23), giữ Phân tích lại và phê duyệt.
    expect(text()).not.toContain('Mô hình phân tích')
    expect(text()).toContain('Phân tích lại và phê duyệt')
  })

  it('trang Liên hệ chỉ hiện kênh liên hệ khi backend chưa có POST /contact (BE-26)', async () => {
    await renderAt('/contact')
    await waitFor(() => text().includes('Biểu mẫu gửi email đang được hoàn thiện'))
    // Ô tìm kiếm ở thanh đầu trang cũng là một form (role="search").
    expect(view().querySelector('form:not([role="search"])')).toBeNull()
  })

  it('đường dẫn thanh toán /thanh-toan/{id} của backend mở được MH-08', async () => {
    await renderAt('/thanh-toan/1')
    await waitFor(
      () => view().querySelector('[data-screen]') !== null || text().includes('Đăng nhập'),
    )
    expect(text()).not.toContain('Không tìm thấy trang')
  })
})
