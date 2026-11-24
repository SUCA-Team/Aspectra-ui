/** Mock UC07, UC08: đăng ký, đăng nhập, đăng xuất, thông tin người dùng hiện tại. */
import { delay, http, HttpResponse } from 'msw'
import type { LoginRequest, RegisterRequest } from '@/api/types'
import { db, nextId, nowIso } from '../db'
import { api, currentUser, fail, readJson, tokenOf } from '../http'

export function issueToken(userId: number) {
  const token = `mock-token-${userId}-${nextId('token')}`
  db.tokens.set(token, userId)
  return token
}

/** Hủy mọi phiên của một tài khoản — dùng khi khóa tài khoản (UC19 bước 4). */
export function revokeAllTokens(userId: number) {
  for (const [token, id] of db.tokens) if (id === userId) db.tokens.delete(token)
}

export const authHandlers = [
  http.post(api('/auth/register'), async ({ request }) => {
    const body = await readJson<RegisterRequest>(request)
    const details: Record<string, string> = {}
    if (!body.email?.includes('@')) details.email = 'Email không hợp lệ'
    if (!body.password || body.password.length < 8) details.password = 'Mật khẩu tối thiểu 8 ký tự'
    if (!body.full_name?.trim()) details.full_name = 'Vui lòng nhập họ tên'
    if (Object.keys(details).length) {
      return fail(422, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ.', details)
    }
    if (db.users.some((u) => u.email === body.email)) {
      return fail(409, 'EMAIL_EXISTS', 'Email đã được sử dụng.', { email: 'Email đã được sử dụng' })
    }
    // Đăng ký công khai luôn tạo vai trò người mua (UC07 bước 3).
    const user = {
      id: nextId('user'),
      email: body.email!,
      full_name: body.full_name!,
      role: 'buyer' as const,
      is_locked: false,
      last_login_at: null,
      password: body.password!,
    }
    db.users.push(user)
    return HttpResponse.json({ id: user.id, email: user.email, role: user.role }, { status: 201 })
  }),

  http.post(api('/auth/login'), async ({ request }) => {
    await delay(300)
    const body = await readJson<LoginRequest>(request)
    const user = db.users.find((u) => u.email === body.email && u.password === body.password)
    // Không nêu trường nào sai (UC08 luồng 5a).
    if (!user) return fail(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.')
    // Tài khoản bị khóa không đăng nhập được (TC-55).
    if (user.is_locked) return fail(401, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa.')
    user.last_login_at = nowIso()
    return HttpResponse.json({
      access_token: issueToken(user.id),
      expires_in: 8 * 3600,
      role: user.role,
    })
  }),

  http.post(api('/auth/logout'), ({ request }) => {
    const token = tokenOf(request)
    if (!token || !currentUser(request)) return fail(401, 'UNAUTHORIZED', 'Chưa đăng nhập.')
    db.tokens.delete(token)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(api('/auth/me'), ({ request }) => {
    const user = currentUser(request)
    if (!user) return fail(401, 'UNAUTHORIZED', 'Chưa đăng nhập.')
    return HttpResponse.json({
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
    })
  }),
]
