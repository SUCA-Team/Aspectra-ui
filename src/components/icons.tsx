/** Biểu tượng SVG lấy từ file thiết kế. Thêm biểu tượng mới vào đây để dùng chung. */
import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function base({ size = 20, ...rest }: IconProps): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    ...rest,
  }
}

/** Logo Aspectra: kính lúp + cột biểu đồ. `inverted` dùng trên nền xanh. */
export function LogoMark({ size = 30, inverted = true }: { size?: number; inverted?: boolean }) {
  const stroke = inverted ? '#FFFFFF' : 'var(--color-primary)'
  const bars = inverted ? 'var(--color-sun)' : 'var(--color-pos)'
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke={stroke} strokeWidth="2.5" />
      <path d="M18.5 18.5L25 25" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M8.5 14.5v-2M12 14.5V9M15.5 14.5v-4"
        stroke={bars}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function MenuIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

export function PhoneIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <path d="M11 18.5h2" />
    </svg>
  )
}

export function SearchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  )
}

export function RecommendIcon(props: IconProps) {
  return (
    <svg {...base({ strokeWidth: 1.8, ...props })}>
      <path d="M4 19h4M4 14h7M4 9h10M4 4h13" />
      <path d="M18 13l1.2 2.6 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z" />
    </svg>
  )
}

export function CartIcon(props: IconProps) {
  return (
    <svg {...base({ strokeWidth: 1.8, ...props })}>
      <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" />
      <circle cx="10" cy="20.5" r="1.2" />
      <circle cx="17" cy="20.5" r="1.2" />
    </svg>
  )
}

export function UserIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base({ strokeWidth: 2.2, size: 14, ...props })}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

export function FlaskIcon(props: IconProps) {
  return (
    <svg {...base({ size: 16, ...props })}>
      <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />
    </svg>
  )
}

export function StoreIcon(props: IconProps) {
  return (
    <svg {...base({ size: 18, ...props })}>
      <path d="M3 9l1.5-5h15L21 9M4 9v11h16V9M3 9h18M9 20v-6h6v6" />
    </svg>
  )
}

// ───────── Khối cam kết (MH-01, MH-02) ─────────

export function ShieldCheckIcon(props: IconProps) {
  return (
    <svg {...base({ size: 22, strokeWidth: 1.8, ...props })}>
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  )
}

export function BoxIcon(props: IconProps) {
  return (
    <svg {...base({ size: 22, strokeWidth: 1.8, ...props })}>
      <path d="M3 7l9-4 9 4-9 4z" />
      <path d="M3 7v10l9 4 9-4V7" />
      <path d="M12 11v10" />
    </svg>
  )
}

export function SwapIcon(props: IconProps) {
  return (
    <svg {...base({ size: 22, strokeWidth: 1.8, ...props })}>
      <path d="M4 8h13l-3-3M20 16H7l3 3" />
    </svg>
  )
}

export function TruckIcon(props: IconProps) {
  return (
    <svg {...base({ size: 22, strokeWidth: 1.8, ...props })}>
      <path d="M2 6h11v10H2zM13 10h4l4 4v2h-8z" />
      <circle cx="6" cy="18" r="1.8" />
      <circle cx="17" cy="18" r="1.8" />
    </svg>
  )
}

// ───────── Khía cạnh (MH-01) ─────────

export function BatteryIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2" y="7" width="17" height="10" rx="2" />
      <path d="M22 10v4M6 10v4M10 10v4" />
    </svg>
  )
}

export function CameraIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 8h4l2-3h6l2 3h4v11H3z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  )
}

export function ChipIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <path d="M10 2v4M14 2v4M10 18v4M14 18v4M2 10h4M2 14h4M18 10h4M18 14h4" />
    </svg>
  )
}

/** Trạng thái không có kết quả. */
export function SearchEmptyIcon(props: IconProps) {
  return (
    <svg {...base({ size: 56, strokeWidth: 1.5, ...props })}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5M8.5 11h5" />
    </svg>
  )
}
