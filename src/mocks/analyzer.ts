/**
 * Bộ "phân tích" giả bằng từ khóa — thay cho UC-A1 khi chưa có mô hình, chỉ để có dữ liệu hiển thị
 * ở MH-04 và MH-11. KHÔNG phản ánh chất lượng mô hình thật.
 */
import type { AnalyzeAspect, AnalyzeResponse } from '@/api/types'
import type { AnalyzeResponseWire } from '@/api/wire'
import { ASPECT_LABELS, type AspectCode, type Polarity } from '@/constants/aspects'

/** Ngưỡng rà soát τ của phiên bản mô hình đầu tiên (báo cáo mục 5.3.6, Bảng 6.2). */
export const MOCK_TAU = 0.8

const KEYWORDS: [AspectCode, RegExp][] = [
  ['BATTERY', /pin|sạc/i],
  ['CAMERA', /camera|chụp|ảnh|quay/i],
  ['SCREEN', /màn hình|amoled/i],
  ['PERFORMANCE', /lag|giật|mượt|game|cấu hình|đơ|khựng/i],
  ['PRICE', /(?<!đánh )giá|tiền/i],
  ['DESIGN', /thiết kế|mỏng|nhẹ|mặt lưng/i],
  ['FEATURES', /vân tay|loa|face ?id|nfc/i],
  // Không bắt chữ "shop" đơn lẻ: TC-20 yêu cầu "xin chào shop" → không có khía cạnh nào.
  ['SER&ACC', /giao hàng|đóng gói|nhân viên|tư vấn|bảo hành|ốp lưng|tai nghe/i],
  ['STORAGE', /bộ nhớ|\d+ ?gb/i],
  ['GENERAL', /hài lòng|tuyệt vời|thất vọng|đáng mua/i],
]
const NEG = /mờ|tệ|chậm|lag|giật|nóng|tụt|kém|yếu|đơ|móp|thiếu|thất vọng|nhiễu|khựng/i
const NEU = /tạm|chấp nhận|bình thường|cũng được/i

export function fakeAnalyze(text: string): AnalyzeResponse {
  const sentences = text.split(/[.!?\n,;]+/)
  const out = new Map<AspectCode, AnalyzeAspect>()
  for (const sentence of sentences) {
    for (const [aspect, re] of KEYWORDS) {
      if (!re.test(sentence) || out.has(aspect)) continue
      const polarity: Polarity = NEG.test(sentence)
        ? 'negative'
        : NEU.test(sentence)
          ? 'neutral'
          : 'positive'
      const confidence = polarity === 'neutral' ? 0.66 : 0.88 + (sentence.length % 10) / 100
      out.set(aspect, { aspect, polarity, confidence, below_tau: confidence < MOCK_TAU })
    }
  }
  return { aspects: [...out.values()], truncated: text.length > 600, other_review: false }
}

/** Kết quả phân tích như `POST /analyze` của backend. */
export function toAnalyzeWire(res: AnalyzeResponse): AnalyzeResponseWire {
  return {
    aspects: res.aspects.map((a) => ({
      aspect_code: a.aspect,
      name_vi: ASPECT_LABELS[a.aspect],
      polarity: a.polarity,
      confidence: a.confidence,
      below_tau: a.below_tau,
    })),
    is_others: res.other_review,
    truncated: res.truncated,
  }
}
