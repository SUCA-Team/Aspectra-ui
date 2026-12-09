/** So sánh sản phẩm (UC05, A1): chọn máy, khung chọn ở đáy, bảng so sánh. */
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import type { AspectStat } from '@/api'
import { bestIndex, parseCompareIds, specDiffers, specKeys } from '@/lib/compare'
import { useCompareStore } from '@/stores/compare-store'
import { clickByText, renderAt, text, typeInto, view, waitFor } from '@/test/render-app'
import { PRODUCTS } from '@/test/helpers'

const toggle = (name: string) =>
  view().querySelector<HTMLButtonElement>(`button[aria-label$="o sánh: ${name}"]`)!
const tray = () => view().querySelector('section[aria-label="Máy đang chọn để so sánh"]')
const table = () => view().querySelector('[role=table]')

describe('Chọn máy để so sánh', () => {
  it('thêm từ thẻ: khung hiện máy, từ hai máy mới có nút So sánh; máy thứ tư bị từ chối kèm lời nhắc', async () => {
    const router = await renderAt('/?sort=rating')
    await waitFor(() => !!toggle('iPhone 7 Plus'))
    expect(tray()).toBeNull()
    await act(async () => toggle('iPhone 7 Plus').click())
    await waitFor(() => Boolean(tray()?.textContent!.includes('iPhone 7 Plus')))
    expect(tray()!.textContent).toContain('Chọn thêm máy để so sánh')
    for (const name of ['Tano C1', 'Kestra Neo 3', 'Orbis Go'])
      await act(async () => toggle(name).click())
    expect(useCompareStore.getState().ids).toHaveLength(3)
    expect(tray()!.textContent).toContain('Đã đủ 3 máy')
    await act(async () => toggle('Tano C1').click())
    expect(useCompareStore.getState().ids).toEqual([PRODUCTS.IPHONE_7_PLUS, PRODUCTS.NEO_3])
    await clickByText('So sánh 2 máy')
    await waitFor(() => router.state.location.search === '?ids=8,15')
    expect(tray()).toBeNull()
  })

  it('thu gọn thành nút nhỏ; xóa hết thì mất khung', async () => {
    useCompareStore.setState({ ids: [PRODUCTS.IPHONE_7_PLUS, PRODUCTS.NEO_3] })
    await renderAt('/')
    await waitFor(() => !!tray())
    await clickByText('Thu gọn')
    expect(tray()).toBeNull()
    await clickByText('So sánh (2)', 'button')
    await clickByText('Xóa hết')
    expect(tray()).toBeNull()
    expect(text()).not.toContain('So sánh (')
  })
})

describe('Trang so sánh', () => {
  it('mười khía cạnh kèm điểm, tỉ lệ khen, số lượt; khía cạnh thiếu dữ liệu không đem so; lọc thông số khác nhau', async () => {
    await renderAt('/compare?ids=8,3,9')
    await waitFor(() => !!table())
    const rows = [...table()!.querySelectorAll('[role=row]')].map((r) => r.textContent!)
    expect(rows.some((r) => /^Pin.*điểm.*khen · \d+ lượt/.test(r))).toBe(true)
    // Thiết kế của Galaxy A51 chỉ 3 lượt nhắc.
    expect(rows.find((r) => r.startsWith('Thiết kế'))).toContain('Chưa đủ · 3 lượt')
    expect(text()).toContain('★ Cao nhất')
    const specRows = () => table()!.querySelectorAll('section:last-of-type [role=row]').length
    const all = specRows()
    await act(async () =>
      [...view().querySelectorAll<HTMLInputElement>('input[type=checkbox]')].at(-1)!.click(),
    )
    expect(specRows()).toBeLessThanOrEqual(all)
  })

  it('bỏ một máy, thêm máy khác bằng ô tìm; khung chọn ở trang khác theo sau', async () => {
    const router = await renderAt('/compare?ids=8,3')
    await waitFor(() => !!table())
    await act(async () =>
      view()
        .querySelector<HTMLButtonElement>('button[aria-label="Bỏ iPhone 7 Plus khỏi so sánh"]')!
        .click(),
    )
    await waitFor(() => router.state.location.search === '?ids=3')
    await waitFor(() => !!view().querySelector('input[placeholder="Tên máy"]'))
    await typeInto(
      view().querySelector<HTMLInputElement>('input[placeholder="Tên máy"]')!,
      'tano c',
    )
    await waitFor(() =>
      [...view().querySelectorAll('button')].some((b) => b.textContent!.startsWith('Tano C1')),
    )
    await clickByText(/^Tano C1/, 'button')
    await waitFor(() => router.state.location.search === '?ids=3%2C29')
    expect(useCompareStore.getState().ids).toEqual([PRODUCTS.A51, PRODUCTS.TANO_C1])
  })

  it('chưa chọn máy nào thì có ô tìm; máy không tồn tại thì báo và bỏ được', async () => {
    await renderAt('/compare')
    await waitFor(() => text().includes('Chưa chọn máy nào'))
    const router = await renderAt('/compare?ids=3,9999')
    await waitFor(() => text().includes('Có máy không còn trong danh mục'))
    await clickByText('Bỏ máy đó')
    await waitFor(() => router.state.location.search === '?ids=3')
    await waitFor(() => !!table())
  })
})

describe('Tính toán so sánh', () => {
  const stat = (smoothed_score: number, enough_data = true) =>
    [{ aspect: 'BATTERY', smoothed_score, enough_data } as AspectStat] as AspectStat[]
  it('máy cao nhất: cần hai máy đủ dữ liệu, bằng điểm thì không có', () => {
    expect(bestIndex([stat(0.7), stat(0.82), stat(0.9, false)], 'BATTERY')).toBe(1)
    expect(bestIndex([stat(0.7), stat(0.9, false)], 'BATTERY')).toBeNull()
    expect(bestIndex([stat(0.801), stat(0.804)], 'BATTERY')).toBeNull()
  })
  it('đọc danh sách máy và thông số', () => {
    expect(parseCompareIds('1,12,12,abc,-1,8,9')).toEqual([1, 12, 8])
    expect(parseCompareIds(null)).toEqual([])
    const specs: Record<string, string>[] = [
      { RAM: '6 GB', Pin: '4000' },
      { RAM: '6 GB', Chip: 'A' },
    ]
    expect(specKeys(specs)).toEqual(['RAM', 'Pin', 'Chip'])
    expect(specDiffers(specs, 'RAM')).toBe(false)
    expect(specDiffers(specs, 'Pin')).toBe(true)
  })
})
