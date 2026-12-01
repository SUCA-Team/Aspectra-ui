import { CompareIcon } from '@/components/icons'
import { PHASE2 } from '@/config/features'
import { useCompareStore } from '@/stores/compare-store'

/** Chọn máy để so sánh (UC05): nút tròn trên thẻ, hoặc nút có chữ ở trang chi tiết. */
export function CompareButton(props: {
  product: { id: number; name: string }
  variant: 'icon' | 'text'
}) {
  const { product, variant } = props
  const on = useCompareStore((s) => s.ids.includes(product.id))
  const add = useCompareStore((s) => s.add)
  const remove = useCompareStore((s) => s.remove)
  if (!PHASE2.compare) return null
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`${on ? 'Bỏ so sánh' : 'So sánh'}: ${product.name}`}
      title={on ? 'Bỏ khỏi so sánh' : 'Thêm vào so sánh'}
      data-on={on}
      onClick={() => (on ? remove(product.id) : add(product.id))}
      className={`${variant === 'icon' ? 'card-tool' : 'tool-link'} ${on ? 'text-primary' : ''}`}
    >
      <CompareIcon size={variant === 'icon' ? 18 : 17} />
      {variant === 'text' && (on ? 'Đang so sánh' : 'So sánh')}
    </button>
  )
}
