/** Tiện ích cho biểu mẫu (react-hook-form + lỗi API theo Bảng C.2). */
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/api'

/**
 * Gắn lỗi theo trường từ phản hồi API (details) vào react-hook-form, để báo ngay dưới từng ô và giữ
 * nguyên dữ liệu đã nhập (Bảng C.2: VALIDATION_ERROR, EMAIL_EXISTS, SKU_EXISTS…).
 * Trả về true nếu đã gắn được ít nhất một lỗi theo trường.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  if (!(error instanceof ApiError)) return false
  let applied = false
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    if ((fields as readonly string[]).includes(key)) {
      setError(key as Path<T>, { type: 'server', message })
      applied = true
    }
  }
  return applied
}

/** Chỉ nhận đường dẫn nội bộ cho ?next= (chặn chuyển hướng ra ngoài, ví dụ //evil.com). */
export function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return null
  return next
}
