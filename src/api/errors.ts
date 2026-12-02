import { isAxiosError } from 'axios'
import type { ApiErrorBody } from './types'
import type { ErrorResponseWire } from './wire'

/**
 * Lỗi API đã chuẩn hóa. Mọi lỗi từ backend đều được đổi về lớp này để component chỉ
 * cần đọc `status`, `code`, `message`, `fieldErrors`.
 *
 * Ý nghĩa mã trạng thái (mục 5.3.7): 401 chưa đăng nhập / token hỏng; 403 sai vai trò;
 * 404 không tìm thấy; 409 xung đột (email đã tồn tại); 422 dữ liệu không hợp lệ;
 * 429 vượt giới hạn số lượt, kèm Retry-After.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors: Record<string, string>
  /** Số giây phải chờ khi bị 429. */
  readonly retryAfter: number | null

  constructor(init: {
    status: number
    code: string
    message: string
    fieldErrors?: Record<string, string>
    retryAfter?: number | null
  }) {
    super(init.message)
    this.name = 'ApiError'
    this.status = init.status
    this.code = init.code
    this.fieldErrors = init.fieldErrors ?? {}
    this.retryAfter = init.retryAfter ?? null
  }
}

const FALLBACK_MESSAGES: Record<number, string> = {
  0: 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu.',
  409: 'Dữ liệu bị trùng hoặc xung đột.',
  422: 'Dữ liệu chưa hợp lệ.',
  429: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.',
  500: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
}

/** Lỗi 422 mặc định của FastAPI: { detail: [{ loc: [...], msg, type }] }. */
interface FastApiValidationBody {
  detail: { loc: (string | number)[]; msg: string; type: string }[] | string
}

/** Cấu trúc lỗi của backend (core/errors.py): { error: { code, message, fields } }. */
function isWireErrorBody(body: unknown): body is ErrorResponseWire {
  if (typeof body !== 'object' || body === null || !('error' in body)) return false
  const inner = (body as { error: unknown }).error
  return typeof inner === 'object' && inner !== null && 'code' in inner && 'message' in inner
}

/** Cấu trúc cũ { code, message, details }, giữ để đọc được cả hai. */
function isApiErrorBody(body: unknown): body is ApiErrorBody {
  return typeof body === 'object' && body !== null && 'code' in body && 'message' in body
}

function isFastApiBody(body: unknown): body is FastApiValidationBody {
  return typeof body === 'object' && body !== null && 'detail' in body
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (isAxiosError(error)) {
    const status = error.response?.status ?? 0
    const body: unknown = error.response?.data
    const retryHeader = error.response?.headers?.['retry-after']
    const retryAfter = retryHeader ? Number(retryHeader) : null
    const fallback = FALLBACK_MESSAGES[status] ?? FALLBACK_MESSAGES[500]!

    if (isWireErrorBody(body)) {
      return new ApiError({
        status,
        code: body.error.code,
        message: body.error.message || fallback,
        fieldErrors: body.error.fields ?? undefined,
        retryAfter,
      })
    }

    if (isApiErrorBody(body)) {
      return new ApiError({
        status,
        code: body.code,
        message: body.message || fallback,
        fieldErrors: body.details,
        retryAfter,
      })
    }

    // Phòng trường hợp backend chưa bọc lỗi theo cấu trúc chung.
    if (isFastApiBody(body)) {
      const fieldErrors: Record<string, string> = {}
      if (Array.isArray(body.detail)) {
        for (const item of body.detail) {
          const field = item.loc.filter((part) => part !== 'body' && part !== 'query').join('.')
          if (field) fieldErrors[field] = item.msg
        }
      }
      return new ApiError({
        status,
        code: status === 422 ? 'VALIDATION_ERROR' : `HTTP_${status}`,
        message: typeof body.detail === 'string' ? body.detail : fallback,
        fieldErrors,
        retryAfter,
      })
    }

    return new ApiError({
      status,
      code: status === 0 ? 'NETWORK_ERROR' : `HTTP_${status}`,
      message: fallback,
      retryAfter,
    })
  }

  return new ApiError({
    status: 0,
    code: 'UNKNOWN',
    message: error instanceof Error ? error.message : FALLBACK_MESSAGES[500]!,
  })
}
