import { afterEach, describe, expect, it, vi } from 'vitest'
import { createIdempotencyKey } from './orders'

// Backend nhận Idempotency-Key kiểu uuid (Aspectra-core: `Header(alias="Idempotency-Key")` là uuid.UUID).
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('createIdempotencyKey', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('tạo uuid v4 khác nhau mỗi lần', () => {
    const a = createIdempotencyKey()
    const b = createIdempotencyKey()
    expect(a).toMatch(UUID_V4)
    expect(b).toMatch(UUID_V4)
    expect(a).not.toBe(b)
  })

  it('vẫn tạo được khi trang mở qua http thường (không có crypto.randomUUID)', () => {
    // Trình duyệt chỉ có randomUUID ở ngữ cảnh an toàn (https, localhost). Mở bằng địa chỉ mạng
    // nội bộ, ví dụ điện thoại vào http://192.168.x.x:5173, thì chỉ còn getRandomValues.
    const real = globalThis.crypto
    vi.stubGlobal('crypto', { getRandomValues: real.getRandomValues.bind(real) })
    const keys = new Set(Array.from({ length: 50 }, () => createIdempotencyKey()))
    expect(keys.size).toBe(50)
    for (const k of keys) expect(k).toMatch(UUID_V4)
  })
})
