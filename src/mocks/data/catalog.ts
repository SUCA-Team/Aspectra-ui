/**
 * Dữ liệu giả cho danh mục — chép từ mock data trong file thiết kế (MH-01, MH-02, MH-03)
 * để giao diện khi dev trông giống bản thiết kế. KHÔNG phải số liệu của mô hình thật.
 * Đây là dữ liệu gốc bất biến; trạng thái thay đổi được (tồn kho, đơn hàng…) nằm ở src/mocks/db.ts.
 */
import type { AdminProduct, AspectStat, Brand, ProductDetail, Review } from '@/api/types'
import { ASPECT_CODES, type AspectCode, type Polarity } from '@/constants/aspects'
import { productImages } from './product-images'

export const BRANDS: Brand[] = [
  { id: 1, name: 'Samsung' },
  { id: 2, name: 'Apple' },
  { id: 3, name: 'Xiaomi' },
  { id: 4, name: 'Oppo' },
  { id: 5, name: 'Vsmart' },
]

const brandByName = (name: string) => BRANDS.find((b) => b.name === name)!

// [hãng, tên, giá, sao TB, số đánh giá, cờ] — thứ tự như MH-01
const RAW_PRODUCTS: [string, string, number, number, number, '' | 'out' | 'new'][] = [
  ['Apple', 'iPhone 11 64GB', 17_990_000, 4.7, 52, ''],
  ['Apple', 'iPhone 7 Plus 128GB', 6_990_000, 4.6, 60, ''],
  ['Apple', 'iPhone XR 64GB', 12_990_000, 4.5, 47, ''],
  ['Apple', 'iPhone 8 Plus 64GB', 9_990_000, 4.4, 39, ''],
  ['Samsung', 'Samsung Galaxy Note 10 Lite', 11_990_000, 4.4, 28, ''],
  ['Samsung', 'Samsung Galaxy A71', 8_490_000, 4.3, 25, ''],
  ['Xiaomi', 'Xiaomi Redmi Note 9S', 4_990_000, 4.3, 30, ''],
  ['Xiaomi', 'Xiaomi Mi 9T', 6_990_000, 4.3, 31, ''],
  ['Samsung', 'Samsung Galaxy A70', 7_290_000, 4.2, 61, ''],
  ['Samsung', 'Samsung Galaxy M31', 6_490_000, 4.2, 36, ''],
  ['Xiaomi', 'Xiaomi Redmi Note 8 Pro', 5_990_000, 4.2, 44, ''],
  ['Samsung', 'Samsung Galaxy A51 6GB/128GB', 6_290_000, 4.1, 58, ''],
  ['Oppo', 'Oppo Reno3', 8_490_000, 4.1, 35, ''],
  ['Vsmart', 'Vsmart Joy 3', 2_690_000, 4.0, 42, ''],
  ['Xiaomi', 'Xiaomi Redmi 9', 3_290_000, 4.0, 27, ''],
  ['Vsmart', 'Vsmart Live 4', 3_990_000, 4.0, 26, ''],
  ['Samsung', 'Samsung Galaxy A21s', 4_690_000, 3.9, 22, ''],
  ['Oppo', 'Oppo A31', 4_490_000, 3.9, 24, ''],
  ['Vsmart', 'Vsmart Active 3', 3_290_000, 3.9, 38, ''],
  ['Samsung', 'Samsung Galaxy A50', 4_490_000, 3.8, 18, 'out'],
  ['Oppo', 'Oppo A5 2020', 3_990_000, 3.8, 41, ''],
  ['Oppo', 'Oppo A9 2020', 5_990_000, 3.7, 33, ''],
  ['Samsung', 'Samsung Galaxy A31', 5_490_000, 0, 0, 'new'],
]

/**
 * Tồn kho cố định để test case tính được bằng tay (Bảng 5.56, 5.57):
 * A51 = 12 (TC-53), Redmi Note 9S = 5 (TC-29), A21s = 3 (TC-52), Vsmart Live 4 = 1 (TC-33),
 * A50 = 0 (hết hàng). Còn lại 15–30.
 */
const STOCK_BY_ID: Record<number, number> = { 7: 5, 12: 12, 16: 1, 17: 3, 20: 0, 23: 20 }

export const PRODUCTS: AdminProduct[] = RAW_PRODUCTS.map(
  ([brand, name, price, star, rv, flag], i) => ({
    id: i + 1,
    sku: `SP-${String(i + 1).padStart(4, '0')}`,
    name,
    brand: brandByName(brand),
    price,
    image_url: productImages(name)[0] ?? null,
    images: productImages(name),
    avg_star: star,
    review_count: rv,
    stock: flag === 'out' ? 0 : (STOCK_BY_ID[i + 1] ?? 15 + ((i * 7) % 16)),
    is_new: flag === 'new',
    status: 'active',
    description: null,
    specs: {
      'Màn hình': '6.5", Super AMOLED, Full HD+',
      Chip: 'Đang cập nhật',
      RAM: '6 GB',
      'Bộ nhớ trong': '128 GB',
      Pin: '4000 mAh',
    },
  }),
)

// ───────── Thống kê khía cạnh ─────────

/** Tham số làm mịn (báo cáo mục 7.3.3): C = 8, P_global theo từng khía cạnh. */
export const SMOOTHING_C = 8
export const P_GLOBAL: Record<AspectCode, number> = {
  GENERAL: 0.744,
  PERFORMANCE: 0.54,
  BATTERY: 0.5624,
  CAMERA: 0.577,
  SCREEN: 0.532,
  PRICE: 0.293,
  DESIGN: 0.717,
  FEATURES: 0.295,
  'SER&ACC': 0.695,
  STORAGE: 0.667,
}

export function smoothed(aspect: AspectCode, nPos: number, nTotal: number): number {
  return (nPos + SMOOTHING_C * P_GLOBAL[aspect]) / (nTotal + SMOOTHING_C)
}

// Điểm đã làm mịn (%) và số lượt nhắc theo MH-03, khóa theo tên sản phẩm.
type Short = 'GEN' | 'PERF' | 'BAT' | 'CAM' | 'SCR' | 'PRICE' | 'DES' | 'FEAT' | 'SER' | 'STO'
const SHORT: Record<Short, AspectCode> = {
  GEN: 'GENERAL',
  PERF: 'PERFORMANCE',
  BAT: 'BATTERY',
  CAM: 'CAMERA',
  SCR: 'SCREEN',
  PRICE: 'PRICE',
  DES: 'DESIGN',
  FEAT: 'FEATURES',
  SER: 'SER&ACC',
  STO: 'STORAGE',
}
const DESIGN_SCORES: Record<string, Record<Short, [number, number]>> = {
  'iPhone 7 Plus 128GB': {
    GEN: [88, 44],
    PERF: [90, 37],
    BAT: [41, 30],
    CAM: [85, 25],
    SCR: [66, 9],
    PRICE: [38, 14],
    DES: [80, 12],
    FEAT: [62, 18],
    SER: [74, 15],
    STO: [67, 3],
  },
  'Xiaomi Redmi Note 9S': {
    GEN: [79, 22],
    PERF: [63, 18],
    BAT: [84, 21],
    CAM: [60, 10],
    SCR: [58, 6],
    PRICE: [46, 13],
    DES: [70, 7],
    FEAT: [35, 11],
    SER: [71, 9],
    STO: [67, 1],
  },
  'Samsung Galaxy A71': {
    GEN: [78, 18],
    PERF: [58, 14],
    BAT: [71, 12],
    CAM: [79, 13],
    SCR: [74, 8],
    PRICE: [30, 10],
    DES: [76, 9],
    FEAT: [33, 9],
    SER: [70, 8],
    STO: [67, 0],
  },
  'Samsung Galaxy A70': {
    GEN: [75, 43],
    PERF: [50, 32],
    BAT: [82, 35],
    CAM: [61, 20],
    SCR: [69, 11],
    PRICE: [33, 17],
    DES: [73, 10],
    FEAT: [31, 19],
    SER: [72, 14],
    STO: [67, 2],
  },
  'Oppo A9 2020': {
    GEN: [70, 24],
    PERF: [47, 16],
    BAT: [55, 19],
    CAM: [58, 9],
    SCR: [60, 5],
    PRICE: [31, 9],
    DES: [79, 10],
    FEAT: [30, 10],
    SER: [69, 7],
    STO: [67, 1],
  },
  'Vsmart Joy 3': {
    GEN: [72, 30],
    PERF: [46, 22],
    BAT: [64, 24],
    CAM: [48, 11],
    SCR: [54, 6],
    PRICE: [52, 20],
    DES: [66, 6],
    FEAT: [29, 12],
    SER: [70, 9],
    STO: [67, 1],
  },
  'Xiaomi Mi 9T': {
    GEN: [80, 20],
    PERF: [82, 18],
    BAT: [70, 15],
    CAM: [76, 12],
    SCR: [78, 9],
    PRICE: [50, 11],
    DES: [74, 8],
    FEAT: [55, 9],
    SER: [68, 7],
    STO: [67, 1],
  },
  'Samsung Galaxy M31': {
    GEN: [76, 24],
    PERF: [52, 17],
    BAT: [88, 26],
    CAM: [62, 12],
    SCR: [72, 10],
    PRICE: [45, 12],
    DES: [64, 6],
    FEAT: [33, 10],
    SER: [70, 8],
    STO: [67, 2],
  },
  'Xiaomi Redmi Note 8 Pro': {
    GEN: [77, 30],
    PERF: [74, 24],
    BAT: [69, 22],
    CAM: [72, 16],
    SCR: [61, 9],
    PRICE: [58, 15],
    DES: [70, 9],
    FEAT: [38, 12],
    SER: [69, 10],
    STO: [67, 2],
  },
  'Oppo Reno3': {
    GEN: [74, 22],
    PERF: [57, 15],
    BAT: [60, 14],
    CAM: [81, 17],
    SCR: [70, 8],
    PRICE: [31, 12],
    DES: [82, 11],
    FEAT: [41, 9],
    SER: [71, 8],
    STO: [67, 1],
  },
  'Xiaomi Redmi 9': {
    GEN: [70, 17],
    PERF: [45, 13],
    BAT: [79, 16],
    CAM: [47, 8],
    SCR: [55, 5],
    PRICE: [61, 12],
    DES: [58, 5],
    FEAT: [33, 7],
    SER: [68, 6],
    STO: [67, 1],
  },
  'Vsmart Live 4': {
    GEN: [69, 16],
    PERF: [55, 11],
    BAT: [72, 13],
    CAM: [52, 9],
    SCR: [57, 6],
    PRICE: [57, 10],
    DES: [63, 6],
    FEAT: [32, 6],
    SER: [66, 5],
    STO: [67, 1],
  },
}

// Số khen / trung tính / chê thật của Galaxy A51 theo MH-02.
const A51_COUNTS: Record<AspectCode, [number, number, number]> = {
  GENERAL: [29, 3, 8],
  PERFORMANCE: [12, 2, 15],
  BATTERY: [16, 2, 9],
  CAMERA: [12, 2, 4],
  SCREEN: [12, 1, 1],
  PRICE: [5, 8, 2],
  DESIGN: [9, 1, 1],
  FEATURES: [5, 1, 10],
  'SER&ACC': [9, 0, 3],
  STORAGE: [2, 0, 0],
}

/** Sinh số giả ổn định theo id để mỗi lần tải lại đều ra cùng kết quả. */
function seeded(seed: number) {
  let x = seed * 9301 + 49297
  return () => {
    x = (x * 9301 + 49297) % 233280
    return x / 233280
  }
}

function buildStat(aspect: AspectCode, nPos: number, nNeu: number, nNeg: number): AspectStat {
  const nTotal = nPos + nNeu + nNeg
  const ratioNeg = nTotal > 0 ? nNeg / nTotal : 0
  return {
    aspect,
    n_pos: nPos,
    n_neu: nNeu,
    n_neg: nNeg,
    n_total: nTotal,
    smoothed_score: smoothed(aspect, nPos, nTotal),
    enough_data: nTotal >= 8,
    anomaly: nTotal >= 8 && ratioNeg > 0.5 ? 'high_negative' : 'none',
  }
}

export function aspectStatsFor(product: ProductDetail): AspectStat[] {
  if (product.review_count === 0) return ASPECT_CODES.map((a) => buildStat(a, 0, 0, 0))

  if (product.name.startsWith('Samsung Galaxy A51')) {
    return ASPECT_CODES.map((a) => buildStat(a, ...A51_COUNTS[a]))
  }

  const design = DESIGN_SCORES[product.name]
  const rand = seeded(product.id)
  return ASPECT_CODES.map((aspect) => {
    const short = (Object.keys(SHORT) as Short[]).find((k) => SHORT[k] === aspect)!
    const [scorePct, mentions] = design?.[short] ?? [
      Math.round(40 + rand() * 50),
      Math.round(rand() * product.review_count * 0.7),
    ]
    // Suy ngược số lượt khen từ điểm đã làm mịn: s·(n + C) − C·P.
    const nPos = Math.max(
      0,
      Math.min(
        mentions,
        Math.round((scorePct / 100) * (mentions + SMOOTHING_C) - SMOOTHING_C * P_GLOBAL[aspect]),
      ),
    )
    const rest = mentions - nPos
    const nNeu = Math.round(rest * (aspect === 'PRICE' ? 0.6 : 0.25))
    return buildStat(aspect, nPos, nNeu, rest - nNeu)
  })
}

// ───────── Đánh giá ─────────

type RawTag = [AspectCode, 'pos' | 'neg' | 'neu', 1?]
const POL: Record<RawTag[1], Polarity> = { pos: 'positive', neg: 'negative', neu: 'neutral' }

// [sao, nguồn, ngày, nội dung, nhãn] — từ MH-02
const RAW_REVIEWS: [number, 'user' | 'visfd', string | null, string, RawTag[]][] = [
  [
    2,
    'user',
    '2026-11-03',
    'Máy dùng được 2 tuần là bắt đầu giật lag khi chơi game, mở nhiều ứng dụng cùng lúc là đơ. Màn hình thì đẹp, xem phim rất thích.',
    [
      ['PERFORMANCE', 'neg'],
      ['SCREEN', 'pos'],
    ],
  ],
  [
    3,
    'user',
    '2026-10-28',
    'Pin trâu, dùng cả ngày thoải mái nhưng vân tay dưới màn hình nhận chậm, hay phải bấm lại. Chơi game lâu hơi nóng máy.',
    [
      ['BATTERY', 'pos'],
      ['FEATURES', 'neg'],
      ['PERFORMANCE', 'neg'],
    ],
  ],
  [
    3,
    'visfd',
    null,
    'Giao hàng nhanh, đóng gói cẩn thận. Cấu hình hơi yếu so với tầm giá, lướt mạng xã hội thỉnh thoảng bị khựng.',
    [
      ['SER&ACC', 'pos'],
      ['PERFORMANCE', 'neg'],
      ['PRICE', 'neu', 1],
    ],
  ],
  [
    3,
    'user',
    '2026-10-15',
    'Chơi Liên Quân mức đồ họa cao bị tụt khung hình, phải hạ cấu hình xuống mới mượt.',
    [['PERFORMANCE', 'neg']],
  ],
  [
    2,
    'visfd',
    null,
    'Máy nóng nhanh khi quay video, đôi lúc tự thoát ứng dụng.',
    [['PERFORMANCE', 'neg']],
  ],
  [
    5,
    'user',
    '2026-10-20',
    'Thiết kế mỏng nhẹ, mặt lưng bóng đẹp. Màn hình AMOLED rực rỡ, chơi game nhẹ vẫn mượt.',
    [
      ['DESIGN', 'pos'],
      ['SCREEN', 'pos'],
      ['PERFORMANCE', 'pos'],
    ],
  ],
  [
    4,
    'visfd',
    null,
    'Máy chạy ổn định cho nhu cầu cơ bản, pin hơn một ngày. Bộ nhớ 128GB dùng thoải mái.',
    [
      ['PERFORMANCE', 'pos'],
      ['BATTERY', 'pos'],
      ['STORAGE', 'pos'],
    ],
  ],
  [
    4,
    'user',
    '2026-10-12',
    'Camera chụp ban ngày đẹp, ban đêm hơi nhiễu. Giá này thì chấp nhận được.',
    [
      ['CAMERA', 'neu'],
      ['PRICE', 'pos'],
    ],
  ],
  [
    5,
    'user',
    '2026-10-09',
    'Shop tư vấn nhiệt tình, tặng kèm ốp lưng. Máy đẹp, rất hài lòng.',
    [
      ['SER&ACC', 'pos'],
      ['DESIGN', 'pos'],
      ['GENERAL', 'pos'],
    ],
  ],
  [
    2,
    'visfd',
    null,
    'Loa ngoài nhỏ, sạc chậm, mua về hơi thất vọng.',
    [
      ['FEATURES', 'neg'],
      ['GENERAL', 'neg'],
    ],
  ],
  // Nhãn Pin chê dưới ngưỡng τ — dùng cho tra cứu below_tau (TC-54).
  [
    3,
    'visfd',
    null,
    'Pin hơi tụt nhanh khi chơi game, chắc do mình dùng nhiều. Máy vẫn mượt.',
    [
      ['BATTERY', 'neg', 1],
      ['PERFORMANCE', 'pos'],
    ],
  ],
  // Nhãn Pin chê đạt ngưỡng τ: danh sách công khai chỉ lọc theo nhãn đạt ngưỡng, như backend.
  [
    2,
    'visfd',
    null,
    'Pin tụt nhanh quá, sáng sạc đầy tới chiều đã phải cắm sạc tiếp, sạc cũng lâu.',
    [['BATTERY', 'neg']],
  ],
]

/** Mock dùng chung một kho đánh giá mẫu cho mọi sản phẩm có đánh giá. */
export const REVIEWS: Review[] = RAW_REVIEWS.map(([star, source, date, content, tags], i) => ({
  id: i + 1,
  star,
  source,
  created_at: date,
  content,
  aspects: tags.map(([aspect, pol, unsure]) => ({
    aspect,
    polarity: POL[pol],
    confidence: unsure ? 0.58 : 0.93,
    below_tau: Boolean(unsure),
  })),
}))
