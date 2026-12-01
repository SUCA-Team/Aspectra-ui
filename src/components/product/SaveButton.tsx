import { HeartIcon } from '@/components/icons'
import { useSavedStore } from '@/stores/saved-store'

/** Trái tim lưu sản phẩm: nút tròn trên thẻ, hoặc nút có chữ ở trang chi tiết. */
export function SaveButton(props: {
  product: { id: number; name: string }
  variant: 'icon' | 'text'
  className?: string
}) {
  const { product, variant } = props
  const saved = useSavedStore((s) => s.ids.includes(product.id))
  const toggle = useSavedStore((s) => s.toggle)
  const label = saved ? 'Bỏ lưu' : 'Lưu'
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${label}: ${product.name}`}
      title={saved ? 'Bỏ lưu sản phẩm' : 'Lưu để xem lại'}
      data-on={saved}
      onClick={() => toggle(product.id)}
      className={`${variant === 'icon' ? 'card-tool' : 'tool-link'} ${saved ? 'text-price' : ''} ${props.className ?? ''}`}
    >
      <HeartIcon size={variant === 'icon' ? 18 : 17} filled={saved} />
      {variant === 'text' && (saved ? 'Đã lưu' : 'Lưu')}
    </button>
  )
}
