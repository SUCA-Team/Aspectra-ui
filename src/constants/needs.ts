import type { AspectCode } from './aspects'

/** Nhu cầu của người mua gắn với khía cạnh; dùng ở banner trang chủ và menu danh mục. */
export interface Need {
  aspect: AspectCode
  label: string
  /** Tiêu đề banner; nhu cầu không có tiêu đề thì không lên banner. */
  title?: string
}

export const PHONE_NEEDS: Need[] = [
  { aspect: 'BATTERY', label: 'Pin bền', title: 'Máy nào pin bền thật?' },
  { aspect: 'CAMERA', label: 'Chụp ảnh đẹp', title: 'Máy nào chụp đẹp thật?' },
  { aspect: 'PERFORMANCE', label: 'Chơi game mượt', title: 'Máy nào chơi game mượt?' },
  { aspect: 'PRICE', label: 'Đáng tiền', title: 'Máy nào đáng tiền nhất?' },
  { aspect: 'SCREEN', label: 'Màn hình đẹp' },
  { aspect: 'DESIGN', label: 'Thiết kế đẹp' },
]
