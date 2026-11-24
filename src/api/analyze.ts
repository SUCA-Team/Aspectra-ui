/** UC06 — phân tích tức thời một đoạn văn bản. Kết quả không được lưu ở backend. */
import { useMutation } from '@tanstack/react-query'
import { http } from './client'
import type { AnalyzeRequest, AnalyzeResponse } from './types'

export const analyzeApi = {
  analyze: (body: AnalyzeRequest) =>
    http.post<AnalyzeResponse>('/analyze', body).then((r) => r.data),
}

/**
 * Dùng mutation vì đây là thao tác người dùng chủ động bấm "Phân tích".
 * Lỗi thường gặp: 422 TEXT_INVALID (rỗng / quá 1.000 ký tự), 429 vượt 10 lượt/phút.
 */
export function useAnalyze() {
  return useMutation({ mutationFn: analyzeApi.analyze })
}
