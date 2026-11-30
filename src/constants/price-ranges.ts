/** Mức giá dùng chung cho MH-01 và MH-03; cận trên loại trừ để hai mức không chồng nhau. */
export const PRICE_RANGES = {
  p1: { label: 'Dưới 4 triệu', min: undefined, max: 3_999_999 },
  p2: { label: '4 – 7 triệu', min: 4_000_000, max: 6_999_999 },
  p3: { label: '7 – 13 triệu', min: 7_000_000, max: 12_999_999 },
  p4: { label: 'Trên 13 triệu', min: 13_000_000, max: undefined },
} as const
export type PriceKey = keyof typeof PRICE_RANGES
