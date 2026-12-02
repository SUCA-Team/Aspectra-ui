/** Trang liên hệ: gửi email cho cửa hàng (đề xuất BS-47). */
import { useMutation } from '@tanstack/react-query'
import { http } from './client'
import type { ContactRequest, ContactResponse } from './types'

export const contactApi = {
  send: (body: ContactRequest) => http.post<ContactResponse>('/contact', body).then((r) => r.data),
}

/** 422 theo từng trường; 429 TOO_MANY_REQUESTS khi gửi quá nhiều trong một phút. */
export function useSendContact() {
  return useMutation({ mutationFn: contactApi.send })
}
