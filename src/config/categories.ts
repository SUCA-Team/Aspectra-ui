import type { ComponentType } from 'react'
import type { Brand } from '@/api'
import { PhoneIcon } from '@/components/icons'
import { PHONE_NEEDS, type Need } from '@/constants/needs'
import { PRICE_RANGES } from '@/constants/price-ranges'

/**
 * Ngành hàng của cửa hàng. Hiện chỉ có Điện thoại; thêm ngành mới (bàn phím, chuột, tai nghe…) bằng
 * cách thêm một mục vào CATEGORIES: menu danh mục tự hiện cột ngành hàng, không phải sửa giao diện.
 * Khi backend có `GET /categories` và tham số ngành hàng (BS-41) thì thay mảng này bằng dữ liệu API.
 */
export interface Category {
  id: string
  label: string
  icon: ComponentType<{ size?: number }>
  /** Đường dẫn trang danh mục của ngành hàng. */
  path: string
  /** Mức giá trên URL (?price=khóa). */
  priceRanges: Record<string, { label: string }>
  /**
   * GET /products và GET /brands đã phục vụ ngành này. Hiện hai điểm cuối chỉ có điện thoại và chưa
   * nhận tham số ngành hàng, nên ngành khác để false: menu không hiện nhầm hãng và máy mới của điện
   * thoại.
   */
  liveCatalog: boolean
  /** Chỉ ngành hàng đã có phân tích khía cạnh mới có nhu cầu; mười khía cạnh hiện là của điện thoại. */
  needs?: Need[]
}

export const PHONES: Category = {
  id: 'phones',
  label: 'Điện thoại',
  icon: PhoneIcon,
  path: '/',
  priceRanges: PRICE_RANGES,
  liveCatalog: true,
  needs: PHONE_NEEDS,
}

export const CATEGORIES: Category[] = [PHONES]

export interface MenuGroup {
  title: string
  links: { label: string; to: string }[]
}

/** Nhóm liên kết của một ngành hàng trong menu danh mục. */
export function menuGroups(category: Category, brands: Brand[]): MenuGroup[] {
  const link = (param: string, value: string | number) =>
    `${category.path}?${param}=${encodeURIComponent(value)}`
  const groups: MenuGroup[] = [
    {
      title: 'Hãng',
      links: category.liveCatalog
        ? brands.map((b) => ({ label: b.name, to: link('brand_id', b.id) }))
        : [],
    },
    {
      title: 'Mức giá',
      links: Object.entries(category.priceRanges).map(([key, r]) => ({
        label: r.label,
        to: link('price', key),
      })),
    },
    {
      title: 'Nhu cầu',
      links: (category.needs ?? []).map((n) => ({
        label: n.label,
        to: `/recommend?aspects=${encodeURIComponent(n.aspect)}`,
      })),
    },
    {
      title: 'Khám phá',
      links: [
        { label: 'Mới về', to: link('sort', 'newest') },
        { label: 'Đánh giá cao', to: link('sort', 'rating') },
        { label: `Tất cả ${category.label.toLowerCase()}`, to: category.path },
      ],
    },
  ]
  return groups.filter((g) => g.links.length > 0)
}
