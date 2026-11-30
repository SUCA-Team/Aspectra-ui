/** MH-19 · Hàng đợi sàng lọc (UC17): ba trạng thái, nhận, xử lý, tranh chấp giữa hai chuyên viên. */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { moderationApi } from '@/api'
import { useAuthStore } from '@/stores/auth-store'
import { ACCOUNTS, loginAs } from '@/test/helpers'
import { clickByText, renderAt, text, view, waitFor } from '@/test/render-app'

const tab = (label: string) =>
  [...view().querySelectorAll<HTMLElement>('[role=tab]')].find((t) =>
    t.textContent!.startsWith(label),
  )!
const count = (label: string) => Number(/\d+/.exec(tab(label).textContent!)?.[0])
const cards = () => [
  ...view().querySelectorAll<HTMLElement>('section[aria-label="Danh sách bình luận"] a'),
]
const detail = () => view().querySelector<HTMLElement>('article[aria-labelledby="h-item"]')
const radio = (group: string, label: string) =>
  [
    ...view().querySelectorAll<HTMLElement>(
      `[role=radiogroup][aria-label="${group}"] [role=radio]`,
    ),
  ].find((r) => r.textContent === label)!

describe('MH-19 Hàng đợi sàng lọc', () => {
  it('ba trạng thái có số đếm, sidebar có số cần xử lý; mở sẵn mục rủi ro cao nhất ở chế độ chỉ xem', async () => {
    await loginAs(ACCOUNTS.cs)
    await renderAt('/cs/moderation')
    await waitFor(() => cards().length === 5 && !!detail())
    expect(['Cần xử lý', 'Đang xử lý', 'Đã xử lý'].map(count)).toEqual([5, 2, 3])
    await waitFor(() => !!view().querySelector('nav [aria-label="5 đang chờ xử lý"]'))
    expect(detail()!.textContent).toContain('Pin: tin cậy 58%, dưới ngưỡng')
    expect(detail()!.textContent).toContain('Nhận xử lý')
    expect(view().querySelector('[role=radiogroup][aria-label^="Nhãn cho"]')).toBeNull()
  })

  it('nhận → sửa nhãn → duyệt: mục đi qua đang xử lý rồi đã xử lý, số đếm cập nhật', async () => {
    await loginAs(ACCOUNTS.cs)
    const router = await renderAt('/cs/moderation')
    await waitFor(() => !!detail())
    await clickByText('Nhận xử lý')
    await waitFor(() => router.state.location.search.includes('status=in_progress'))
    await waitFor(() => count('Đang xử lý') === 3 && count('Cần xử lý') === 4)
    await waitFor(() => !!radio('Nhãn cho Pin', 'Trung tính'))
    expect(text()).toContain('Xác nhận nhãn')
    await act(async () => radio('Nhãn cho Pin', 'Trung tính').click())
    expect(radio('Nhãn cho Pin', 'Trung tính').getAttribute('aria-checked')).toBe('true')
    await clickByText('Sửa 1 nhãn rồi duyệt')
    await waitFor(() => text().includes('Đã sửa nhãn và duyệt'))
    await waitFor(() => count('Đã xử lý') === 4 && count('Đang xử lý') === 2)
    expect(text()).toContain('Hôm nay bạn đã xử lý 1 bình luận')

    await act(async () => tab('Đã xử lý').click())
    await waitFor(() => Boolean(cards()[0]?.textContent!.includes('Sửa nhãn rồi duyệt')))
    expect(detail()!.textContent).toContain('1 nhãn đã sửa')
    expect(detail()!.textContent).not.toContain('Nhận xử lý')
  })

  it('người viết sửa nhãn: lấy theo người viết; từ chối phải chọn lý do', async () => {
    await loginAs(ACCOUNTS.cs)
    await renderAt('/cs/moderation?status=in_progress&item=6')
    await waitFor(() => text().includes('Người viết: Trung tính'))
    await clickByText('Lấy theo người viết')
    expect(text()).toContain('Sửa 1 nhãn rồi duyệt')
    await clickByText('Từ chối')
    const confirm = () =>
      [...view().querySelectorAll('button')].find((b) => b.textContent === 'Xác nhận từ chối')!
    expect(confirm().disabled).toBe(true)
    await act(async () =>
      view().querySelector<HTMLInputElement>('input[value="Trùng lặp"]')!.click(),
    )
    await act(async () => confirm().click())
    await waitFor(() => text().includes('Đã từ chối'))
  })

  it('mục người khác đang giữ: chỉ xem; đổi đối tượng thì nút chính thành chuyển bộ phận', async () => {
    await loginAs(ACCOUNTS.cs)
    await renderAt('/cs/moderation?status=in_progress&item=7')
    await waitFor(() => text().includes('Võ Quốc An đang xử lý bình luận này'))
    expect(text()).not.toContain('Trả lại hàng đợi')

    await moderationApi.claim(3)
    await renderAt('/cs/moderation?status=in_progress&item=3')
    await waitFor(() => !!view().querySelector('[role=radiogroup][aria-labelledby="h-target"]'))
    await clickByText('Vận chuyển', '[role=radio]')
    expect(text()).toContain('Hiện ở phản hồi dịch vụ')
    await clickByText('Chuyển bộ phận vận chuyển')
    await waitFor(() => text().includes('Đã đổi đối tượng phản hồi'))
  })

  it('luồng 3a: người khác vừa nhận mất → báo và sang mục kế tiếp', async () => {
    const me = await loginAs(ACCOUNTS.cs)
    await renderAt('/cs/moderation')
    await waitFor(() => !!detail() && detail()!.textContent!.includes('Galaxy A51'))
    await loginAs(ACCOUNTS.cs2)
    await moderationApi.claim(1)
    useAuthStore.getState().setSession({
      accessToken: me.access_token,
      expiresIn: me.expires_in,
      role: me.role,
    })
    await clickByText('Nhận xử lý')
    await waitFor(() => text().includes('Chuyên viên khác vừa thao tác'))
    await waitFor(() => count('Cần xử lý') === 4)
    await waitFor(() => Boolean(detail()) && !detail()!.textContent!.includes('Galaxy A51'))
  })

  it('lọc theo nhóm hết mục → trạng thái riêng; trả lại thì về hàng đợi', async () => {
    await loginAs(ACCOUNTS.cs)
    const router = await renderAt('/cs/moderation?status=in_progress&kind=irrelevant')
    await waitFor(() => text().includes('Không có bình luận khớp bộ lọc'))
    await clickByText('Tất cả nhóm')
    await waitFor(() => cards().length === 2 && text().includes('Trả lại hàng đợi'))
    await clickByText('Trả lại hàng đợi')
    await waitFor(() => text().includes('Đã trả bình luận về hàng đợi'))
    await waitFor(() => count('Cần xử lý') === 6)
    expect(router.state.location.search).toBe('?status=in_progress')
  })

  it('MH-18: đánh giá đã ở hàng đợi thì có trạng thái và liên kết', async () => {
    await loginAs(ACCOUNTS.cs)
    const router = await renderAt('/cs/reviews?q=Li%C3%AAn%20Qu%C3%A2n')
    await waitFor(() => text().includes('Mở trong hàng đợi sàng lọc'))
    await clickByText('Mở trong hàng đợi sàng lọc')
    await waitFor(() => router.state.location.pathname === '/cs/moderation')
    expect(router.state.location.search).toBe('?status=in_progress&item=6')
  })

  it('MH-18: CSKH chuyển một đánh giá vào hàng đợi kèm lý do', async () => {
    await loginAs(ACCOUNTS.cs)
    await renderAt('/cs/reviews?q=shop%20t%C6%B0%20v%E1%BA%A5n')
    await waitFor(() => text().includes('Chuyển vào hàng đợi'))
    await clickByText('Chuyển vào hàng đợi')
    await clickByText('Chuyển')
    await waitFor(() => text().includes('Mở trong hàng đợi sàng lọc'))
    expect((await moderationApi.list({ status: 'pending' })).counts.pending).toBe(6)
  })

  it('MH-18: quản lý ngành hàng không có phần hàng đợi', async () => {
    await loginAs(ACCOUNTS.category)
    await renderAt('/category/reviews')
    await waitFor(() => view().querySelectorAll('article').length > 0)
    await waitFor(() => text().includes('Đỗ Minh Quân'))
    expect(text()).not.toContain('hàng đợi')
  })
})
