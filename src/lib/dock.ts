import { createContext, useContext } from 'react'

/** Chỗ trong khung đáy màn hình để trang đặt thanh của mình (thanh mua, thanh kết quả). */
export const DockContext = createContext<HTMLElement | null>(null)
export const useDockSlot = () => useContext(DockContext)

/** Mở menu danh mục từ nơi khác trên trang (thanh điều hướng điện thoại). */
export const OPEN_CATEGORIES = 'aspectra:open-categories'
