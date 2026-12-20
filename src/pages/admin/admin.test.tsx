/**
 * Phase F — khu quản trị hệ thống: MH-21 tài khoản (UC19), MH-22 mô hình (UC20),
 * MH-23 phân tích lại và phê duyệt (UC21–UC23; TC-57 → TC-59 ở mức giao diện).
 */
import { http, HttpResponse } from 'msw'
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { BASE_RUN_ID, db } from '@/mocks/db'
import { api } from '@/mocks/http'
import { monitoringFor } from '@/mocks/monitoring'
import { server } from '@/test/setup'
import { ACCOUNTS, loginAs } from '@/test/helpers'
import { clickByText, renderAt, text, typeInto, view, waitFor } from '@/test/render-app'

const rowOf = (needle: string) =>
  [...view().querySelectorAll('tbody tr')].find((r) => r.textContent!.includes(needle))!
const byLabel = (label: string) => {
  const el = [...view().querySelectorAll('label')].find((l) => l.textContent!.startsWith(label))!
  return view().querySelector<HTMLInputElement>(`#${CSS.escape(el.htmlFor)}`)!
}

describe('MH-21 Tài khoản và phân quyền', () => {
  it('không thao tác trên tài khoản của chính mình; tạo nhân viên với mật khẩu ban đầu; nhật ký ghi lại', async () => {
    await loginAs(ACCOUNTS.admin)
    await renderAt('/admin/accounts')
    await waitFor(() => !!rowOf('admin@aspectra.test'))
    await waitFor(() => rowOf('admin@aspectra.test').textContent!.includes('Tài khoản của bạn'))
    expect(rowOf('admin@aspectra.test').querySelector('button')).toBeNull()

    await clickByText('+ Tạo tài khoản nhân viên')
    await typeInto(byLabel('Họ và tên'), 'Võ Thị Mai')
    await typeInto(byLabel('Email công việc'), 'mai@aspectra.test')
    await typeInto(byLabel('Mật khẩu ban đầu'), '123')
    await clickByText('Tạo tài khoản')
    await waitFor(() => text().includes('Mật khẩu ban đầu tối thiểu 8 ký tự'))
    await typeInto(byLabel('Mật khẩu ban đầu'), 'batdau2026')
    await clickByText('Tạo tài khoản')
    await waitFor(() => text().includes('Đã tạo tài khoản mai@aspectra.test'))
    await waitFor(() => !!rowOf('mai@aspectra.test'))
    await waitFor(() =>
      view()
        .querySelector('[aria-labelledby="h-audit"]')!
        .textContent!.includes('Lê Hoàng Nam tạo'),
    )
  })

  it('tài khoản và nhật ký phân trang, sắp xếp riêng, không ảnh hưởng nhau', async () => {
    await loginAs(ACCOUNTS.admin)
    const router = await renderAt('/admin/accounts')
    await waitFor(() => !!rowOf('admin@aspectra.test'))
    await clickByText('Tài khoản', 'thead button')
    await waitFor(() => router.state.location.search === '?sort=full_name&order=asc')
    const names = () =>
      [...view().querySelectorAll('tbody tr strong')].map((e) => e.textContent!.trim())
    await waitFor(() => {
      const list = names()
      return list.join() === [...list].sort((a, b) => a.localeCompare(b, 'vi')).join()
    })
    await waitFor(() => !!view().querySelector('nav[aria-label="Phân trang nhật ký"]'))
    const audit = view().querySelector('[aria-labelledby="h-audit"]')!
    const [sortBar, size] = [...audit.querySelectorAll('select')]
    await act(async () => {
      sortBar!.value = 'created_at:asc'
      sortBar!.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await waitFor(() => router.state.location.search.includes('log_sort=created_at&log_order=asc'))
    await act(async () => {
      size!.value = '20'
      size!.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await waitFor(() => router.state.location.search.includes('log_size=20'))
    expect(router.state.location.search).toContain('sort=full_name')
  })

  it('khóa tài khoản có bước xác nhận; mở khóa; đổi vai trò', async () => {
    await loginAs(ACCOUNTS.admin)
    await renderAt('/admin/accounts')
    await waitFor(() => !!rowOf('banhang@aspectra.test'))
    await act(async () =>
      [...rowOf('banhang@aspectra.test').querySelectorAll('button')]
        .find((b) => b.textContent === 'Khóa')!
        .click(),
    )
    await waitFor(() => !!view().querySelector('[role=alertdialog]'))
    await clickByText('Xác nhận khóa')
    await waitFor(() => rowOf('banhang@aspectra.test').textContent!.includes('Đã khóa'))
    await act(async () =>
      [...rowOf('banhang@aspectra.test').querySelectorAll('button')]
        .find((b) => b.textContent === 'Mở khóa')!
        .click(),
    )
    await waitFor(() => rowOf('banhang@aspectra.test').textContent!.includes('Hoạt động'))

    await act(async () =>
      [...rowOf('cskh@aspectra.test').querySelectorAll('button')]
        .find((b) => b.textContent === 'Đổi vai trò')!
        .click(),
    )
    const select = rowOf('cskh@aspectra.test').querySelector('select')!
    await act(async () => {
      select.value = 'category_manager'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await act(async () =>
      [...rowOf('cskh@aspectra.test').querySelectorAll('button')]
        .find((b) => b.textContent === 'Lưu')!
        .click(),
    )
    await waitFor(() => rowOf('cskh@aspectra.test').textContent!.includes('Quản lý ngành hàng'))
  })
})

describe('MH-22 Mô hình phân tích', () => {
  it('tham số T, τ, C; số đánh giá có phần người viết sửa so với mốc 780; khôi phục phiên bản cũ có xác nhận', async () => {
    // Dữ liệu mẫu chỉ có v1.0 đang hoạt động và ứng viên v1.1; chuyển v1.1 sang ngừng dùng để thử khôi phục.
    db.models.find((m) => m.name === 'v1.1')!.status = 'retired'
    await loginAs(ACCOUNTS.admin)
    await renderAt('/admin/models')
    await waitFor(() => text().includes('Tham số vận hành'))
    expect(text()).toContain('Đang hoạt động: v1.0')
    expect(text()).toContain('F1 nhận diện theo khía cạnh · v1.0')
    expect(text()).toContain('121,5 ms')
    expect(text()).toContain('0,59')
    expect(text()).toContain('132 / 780')
    expect(text()).toContain('0,80')
    expect(text()).toContain('8 (mọi khía cạnh)')
    expect(text()).not.toContain('Ngoài ngưỡng')
    // F1 cảm xúc của v1.0 là số trung bình ba hạt giống (Bảng 7.1), ghi kèm để không hiểu nhầm.
    expect(text()).toContain('F1 cảm xúc 0,66 (trung bình ba hạt giống)')
    expect(rowOf('v1.0').textContent).toContain('trung bình ba hạt giống')
    expect(rowOf('v1.1').textContent).not.toContain('hạt giống')

    await act(async () =>
      [...rowOf('v1.1').querySelectorAll('button')]
        .find((b) => b.textContent === 'Khôi phục')!
        .click(),
    )
    await clickByText('Xác nhận khôi phục')
    await waitFor(() => rowOf('v1.1').textContent!.includes('Ứng viên'))
  })

  it('chỉ số vận hành ngoài ngưỡng được đánh dấu (nhãn dưới τ ngoài 17,73–27,73%, P95 trên 150 ms)', async () => {
    // Chỉ số vận hành là giá trị ở lượt batch gần nhất của chuỗi theo dõi (như backend thật).
    const active = db.models.find((m) => m.status === 'active')!
    const points = monitoringFor(active.id, db.runs)
    const latest = Math.max(...points.map((p) => p.run_id))
    const override: Record<string, number> = { below_tau_rate: 0.3, latency_p95_ms: 180 }
    server.use(
      http.get(api('/admin/models/:id/monitoring'), () =>
        HttpResponse.json(
          points.map((p) =>
            p.run_id === latest && p.metric_code in override
              ? { ...p, value: override[p.metric_code] }
              : p,
          ),
        ),
      ),
    )
    await loginAs(ACCOUNTS.admin)
    await renderAt('/admin/models')
    await waitFor(() => text().includes('⚠ Ngoài ngưỡng · Khoảng mục tiêu 17,73–27,73%'))
    expect(text()).toContain('⚠ Ngoài ngưỡng · Phân vị 95 · mục tiêu dưới 150 ms (NF-03)')
  })

  it('chỉ số theo dõi qua các lượt (Bảng 5.55): mỗi chỉ số một biểu đồ, đọc bằng bàn phím, xem dạng bảng', async () => {
    await loginAs(ACCOUNTS.admin)
    await renderAt('/admin/models')
    await waitFor(() => view().querySelectorAll('[aria-roledescription="biểu đồ"]').length === 6)
    expect(text()).toContain('Chỉ số theo dõi · v1.0')
    expect(text()).toContain('34 lượt, từ 21/10/2026 đến 23/11/2026')
    expect(text()).toContain(`Lượt mới nhất #${BASE_RUN_ID} (23/11/2026): không chỉ số nào bật cờ.`)
    expect(text()).toContain('Nền 22,73% · cờ khi ngoài 17,73% – 27,73%')
    expect(text()).toContain('Nền 121,5 ms · cờ khi trên 150,0 ms')
    expect(text()).toContain('có từ Giai đoạn 2')
    expect(text()).not.toContain('bật cờ hai lượt liên tiếp')

    const oov = view().querySelector<SVGSVGElement>('[aria-label^="Tỉ lệ từ ngoài từ vựng"]')!
    expect(oov.getAttribute('aria-label')).toContain('1 lượt bật cờ')
    await act(async () => oov.focus())
    await waitFor(() => text().includes(`Lượt ${BASE_RUN_ID}, 23/11/2026:`))
    await act(async () => {
      oov.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    })
    await waitFor(() => text().includes('Lượt 14, 21/10/2026:'))

    await clickByText('Bảng số liệu')
    await waitFor(() => !!rowOf('#32'))
    expect(rowOf('#32').textContent).toContain('⚠ 2,91%Bật cờ')
    expect(rowOf('#36').textContent).toContain('Chưa đủ mẫu')
    expect(rowOf('#14').textContent).toContain('Chưa có nền')
  })

  it('chỉ số có nhãn bật cờ hai lượt liên tiếp: báo đủ một tình huống mở chu kỳ QT-04', async () => {
    const active = db.models.find((m) => m.status === 'active')!
    // Hai lượt gần nhất có tỉ lệ người viết sửa vượt ngưỡng.
    const points = monitoringFor(active.id, db.runs)
    const threshold = points.findLast((p) => p.metric_code === 'author_correction_rate')!.threshold!
    expect(threshold).toBeGreaterThan(0.09)
    await loginAs(ACCOUNTS.admin)
    server.use(
      http.get(api('/admin/models/:id/monitoring'), () =>
        HttpResponse.json(
          points.map((p) =>
            p.metric_code === 'author_correction_rate' && p.run_id >= BASE_RUN_ID - 1
              ? { ...p, value: threshold + 0.02, flagged: true }
              : p,
          ),
        ),
      ),
    )
    await renderAt('/admin/models')
    await waitFor(() => text().includes('bật cờ hai lượt liên tiếp'))
    expect(text()).toContain(`(#${BASE_RUN_ID - 1}, #${BASE_RUN_ID})`)
    expect(text()).toContain('(hiện 132)')
  })
})

describe('MH-23 Phân tích lại và phê duyệt', () => {
  it('điểm duyệt 1 → chạy lại → điểm duyệt 2 khóa nút tới khi xác nhận đã kiểm mẫu → đã công bố', async () => {
    await loginAs(ACCOUNTS.admin)
    await renderAt('/admin/runs')
    await waitFor(() => text().includes('Điểm duyệt 1 · So sánh trên tập kiểm thử'))
    expect(text()).toContain('Cập nhật mô hình v1.0 → v1.1')
    await clickByText('Duyệt đưa vào vận hành')
    await waitFor(() => !!view().querySelector('[role=alertdialog]'))
    await clickByText('Xác nhận')

    await waitFor(() => text().includes('Điểm duyệt 2 · Báo cáo khác biệt'), 5000)
    expect(text()).toContain('⚠ Vượt ngưỡng · cần kiểm tay mẫu')
    const publish = [...view().querySelectorAll('button')].find(
      (b) => b.textContent === 'Duyệt công bố',
    )!
    expect(publish.disabled).toBe(true)
    await act(async () => view().querySelector<HTMLInputElement>('input[type=checkbox]')!.click())
    expect(publish.disabled).toBe(false)
    await act(async () => publish.click())
    await clickByText('Xác nhận')
    await waitFor(() => text().includes(`✓ Đã công bố lượt #${BASE_RUN_ID + 1}`))
  })

  it('đổi lịch chạy (chu kỳ theo ngày, giờ chạy); chạy phân tích đánh giá mới ngay', async () => {
    await loginAs(ACCOUNTS.admin)
    await renderAt('/admin/runs')
    await waitFor(() => text().includes('Lịch tự động: 02:00, hằng ngày'))
    expect(text()).toContain('Lần kế tiếp:')
    await clickByText('Đổi lịch')
    await typeInto(
      view().querySelector<HTMLInputElement>('input[aria-label="Chu kỳ (ngày)"]')!,
      '7',
    )
    await typeInto(view().querySelector<HTMLInputElement>('input[type=time]')!, '03:30')
    await clickByText('Lưu lịch')
    await waitFor(() => text().includes('Lịch tự động: 03:30, 7 ngày một lần'))

    await clickByText('Chạy phân tích ngay')
    await waitFor(() => /Đã chạy và công bố lượt #\d+/.test(text()))
  })
})
