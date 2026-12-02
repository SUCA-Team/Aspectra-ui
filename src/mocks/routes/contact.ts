/** Mock trang liên hệ (BS-47): kiểm tra dữ liệu và giới hạn số lượt, không gửi email thật. */
import { delay, http, HttpResponse } from 'msw'
import type { ContactRequest } from '@/api/types'
import { db, nextId } from '../db'
import { api, fail, readJson } from '../http'

const TOPICS = ['order', 'product', 'warranty', 'feedback', 'other']
const PER_MINUTE = 5

export const contactHandlers = [
  http.post(api('/contact'), async ({ request }) => {
    const body = await readJson<ContactRequest>(request)
    const details: Record<string, string> = {}
    if (!body.full_name?.trim()) details.full_name = 'Vui lòng nhập họ và tên'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email ?? '')) details.email = 'Email không hợp lệ'
    if (!TOPICS.includes(body.topic ?? '')) details.topic = 'Chọn chủ đề'
    const length = body.content?.trim().length ?? 0
    if (length < 10 || length > 2000) details.content = 'Nội dung từ 10 đến 2.000 ký tự'
    if (Object.keys(details).length)
      return fail(422, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ.', details)

    const now = Date.now()
    db.contactHits = db.contactHits.filter((t) => now - t < 60_000)
    if (db.contactHits.length >= PER_MINUTE) {
      const retry = Math.ceil((60_000 - (now - db.contactHits[0]!)) / 1000)
      return fail(429, 'TOO_MANY_REQUESTS', 'Bạn đã gửi quá nhiều lần.', undefined, {
        'Retry-After': String(retry),
      })
    }
    db.contactHits.push(now)
    await delay(400)
    return HttpResponse.json({ id: nextId('contact') }, { status: 202 })
  }),
]
