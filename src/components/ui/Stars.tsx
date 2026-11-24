/** Hàng sao 1–5, ví dụ ★★★★☆, kèm nhãn cho trình đọc màn hình. */
export function Stars({ value, className = '' }: { value: number; className?: string }) {
  const full = Math.max(0, Math.min(5, Math.round(value)))
  return (
    <span
      className={`stars ${className}`}
      role="img"
      aria-label={`${value.toFixed(1).replace('.', ',').replace(',0', '')} trên 5 sao`}
    >
      {'★'.repeat(full)}
      {'☆'.repeat(5 - full)}
    </span>
  )
}
