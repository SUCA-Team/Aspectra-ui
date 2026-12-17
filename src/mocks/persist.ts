/**
 * Giữ dữ liệu mock qua lần tải lại trang (F5) khi chạy dev trong trình duyệt, để thử tay trọn
 * luồng mua hàng: giỏ hàng, đơn, phiên đăng nhập không mất khi tải lại. Lưu ở sessionStorage nên
 * đóng tab là về dữ liệu gốc. Test (Node) không dùng file này.
 */
import { db, loadMockDb, resetMockDb, type MockState } from './db'
import { seedDemoData } from './demo'

/**
 * Đổi số phiên bản khi cấu trúc kho mock đổi, để bỏ dữ liệu cũ (v2: lịch chạy theo chu kỳ ngày;
 * v3: danh mục 30 máy của backend; v4: số thật của Chương 7; v5: 34 lượt theo lịch cho biểu đồ
 * chỉ số theo dõi ở MH-22; v6: ghi chú "trung bình ba hạt giống" cho F1 cảm xúc của v1.0).
 */
const KEY = 'aspectra-mock-db-v6'
let skipSave = false

/** JSON không giữ được Map → đổi sang { __map: [...] } khi lưu, đổi lại khi nạp. */
function replacer(_key: string, value: unknown) {
  return value instanceof Map ? { __map: [...value.entries()] } : value
}

function reviver(_key: string, value: unknown) {
  if (value && typeof value === 'object' && '__map' in value) {
    return new Map((value as { __map: [unknown, unknown][] }).__map)
  }
  return value
}

export function restoreMockDb() {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (raw) loadMockDb(JSON.parse(raw, reviver) as MockState)
  } catch {
    sessionStorage.removeItem(KEY)
  }
}

export function saveMockDb() {
  if (skipSave) return
  try {
    sessionStorage.setItem(KEY, JSON.stringify(db, replacer))
  } catch {
    // Hết dung lượng hoặc trình duyệt chặn lưu trữ: bỏ qua, chỉ mất tiện ích giữ dữ liệu.
  }
}

/** Về dữ liệu mẫu ban đầu và đăng xuất (nút trên /dev/screens). */
export function resetMockDbAndReload() {
  skipSave = true
  resetMockDb()
  sessionStorage.removeItem(KEY)
  localStorage.removeItem('aspectra-auth')
  location.reload()
}

/** Nạp dữ liệu demo (src/mocks/demo.ts), đăng xuất rồi tải lại trang. */
export async function seedDemoAndReload() {
  await seedDemoData()
  localStorage.removeItem('aspectra-auth')
  saveMockDb()
  skipSave = true
  location.reload()
}

export function startMockPersistence() {
  restoreMockDb()
  // Lưu khi rời trang (F5, đóng tab) và định kỳ phòng khi trình duyệt không bắn sự kiện.
  addEventListener('pagehide', saveMockDb)
  setInterval(saveMockDb, 2000)
  ;(globalThis as { __aspectraMock?: unknown }).__aspectraMock = {
    reset: resetMockDbAndReload,
    seedDemo: seedDemoAndReload,
  }
}
