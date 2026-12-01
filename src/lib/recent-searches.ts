/** Từ khóa vừa tìm, chỉ lưu trên máy người dùng (localStorage). */
const KEY = 'aspectra-recent-searches'
const MAX = 5

export function recentSearches(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((v) => typeof v === 'string').slice(0, MAX) : []
  } catch {
    return []
  }
}

export function rememberSearch(term: string) {
  const clean = term.trim()
  if (!clean) return
  const rest = recentSearches().filter((t) => t.toLowerCase() !== clean.toLowerCase())
  try {
    localStorage.setItem(KEY, JSON.stringify([clean, ...rest].slice(0, MAX)))
  } catch {
    // Trình duyệt chặn lưu trữ: chỉ mất tiện ích nhớ từ khóa.
  }
}

export function clearRecentSearches() {
  localStorage.removeItem(KEY)
}
