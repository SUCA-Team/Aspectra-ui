/**
 * Dáng máy cho hình minh họa (danh mục mô phỏng chưa có ảnh thật, image_url = null): cụm camera, màu
 * lưng, kiểu màn hình. Nhận theo tên máy; máy lạ lấy theo mã để luôn ổn định giữa các lần tải.
 */
export type CameraLayout =
  | 'square2'
  | 'dual'
  | 'single'
  | 'square'
  | 'l'
  | 'center'
  | 'pill'
  | 'vertical'
  | 'rect'
  | 'centerColumn'
  | 'leftColumn'
export type ScreenFace = 'home' | 'notch' | 'drop' | 'hole' | 'full'

export interface PhoneLook {
  camera: CameraLayout
  body: string
  face: ScreenFace
  /** Ba màu hình nền. */
  wall: readonly [string, string, string]
}

const LOOKS: [match: string, camera: CameraLayout, body: string, face: ScreenFace][] = [
  ['iPhone 11', 'square2', '#e6e0d2', 'notch'],
  ['iPhone 7', 'dual', '#4a4c55', 'home'],
  ['iPhone XR', 'single', '#d8604f', 'notch'],
  ['iPhone 8', 'dual', '#e3bd9f', 'home'],
  ['Note 10 Lite', 'square', '#b4bfd4', 'hole'],
  ['Galaxy A71', 'l', '#94afd6', 'hole'],
  ['Redmi Note 9S', 'center', '#4b82bd', 'hole'],
  ['Mi 9T', 'pill', '#b9434c', 'full'],
  ['Galaxy A70', 'vertical', '#ee9379', 'drop'],
  ['Galaxy M31', 'rect', '#3d689f', 'drop'],
  ['Redmi Note 8', 'centerColumn', '#2f7680', 'drop'],
  ['Galaxy A51', 'l', '#c9cfdd', 'hole'],
  ['Reno3', 'leftColumn', '#56659a', 'drop'],
  ['Joy 3', 'vertical', '#43607f', 'drop'],
  ['Redmi 9', 'centerColumn', '#5f66b3', 'drop'],
  ['Live 4', 'vertical', '#d5dae3', 'hole'],
  ['A21s', 'l', '#474e5b', 'hole'],
  ['Oppo A31', 'leftColumn', '#8159ab', 'drop'],
  ['Active 3', 'vertical', '#37827d', 'full'],
  ['Galaxy A50', 'vertical', '#5a69ae', 'drop'],
  ['A5 2020', 'centerColumn', '#445a88', 'drop'],
  ['A9 2020', 'centerColumn', '#6a5096', 'drop'],
  ['Galaxy A31', 'l', '#8db1d0', 'drop'],
]

const WALLS = [
  ['#31529b', '#7db3f5', '#fbd06a'],
  ['#8a4a2c', '#f7a866', '#fde7a6'],
  ['#2b625c', '#5fd3c5', '#fdf3d0'],
  ['#5b3f9e', '#b5a0f3', '#f7b8d8'],
  ['#2a6488', '#6cc8f0', '#e3f2fc'],
  ['#8d3f66', '#f090bf', '#fde7a6'],
] as const

export function phoneLook(name: string, id: number): PhoneLook {
  const index = Math.abs(id) % LOOKS.length
  const [, camera, body, face] = LOOKS.find(([match]) => name.includes(match)) ?? LOOKS[index]!
  return { camera, body, face, wall: WALLS[Math.abs(id) % WALLS.length]! }
}
