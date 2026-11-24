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
  const bars = inverted ? '#BFDBFE' : 'var(--color-pos)'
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
