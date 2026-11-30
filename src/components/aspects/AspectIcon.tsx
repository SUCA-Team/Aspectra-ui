import type { ComponentType } from 'react'
import {
  BatteryIcon,
  CameraIcon,
  ChipIcon,
  HeadsetIcon,
  PaletteIcon,
  ScreenIcon,
  SlidersIcon,
  StarIcon,
  StorageIcon,
  TagIcon,
} from '@/components/icons'
import type { AspectCode } from '@/constants/aspects'

const ICONS: Record<AspectCode, ComponentType<{ size?: number; className?: string }>> = {
  GENERAL: StarIcon,
  PERFORMANCE: ChipIcon,
  BATTERY: BatteryIcon,
  CAMERA: CameraIcon,
  SCREEN: ScreenIcon,
  PRICE: TagIcon,
  DESIGN: PaletteIcon,
  FEATURES: SlidersIcon,
  'SER&ACC': HeadsetIcon,
  STORAGE: StorageIcon,
}

/** Biểu tượng của một trong mười khía cạnh; luôn đi kèm tên khía cạnh. */
export function AspectIcon(props: { aspect: AspectCode; size?: number; className?: string }) {
  const Icon = ICONS[props.aspect]
  return <Icon size={props.size} className={props.className} />
}
