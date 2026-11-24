/**
 * Mười khía cạnh phân tích — khớp kiểu liệt kê `aspect_code` trong CSDL (báo cáo Bảng 5.37).
 * Thứ tự hiển thị theo thiết kế MH-02/MH-03.
 * Backend cũng trả danh sách này qua GET /aspects; hằng số ở đây dùng làm giá trị mặc định
 * và để có kiểu TypeScript chặt.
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

export const ASPECT_LABELS: Record<AspectCode, string> = {
  GENERAL: 'Đánh giá chung',
  PERFORMANCE: 'Hiệu năng',
  BATTERY: 'Pin',
  CAMERA: 'Camera',
  SCREEN: 'Màn hình',
  PRICE: 'Giá cả',
  DESIGN: 'Thiết kế',
  FEATURES: 'Tính năng',
  'SER&ACC': 'Dịch vụ & Phụ kiện',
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

/** Giới hạn độ dài văn bản phân tích tức thời (UC06, mục 5.3.3). */
export const ANALYZE_MAX_LENGTH = 1000
