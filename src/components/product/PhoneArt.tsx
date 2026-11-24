import { useId } from 'react'

/**
 * Cặp màu thân máy / màn hình của hình minh họa trên board (MH-01). Đây là màu của hình vẽ thay
 * ảnh sản phẩm, không phải token giao diện; danh mục mô phỏng chưa có ảnh thật (image_url = null).
 */
const ART_COLORS: [body: string, screen: string][] = [
  ['#DCE6FA', '#BFDBFE'],
  ['#F5D0A9', '#A7D7CC'],
  ['#F97316', '#BAE6FD'],
  ['#3D4B6B', '#C7D2FE'],
  ['#0B2A6F', '#FED7AA'],
  ['#B9C7F5', '#BFDBFE'],
  ['#C9D6F0', '#A7D7CC'],
  ['#0B2A6F', '#FECDD3'],
  ['#1E3A8A', '#A7D7CC'],
]

interface Props {
  productId: number
  name: string
  imageUrl?: string | null
  /** Chiều cao hình, px — chỉ dùng khi không truyền className. */
  height?: number
  className?: string
}

/** Ảnh sản phẩm; khi chưa có ảnh thì vẽ hình điện thoại minh họa như board. */
export function PhoneArt({ productId, name, imageUrl, height = 170, className }: Props) {
  const gradientId = useId()
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={`Ảnh ${name}`}
        loading="lazy"
        className={className}
        style={{ objectFit: 'contain', ...(className ? {} : { height, width: 'auto' }) }}
      />
    )
  }
  const [body, screen] = ART_COLORS[productId % ART_COLORS.length]!
  return (
    <svg
      role="img"
      aria-label={`Ảnh ${name}`}
      // Có className thì kích thước lấy theo CSS (ví dụ h-full w-auto).
      height={className ? undefined : height}
      width={className ? undefined : (height * 80) / 142}
      viewBox="0 0 80 142"
      fill="none"
      className={className}
    >
      <rect x="3" y="2" width="74" height="138" rx="13" fill={body} />
      <rect x="7" y="7" width="66" height="128" rx="9" fill={screen} />
      <rect x="7" y="7" width="66" height="128" rx="9" fill={`url(#${gradientId})`} opacity=".55" />
      <circle cx="40" cy="14" r="2.2" fill="var(--color-ink)" opacity=".7" />
      <rect x="16" y="96" width="48" height="5" rx="2.5" fill="#FFFFFF" opacity=".55" />
      <rect x="22" y="106" width="36" height="5" rx="2.5" fill="#FFFFFF" opacity=".35" />
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".5" />
          <stop offset=".6" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}
