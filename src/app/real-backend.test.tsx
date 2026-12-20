/**
 * Giao diện khi nối backend thật (env.mocks = false): phần backend đã có (src/config/backend.ts)
 * phải hiện, phần chưa có (Giai đoạn 2) phải tự ẩn. Dữ liệu vẫn lấy từ mock để dựng màn hình.
 */
import { describe, expect, it, vi } from 'vitest'
import { ACCOUNTS, loginAs } from '@/test/helpers'
import { renderAt, text, view, waitFor } from '@/test/render-app'

vi.mock('@/config/env', () => ({ env: { apiBaseUrl: '/api/v1', mocks: false } }))

describe('Nối backend thật: phần đã có thì hiện, phần chưa có thì ẩn', () => {
  it('MH-02 có Mua ngay (BE-01) bên cạnh thêm vào giỏ', async () => {
    await renderAt('/products/3')
    await waitFor(() => text().includes('Thêm vào giỏ'))
    expect(text()).toMatch(/mua ngay/i)
  })

  it('khu bán hàng (BE-16) mở được danh sách đơn MH-12', async () => {
    await loginAs(ACCOUNTS.sales)
    await renderAt('/sales/orders')
    await waitFor(() => view().querySelector('[data-screen="MH-12"]') !== null)
    expect(text()).not.toContain('Chức năng đang được hoàn thiện')
  })

  it('MH-21 có nhật ký thao tác (BE-22), tiêu đề cột sắp xếp được (BE-12); menu có Mô hình', async () => {
    await loginAs(ACCOUNTS.admin)
    await renderAt('/admin/accounts')
    await waitFor(() => text().includes('Lê Hoàng Nam'))
    expect(text()).toContain('Nhật ký thao tác')
    expect(view().querySelector('th button')).not.toBeNull()
    expect(text()).toContain('Mô hình phân tích')
    expect(text()).toContain('Phân tích lại và phê duyệt')
  })

  it('trang Liên hệ chỉ hiện kênh liên hệ khi backend chưa có POST /contact (BE-26)', async () => {
    await renderAt('/contact')
    await waitFor(() => text().includes('Gọi hoặc nhắn trực tiếp'))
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
