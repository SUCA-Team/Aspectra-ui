/**
 * Mười khía cạnh phân tích. Trong CSDL khía cạnh là bảng tra cứu `aspects` gồm mã, tên tiếng
 * Việt và thứ tự hiển thị (báo cáo mục 5.3.5), trả qua GET /aspects. Hằng số ở đây là giá trị
 * mặc định khi chưa tải xong và để có kiểu TypeScript chặt; nếu backend đổi tên hay thứ tự thì
 * ưu tiên dữ liệu từ API.
 */
export const ASPECT_CODES = [
  'GENERAL',
  'PERFORMANCE',
  'BATTERY',
  'CAMERA',
  'SCREEN',
  'PRICE',
  'DESIGN',
  'FEATURES',
  'SER&ACC',
  'STORAGE',
] as const

export type AspectCode = (typeof ASPECT_CODES)[number]

/**
 * Thứ tự hiển thị mặc định của bảng aspects (cột sort_order), theo danh sách mười khía cạnh ở mục
 * 3 của báo cáo và dữ liệu backend. Trang chọn khía cạnh (MH-03) vẽ ngay theo thứ tự này, để khi
 * GET /aspects trả về thì các nút không xếp lại làm bố cục xô lệch.
 */
export const ASPECT_DISPLAY_ORDER: readonly AspectCode[] = [
  'PERFORMANCE',
  'BATTERY',
  'CAMERA',
  'SCREEN',
  'PRICE',
  'DESIGN',
  'FEATURES',
  'SER&ACC',
  'STORAGE',
  'GENERAL',
]

export const ASPECT_LABELS: Record<AspectCode, string> = {
  GENERAL: 'Đánh giá chung',
  PERFORMANCE: 'Hiệu năng',
  BATTERY: 'Pin',
  CAMERA: 'Camera',
  SCREEN: 'Màn hình',
  PRICE: 'Giá cả',
  DESIGN: 'Thiết kế',
  FEATURES: 'Tính năng',
  'SER&ACC': 'Dịch vụ và Phụ kiện',
  STORAGE: 'Lưu trữ',
}

/** Nhãn rút gọn cho cột ma trận bảng điều khiển (MH-15). */
export const ASPECT_SHORT_LABELS: Record<AspectCode, string> = {
  GENERAL: 'Chung',
  PERFORMANCE: 'Hiệu năng',
  BATTERY: 'Pin',
  CAMERA: 'Camera',
  SCREEN: 'Màn hình',
  PRICE: 'Giá cả',
  DESIGN: 'Thiết kế',
  FEATURES: 'Tính năng',
  'SER&ACC': 'Dịch vụ',
  STORAGE: 'Lưu trữ',
}

export function isAspectCode(value: string): value is AspectCode {
  return (ASPECT_CODES as readonly string[]).includes(value)
}

/** Cực cảm xúc — kiểu liệt kê `polarity`. */
export const POLARITIES = ['positive', 'negative', 'neutral'] as const
export type Polarity = (typeof POLARITIES)[number]

export const POLARITY_META: Record<
  Polarity,
  { label: string; verb: string; symbol: string; pillClass: string; barClass: string }
> = {
  positive: { label: 'Khen', verb: 'khen', symbol: '+', pillClass: 'p-pos', barClass: 'bg-pos' },
  neutral: {
    label: 'Trung tính',
    verb: 'trung tính',
    symbol: '○',
    pillClass: 'p-neu',
    barClass: 'bg-neu',
  },
  negative: { label: 'Chê', verb: 'chê', symbol: '−', pillClass: 'p-neg', barClass: 'bg-neg' },
}

/**
 * Quy tắc nghiệp vụ hiển thị (báo cáo UC02 luồng 3a, UC04 luồng 6a, mục 7.3.3):
 * khía cạnh có dưới 8 lượt nhắc → "chưa đủ dữ liệu thống kê", không hiển thị tỉ lệ.
 * Backend trả cờ `enough_data`; hằng số này chỉ để hiển thị chữ cho người dùng.
 */
export const MIN_MENTIONS_FOR_STATS = 8

/** Giới hạn độ dài văn bản phân tích tức thời (UC06, mục 5.3.3) và nội dung đánh giá (UC10). */
export const ANALYZE_MAX_LENGTH = 1000
export const REVIEW_MAX_LENGTH = 1000

/**
 * Cờ bất thường theo IQR (anomaly_flag). Không dùng màu làm tín hiệu duy nhất (mục 5.3.8):
 * mỗi cờ có ký hiệu riêng theo Bảng D.1. Hiển thị cảnh báo thuộc Giai đoạn 2 (UC13).
 */
export const ANOMALY_META = {
  none: { label: '', symbol: '' },
  high_negative: { label: 'Chê bất thường', symbol: '▲' },
  low_negative: { label: 'Tốt bất thường', symbol: '★' },
} as const
export type AnomalyFlagCode = keyof typeof ANOMALY_META

/** Bộ lọc thời gian của bảng điều khiển (Bảng C.1: period). */
export const DASHBOARD_PERIODS = ['7d', '30d', '90d', 'all'] as const
export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number]
export const DASHBOARD_PERIOD_LABELS: Record<DashboardPeriod, string> = {
  '7d': '7 ngày',
  '30d': '30 ngày',
  '90d': '90 ngày',
  all: 'Toàn bộ',
}
