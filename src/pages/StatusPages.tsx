import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

function StatusBlock(props: { code: string; title: string; text: string }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <span className="text-5xl font-extrabold text-primary">{props.code}</span>
      <h1 className="h1">{props.title}</h1>
      <p className="max-w-md text-muted">{props.text}</p>
      <Link to="/" className="btn btn-pri mt-2">
        Về trang chủ
      </Link>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <StatusBlock
      code="404"
      title="Không tìm thấy trang"
      text="Đường dẫn không tồn tại hoặc đã được thay đổi."
    />
  )
}

export function ForbiddenPage() {
  return (
    <StatusBlock
      code="403"
      title="Không có quyền truy cập"
      text="Tài khoản của bạn không được phân quyền vào khu vực này."
    />
  )
}

/** Trang của chức năng mà backend thật chưa có API (src/config/backend.ts). Chạy mock không gặp. */
export function BackendPendingPage() {
  return (
    <StatusBlock
      code="Sắp có"
      title="Chức năng đang được hoàn thiện"
      text="Phần máy chủ của chức năng này chưa sẵn sàng. Vui lòng quay lại sau."
    />
  )
}

/** errorElement gốc của router — bắt lỗi render / lỗi tải route. */
export function RouteErrorPage() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />
  return (
    <StatusBlock
      code="Lỗi"
      title="Đã có lỗi xảy ra"
      text={error instanceof Error ? error.message : 'Vui lòng tải lại trang.'}
    />
  )
}
