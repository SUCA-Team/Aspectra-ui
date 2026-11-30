import { useId, type ReactNode } from 'react'
import { phoneLook, type CameraLayout, type ScreenFace } from '@/lib/phone-art'

interface Props {
  productId: number
  name: string
  imageUrl?: string | null
  /** Chiều cao hình, px — chỉ dùng khi không truyền className. */
  height?: number
  className?: string
}

const DARK = '#1a202d'

function Lens({ x, y, r = 5 }: { x: number; y: number; r?: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={DARK} />
      <circle cx={x} cy={y} r={r * 0.5} fill="#455475" />
    </>
  )
}

function Bump(props: { x: number; y: number; w: number; h: number; r: number }) {
  return (
    <rect
      x={props.x}
      y={props.y}
      width={props.w}
      height={props.h}
      rx={props.r}
      fill={DARK}
      opacity=".24"
    />
  )
}

const CAMERAS: Record<CameraLayout, ReactNode> = {
  square2: (
    <>
      <Bump x={30} y={18} w={30} h={30} r={9} />
      <Lens x={39} y={27} r={5.5} />
      <Lens x={51} y={39} r={5.5} />
    </>
  ),
  dual: (
    <>
      <Bump x={30} y={18} w={32} h={14} r={7} />
      <Lens x={38} y={25} />
      <Lens x={52} y={25} />
    </>
  ),
  single: <Lens x={38} y={26} r={6.5} />,
  square: (
    <>
      <Bump x={30} y={18} w={28} h={28} r={7} />
      <Lens x={37.5} y={25.5} r={4.6} />
      <Lens x={50.5} y={25.5} r={4.6} />
      <Lens x={37.5} y={38.5} r={4.6} />
    </>
  ),
  l: (
    <>
      <Bump x={30} y={18} w={24} h={36} r={7} />
      <Lens x={37} y={26} r={4.4} />
      <Lens x={37} y={37} r={4.4} />
      <Lens x={37} y={47} r={3.6} />
      <Lens x={47} y={37} r={3.6} />
    </>
  ),
  center: (
    <>
      <Bump x={46} y={18} w={26} h={30} r={8} />
      <Lens x={53} y={26} r={4.2} />
      <Lens x={65} y={26} r={4.2} />
      <Lens x={53} y={39} r={4.2} />
      <Lens x={65} y={39} r={4.2} />
    </>
  ),
  pill: (
    <>
      <Bump x={54} y={18} w={13} h={44} r={6.5} />
      <Lens x={60.5} y={26} r={4.6} />
      <Lens x={60.5} y={38} r={4.6} />
      <Lens x={60.5} y={50} r={4} />
    </>
  ),
  vertical: (
    <>
      <Bump x={31} y={18} w={14} h={40} r={7} />
      <Lens x={38} y={26} r={4.6} />
      <Lens x={38} y={38} r={4.6} />
      <Lens x={38} y={50} r={3.8} />
    </>
  ),
  rect: (
    <>
      <Bump x={30} y={18} w={26} h={34} r={6} />
      <Lens x={37} y={26} r={4.4} />
      <Lens x={49} y={26} r={4.4} />
      <Lens x={37} y={40} r={4.4} />
      <Lens x={49} y={40} r={3.2} />
    </>
  ),
  centerColumn: (
    <>
      <Lens x={60} y={26} />
      <Lens x={60} y={40} />
      <Lens x={60} y={54} r={4.2} />
    </>
  ),
  leftColumn: (
    <>
      <Lens x={37} y={26} />
      <Lens x={37} y={40} />
      <Lens x={37} y={53} r={4} />
    </>
  ),
}

const CUTOUTS: Record<ScreenFace, ReactNode> = {
  notch: <path d="M98 27h26v4a4 4 0 0 1-4 4h-18a4 4 0 0 1-4-4z" fill={DARK} />,
  drop: <path d="M105 27h12l-3 6a3.5 3.5 0 0 1-6 0z" fill={DARK} />,
  hole: <circle cx="111" cy="34" r="3" fill={DARK} />,
  full: null,
  home: (
    <>
      <circle cx="111" cy="167" r="6" fill="none" stroke="#5a6478" strokeWidth="1.5" />
      <path d="M104 32h14" stroke="#5a6478" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
}

/** Ảnh sản phẩm; khi chưa có ảnh thì vẽ hình minh họa hai mặt máy theo tên máy. */
export function PhoneArt({ productId, name, imageUrl, height = 170, className }: Props) {
  const clipId = useId()
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={`Ảnh ${name}`}
        loading="lazy"
        className={className}
        style={{
          objectFit: 'contain',
          maxWidth: '100%',
          ...(className ? {} : { height, width: 'auto' }),
        }}
      />
    )
  }
  const { camera, body, face, wall } = phoneLook(name, productId)
  const home = face === 'home'
  return (
    <svg
      role="img"
      aria-label={`Ảnh ${name}`}
      // Có className thì kích thước lấy theo CSS (ví dụ h-full w-auto).
      height={className ? undefined : height}
      width={className ? undefined : Math.round((height * 132) / 172)}
      viewBox="21 8 132 172"
      fill="none"
      className={className}
    >
      <clipPath id={clipId}>
        <rect x="77.5" y={home ? 40 : 27} width="67" height={home ? 118 : 142} rx={home ? 1 : 9} />
      </clipPath>
      <rect x="24" y="10" width="76" height="156" rx="14" fill={body} />
      <path
        d="M38 10h30L34 166h-4a6 6 0 0 1-6-6V24a14 14 0 0 1 14-14z"
        fill="#FFFFFF"
        opacity=".14"
      />
      {CAMERAS[camera]}
      <rect x="73" y="22" width="76" height="156" rx="14" fill={DARK} />
      <g clipPath={`url(#${clipId})`}>
        <rect x="77" y="20" width="68" height="160" fill={wall[0]} />
        <circle cx="132" cy="70" r="46" fill={wall[1]} />
        <circle cx="92" cy="140" r="34" fill={wall[2]} opacity=".9" />
        <path d="M77 128q34-30 68 4v48H77z" fill={wall[0]} opacity=".7" />
      </g>
      {CUTOUTS[face]}
    </svg>
  )
}
