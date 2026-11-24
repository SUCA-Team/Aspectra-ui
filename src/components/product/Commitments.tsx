import type { ReactNode } from 'react'
import { BoxIcon, ShieldCheckIcon, SwapIcon, TruckIcon } from '@/components/icons'

const ITEMS: [ReactNode, string, string][] = [
  [<ShieldCheckIcon key="a" />, 'Hàng chính hãng', 'Đủ hộp, có hóa đơn'],
  [<BoxIcon key="b" />, 'Bảo hành 12 tháng', 'Tại trung tâm bảo hành hãng'],
  [<SwapIcon key="c" />, 'Đổi trả 7 ngày', 'Nếu lỗi nhà sản xuất'],
  [<TruckIcon key="d" />, 'Giao hàng toàn quốc', 'Kiểm tra hàng trước khi nhận'],
]

/** Khối cam kết của cửa hàng (MH-01 bốn cột, MH-02 hai cột) — nội dung chính sách ở /terms. */
export function Commitments({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${compact ? 'gap-y-3.5' : 'lg:grid-cols-4'}`}
    >
      {ITEMS.map(([icon, title, sub]) => (
        <div key={title} className="flex items-start gap-2.5 text-[13px] text-ink-2">
          <span className="flex-none text-primary">{icon}</span>
          <span>
            <b className="text-ink">{title}</b>
            <br />
            <span className="text-muted">{sub}</span>
          </span>
        </div>
      ))}
    </div>
  )
}
