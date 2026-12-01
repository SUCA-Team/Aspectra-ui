import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** Giữ chừng này máy; lưu thêm thì bỏ máy cũ nhất. */
const MAX_SAVED = 50

interface SavedState {
  /** Mới lưu đứng đầu. */
  ids: number[]
  toggle: (id: number) => void
  remove: (id: number) => void
}

/**
 * Sản phẩm đã lưu (trái tim), chỉ ở trình duyệt này nên khách chưa đăng nhập cũng dùng được. Khi có
 * API theo tài khoản thì chỉ cần thay phần lưu trữ ở đây.
 */
export const useSavedStore = create<SavedState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) =>
        set((s) => ({
          ids: s.ids.includes(id)
            ? s.ids.filter((x) => x !== id)
            : [id, ...s.ids].slice(0, MAX_SAVED),
        })),
      remove: (id) => set((s) => ({ ids: s.ids.filter((x) => x !== id) })),
    }),
    { name: 'aspectra-saved', storage: createJSONStorage(() => localStorage) },
  ),
)
