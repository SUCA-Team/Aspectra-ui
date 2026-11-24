import { describeError } from '@/api'

/** Hộp báo lỗi dùng chung: thông điệp lấy theo mã lỗi (Bảng C.2), kèm nút thử lại nếu có. */
export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { message } = describeError(error)
  return (
    <div role="alert" className="note err items-center justify-between">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  )
}
