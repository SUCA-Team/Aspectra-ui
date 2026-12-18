/**
 * Lớp chuyển đổi với dữ liệu đúng như backend thật trả (Aspectra-core, 18/12/2026: đủ điểm cuối
 * Giai đoạn 1). Kiểu `*Wire` sinh từ OpenAPI, nên dữ liệu mẫu ở đây sai dạng thì `tsc` báo.
 */
import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'
import {
  toCart,
  toDiff,
  toMockPayment,
  toMonitoring,
  toOrderDetail,
  toProductDetail,
  toProductSummary,
  toRecommendations,
  toRun,
  toSchedule,
} from './adapters'
import { toApiError } from './errors'
import type {
  CartOutWire,
  DiffOutWire,
  MockPayPageWire,
  MonitoringPointWire,
  OrderDetailWire,
  ProductCardWire,
  ProductDetailWire,
  RecommendationWire,
  RunOutWire,
} from './wire'

const card = {
  id: 3,
  name: 'Vexo V20',
  brand: 'Vexo',
  price: 6_990_000,
  image_url: null,
  avg_star: null,
  review_count: 0,
  brand_id: 12,
  stock: 50,
  is_new: false,
  top_praise: null,
  top_complaint: null,
} satisfies ProductCardWire

describe('Lớp chuyển đổi dữ liệu backend', () => {
  it('thẻ sản phẩm: hãng gom thành { id, name }; chưa có sao thì 0', () => {
    const p = toProductSummary(card)
    expect(p.brand).toEqual({ id: 12, name: 'Vexo' })
    expect(p.avg_star).toBe(0)
    expect(p.stock).toBe(50)
    expect(p.is_new).toBe(false)
    expect(p.top_praise).toBeNull()
  })

  it('chi tiết sản phẩm: khóa thông số của backend đổi sang nhãn tiếng Việt kèm đơn vị', () => {
    const detail: ProductDetailWire = {
      ...card,
      image_url: '/a.webp',
      sku: 'B01',
      description: null,
      images: [],
      specs: { man_hinh: '6,4" AMOLED', ram_gb: 8, rom_gb: 128, pin_mah: 4025, nfc: 'Có' },
      data_group: 'B',
      stock: 50,
      status: 'active',
    }
    const p = toProductDetail(detail)
    expect(p.brand).toEqual({ id: 12, name: 'Vexo' })
    expect(p.images).toEqual(['/a.webp'])
    expect(p.description).toBeNull()
    expect(p.specs).toEqual({
      'Màn hình': '6,4" AMOLED',
      RAM: '8 GB',
      'Bộ nhớ trong': '128 GB',
      Pin: '4025 mAh',
      nfc: 'Có',
    })
  })

  it('gợi ý: mảng của backend thành { items }; enough_data đảo thành insufficient_data', () => {
    const rec: RecommendationWire = {
      product: card,
      score: 0.81,
      enough_data: false,
      explanation: 'Sản phẩm còn ít đánh giá: …',
      aspects: [
        {
          code: 'BATTERY',
          smoothed_score: 0.8,
          positive_rate: 0.75,
          n_total: 20,
          enough_data: true,
        },
        {
          code: 'STORAGE',
          smoothed_score: 0.6,
          positive_rate: null,
          n_total: 0,
          enough_data: false,
        },
      ],
    }
    const { items } = toRecommendations([rec])
    expect(items[0]!.insufficient_data).toBe(true)
    expect(items[0]!.aspect_scores.map((a) => [a.aspect, a.n_pos])).toEqual([
      ['BATTERY', 15],
      ['STORAGE', 0],
    ])
  })

  it('giỏ hàng: dòng phẳng của backend thành sản phẩm lồng trong dòng', () => {
    const cart: CartOutWire = {
      lines: [
        {
          product_id: 3,
          name: 'Vexo V20',
          brand: 'Vexo',
          image_url: null,
          unit_price: 6_990_000,
          quantity: 2,
          line_total: 13_980_000,
          stock: 50,
          available: true,
        },
      ],
      item_count: 2,
      subtotal: 13_980_000,
    }
    const line = toCart(cart).lines[0]!
    expect(line.product).toMatchObject({
      id: 3,
      name: 'Vexo V20',
      stock: 50,
      brand: { name: 'Vexo' },
    })
  })

  it('trang thanh toán: QR lấy qr_content, nội dung chuyển khoản là mã đơn', () => {
    const page: MockPayPageWire = {
      payment_id: 9,
      order_id: 4,
      order_code: 'DH261201A3F09C',
      amount: 7_020_000,
      payment_status: 'pending',
      order_status: 'pending_payment',
      qr_content: 'ASPECTRA|MP1|DH261201A3F09C|7020000',
    }
    expect(toMockPayment(page)).toMatchObject({
      status: 'pending',
      transfer_content: 'DH261201A3F09C',
      qr_content: 'ASPECTRA|MP1|DH261201A3F09C|7020000',
    })
  })

  it('chi tiết đơn: thông tin nhận hàng gom lại; người thực hiện, mã đánh giá, hoàn tiền', () => {
    const order: OrderDetailWire = {
      id: 4,
      code: 'DH261201A3F09C',
      created_at: '2026-12-01T03:00:00Z',
      total: 7_020_000,
      status: 'delivered',
      payment_method: 'cod',
      payment_status: 'succeeded',
      item_count: 1,
      line_count: 1,
      first_item_name: 'Vexo V20',
      refund: null,
      subtotal: 6_990_000,
      shipping_fee: 30_000,
      recipient_name: 'Minh',
      phone: '0901234567',
      address: '1 Lê Lợi',
      note: null,
      cancel_reason: null,
      payment_id: 9,
      items: [
        {
          id: 1,
          product_id: 3,
          product_name: 'Vexo V20',
          unit_price: 6_990_000,
          quantity: 1,
          line_total: 6_990_000,
          image_url: null,
          reviewed: true,
          review_id: 21,
          can_review: false,
        },
      ],
      history: [
        {
          from_status: null,
          to_status: 'pending_confirmation',
          note: 'Đặt hàng',
          actor_name: 'Bạn',
          created_at: '2026-12-01T03:00:00Z',
        },
      ],
    }
    const o = toOrderDetail(order)
    expect(o.shipping).toEqual({
      recipient_name: 'Minh',
      phone: '0901234567',
      address: '1 Lê Lợi',
      note: null,
    })
    expect(o.items[0]).toMatchObject({ reviewed: true, review_id: 21, image_url: null })
    expect(o.history[0]!.actor).toBe('Bạn')
    expect(o.refund).toBeNull()
    expect(o.first_item_name).toBe('Vexo V20')
  })

  it('lượt chạy: tiến độ từ processed / total; lịch chạy bỏ phần giây', () => {
    const run: RunOutWire = {
      id: 7,
      model_version_id: 1,
      model_name: 'phobert-v2',
      scheduled: false,
      scope: 'all',
      status: 'running',
      triggered_by: 4,
      started_at: '2026-12-01T03:00:00Z',
      finished_at: null,
      published_at: null,
      processed: 2203,
      total: 8812,
    }
    expect(toRun(run)).toMatchObject({ model_id: 1, full_rerun: true, progress: 0.25 })
    expect(toRun({ ...run, status: 'published', processed: null, total: null }).progress).toBe(1)
    expect(
      toSchedule({
        enabled: true,
        interval_days: 1,
        run_time: '02:00:00',
        next_run_at: '2026-12-02T19:00:00Z',
        set_by: 4,
        updated_at: '2026-12-01T03:00:00Z',
      }),
    ).toEqual({
      enabled: true,
      interval_days: 1,
      run_time: '02:00',
      next_run_at: '2026-12-02T19:00:00Z',
    })
  })

  it('báo cáo khác biệt: mẫu đảo cực trải theo khía cạnh; bắt kiểm mẫu khi vượt ngưỡng', () => {
    const diff: DiffOutWire = {
      run_id: 7,
      compared_with_run_id: 6,
      products_rank_changed: 4,
      max_rank_change: 3,
      mean_rank_change: 1.5,
      top_changes: [{ aspect_code: 'BATTERY', old_top: 'Kestra K8', new_top: null }],
      entered_enough_data: [{ product: 'Tano C1', aspect_code: 'CAMERA' }],
      left_enough_data: [],
      reviews_compared: 100,
      reviews_flipped: 4,
      flip_rate: 0.04,
      flip_threshold: 0.03,
      flip_samples: [
        {
          review_id: 5,
          content: 'Pin ổn, camera mờ',
          changes: [
            { aspect_code: 'BATTERY', old: 'neutral', new: 'positive' },
            { aspect_code: 'CAMERA', old: 'positive', new: 'negative' },
          ],
        },
      ],
    }
    const d = toDiff(diff)
    expect(d.sample_check_required).toBe(true)
    expect(d.top_changes).toEqual([{ aspect: 'BATTERY', before: 'Kestra K8', after: '—' }])
    expect(d.flip_samples).toHaveLength(2)
    expect(d.enough_data_changes).toEqual([{ name: 'Tano C1', aspect: 'CAMERA', entered: true }])
  })

  it('chỉ số theo dõi: danh sách phẳng gom theo chỉ số, mỗi chuỗi lượt cũ trước', () => {
    const point = (run: number, day: string, metric: MonitoringPointWire['metric_code']) => ({
      run_id: run,
      run_started_at: `${day}T02:00:00+00:00`,
      metric_code: metric,
      value: 0.2,
      baseline: null,
      threshold: null,
      sample_size: 120,
      flagged: false,
    })
    // Backend xếp theo (started_at, metric_code); thử thứ tự lộn để chắc giao diện tự xếp.
    const m = toMonitoring([
      point(15, '2026-11-24', 'below_tau_rate'),
      point(14, '2026-11-23', 'latency_p95_ms'),
      point(14, '2026-11-23', 'below_tau_rate'),
    ])
    expect(Object.keys(m).sort()).toEqual(['below_tau_rate', 'latency_p95_ms'])
    expect(m.below_tau_rate!.map((p) => p.run_id)).toEqual([14, 15])
    expect(m.below_tau_rate![0]).not.toHaveProperty('metric_code')
    expect(m.prediction_psi).toBeUndefined()
  })

  it('lỗi của backend { error: { code, message, fields } } đổi về ApiError', () => {
    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 409,
      statusText: 'Conflict',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: {
        error: {
          code: 'OUT_OF_STOCK',
          message: 'Một số sản phẩm không đủ hàng: Vexo V20 (còn 0).',
          fields: { '3': 'requested 1, available 0' },
        },
      },
    })
    const e = toApiError(error)
    expect(e.status).toBe(409)
    expect(e.code).toBe('OUT_OF_STOCK')
    expect(e.message).toContain('Vexo V20')
    expect(e.fieldErrors).toEqual({ '3': 'requested 1, available 0' })
  })
})
