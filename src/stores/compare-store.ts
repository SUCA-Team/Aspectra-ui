import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** Số máy so sánh cùng lúc. */
export const MAX_COMPARE = 3

interface CompareState {
  ids: number[]
  /** Khung chọn máy ở đáy màn hình đang thu gọn. */
  collapsed: boolean
  /** Vừa bấm thêm máy thứ tư; khung báo đã đủ. */
  full: boolean
  add: (id: number) => void
  remove: (id: number) => void
  clear: () => void
  setCollapsed: (collapsed: boolean) => void
}

/** Các máy đang chọn để so sánh, chỉ ở trình duyệt này. */
export const useCompareStore = create<CompareState>()(
  persist(
    (set) => ({
      ids: [],
      collapsed: false,
      full: false,
      add: (id) =>
        set((s) => {
          if (s.ids.includes(id)) return s
          if (s.ids.length >= MAX_COMPARE) return { full: true, collapsed: false }
          return { ids: [...s.ids, id], full: false, collapsed: false }
        }),
      remove: (id) => set((s) => ({ ids: s.ids.filter((x) => x !== id), full: false })),
      clear: () => set({ ids: [], full: false }),
      setCollapsed: (collapsed) => set({ collapsed, full: false }),
    }),
    {
      name: 'aspectra-compare',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ ids, collapsed }) => ({ ids, collapsed }),
    },
  ),
)
