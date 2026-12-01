/**
 * Kênh liên hệ của cửa hàng: nút Liên hệ, trang /contact và chân trang. Để trống thì mục đó không
 * hiện. Các số hiện tại là mô phỏng (công bố ở /terms), nên `live` để false: số chỉ hiện dạng chữ,
 * không bấm gọi hay mở Zalo, để không làm phiền người đang dùng số đó. Có số thật thì đổi thành true.
 */
export const CONTACT = {
  email: 'hotro@aspectra.test',
  hotline: '1800 0000',
  zalo: '0900 000 000',
  hours: '8:00 – 21:30, tất cả các ngày',
  live: false as boolean,
}

const digits = (v: string) => v.replace(/\D/g, '')
/** Liên kết gọi điện, mở Zalo; undefined khi số chưa dùng thật. */
export const hotlineHref = CONTACT.live ? `tel:${digits(CONTACT.hotline)}` : undefined
export const zaloHref = CONTACT.live ? `https://zalo.me/${digits(CONTACT.zalo)}` : undefined
