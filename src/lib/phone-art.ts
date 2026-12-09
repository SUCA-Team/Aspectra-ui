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
  // Nhóm A: máy thật, phần lớn đã có ảnh; giữ dáng gần đúng máy thật cho lúc ảnh chưa tải.
  ['iPhone 7', 'dual', '#4a4c55', 'home'],
  ['Galaxy A50s', 'vertical', '#7d8fc4', 'drop'],
  ['Galaxy A50', 'vertical', '#5a69ae', 'drop'],
  ['Galaxy A51', 'l', '#c9cfdd', 'hole'],
  ['Galaxy A70', 'vertical', '#ee9379', 'drop'],
  ['Galaxy A71', 'l', '#94afd6', 'hole'],
  ['Joy 3', 'vertical', '#43607f', 'drop'],
  ['Redmi Note 9S', 'center', '#4b82bd', 'hole'],
  // Nhóm B: máy hư cấu, mỗi dòng máy một dáng, cùng hãng thì cùng họ màu.
  ['Pulse 5 Pro', 'square', '#2f6f8f', 'hole'],
  ['Pulse 5', 'square', '#5fa3c4', 'drop'],
  ['Edge 10', 'rect', '#1f3f6b', 'full'],
  ['Lite 2', 'single', '#8fb7cf', 'drop'],
  ['K8 Plus', 'centerColumn', '#7a4a8c', 'hole'],
  ['K8', 'centerColumn', '#a77bbd', 'drop'],
  ['Neo 3', 'leftColumn', '#c9a5d6', 'drop'],
  ['Max 20', 'square2', '#4a2f5c', 'full'],
  ['One Max', 'square2', '#2d3a33', 'hole'],
  ['Lumira Mini', 'dual', '#d9cbb8', 'notch'],
  ['Lumira One', 'dual', '#5b7a68', 'notch'],
  ['V20 SE', 'pill', '#e0a35b', 'drop'],
  ['V20', 'pill', '#c4622d', 'hole'],
  ['Y5', 'vertical', '#e8c27a', 'drop'],
  ['X1', 'rect', '#8a3b24', 'full'],
  ['Play 4 Pro', 'l', '#2b7a6f', 'hole'],
  ['Play 4', 'l', '#4fb3a2', 'drop'],
  ['Orbis Go', 'single', '#9fd3c7', 'drop'],
  ['T3 Plus', 'center', '#b8434e', 'hole'],
  ['T3', 'center', '#d9727a', 'drop'],
  ['Tano C1', 'single', '#e9b0b4', 'drop'],
  ['Pro 8', 'square', '#6e1f2a', 'full'],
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
