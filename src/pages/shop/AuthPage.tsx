import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { ApiError, describeError, useLogin, useRegister } from '@/api'
import { Field } from '@/components/ui/Field'
import { LogoMark } from '@/components/icons'
import { ROLE_HOME } from '@/constants/roles'
import { applyFieldErrors, safeNext } from '@/lib/form'

/**
 * MH-05 · Đăng ký, đăng nhập — UC07, UC08 (Bảng 5.52).
 * Một trang, hai chế độ theo đường dẫn (/login, /register), chuyển qua lại giữ nguyên ?next=.
 * Sai email hoặc mật khẩu: một thông báo chung, không nêu trường nào sai (UC08 luồng 5a).
 * Đăng nhập xong quay lại ?next=, không có thì về trang chính của vai trò (ROLE_HOME).
 */

const loginSchema = z.object({
  email: z.email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
})

const registerSchema = z.object({
  full_name: z.string().trim().min(1, 'Vui lòng nhập họ và tên'),
  email: z.email('Email không hợp lệ'),
  password: z.string().min(8, 'Mật khẩu cần tối thiểu 8 ký tự.'),
})

type LoginValues = z.infer<typeof loginSchema>
type RegisterValues = z.infer<typeof registerSchema>

export default function AuthPage() {
  const { pathname } = useLocation()
  const isRegister = pathname === '/register'
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const switchTo = `${isRegister ? '/login' : '/register'}${next ? `?next=${encodeURIComponent(next)}` : ''}`

  return (
    <div
      data-screen="MH-05"
      className="mt-4 grid overflow-hidden rounded-blk bg-white md:grid-cols-2"
    >
      <AuthIntro />
      <section className="flex flex-col justify-center px-6 py-10 md:px-[6vw] md:py-14">
        <div className="flex w-full max-w-[440px] flex-col gap-6">
          <div>
            <h1 className="title-page mb-2.5">{isRegister ? 'Đăng ký' : 'Đăng nhập'}</h1>
            <p className="m-0 text-[15px] text-ink-2">
              {isRegister
                ? 'Tạo tài khoản để đặt hàng và viết đánh giá.'
                : 'Chào mừng bạn quay lại.'}
            </p>
          </div>
          {isRegister ? <RegisterForm next={next} /> : <LoginForm next={next} />}
          <p className="m-0 text-center font-semibold text-ink-2">
            {isRegister ? 'Đã có tài khoản?' : 'Bạn chưa có tài khoản?'}{' '}
            <Link to={switchTo} replace className="link px-1 py-2 font-bold">
              {isRegister ? 'Đăng nhập ngay' : 'Đăng ký ngay'}
            </Link>
          </p>
          <hr className="m-0 h-px border-0 bg-line" />
          <Link to="/" className="self-start py-1.5 font-semibold text-muted">
            ← Trang chủ
          </Link>
        </div>
      </section>
    </div>
  )
}

/** Khối giới thiệu bên trái theo board; thẻ "Galaxy A70" là hình minh họa ý tưởng. */
function AuthIntro() {
  return (
    <section
      aria-label="Giới thiệu"
      className="hidden flex-col justify-between gap-10 bg-ink px-12 py-12 text-white md:flex"
    >
      <span className="flex items-center gap-2.5 text-lg font-bold">
        <LogoMark />
        Aspectra
      </span>
      <div className="flex flex-col gap-5">
        <p className="m-0 text-sm font-bold tracking-[0.24em] text-side-accent-soft uppercase">
          Mua đúng máy, không đoán mò
        </p>
        <h2 className="title-hero max-w-[16ch]">
          Biết người dùng thật sự nói gì về chiếc máy bạn định mua.
        </h2>
        <div
          aria-hidden="true"
          className="flex max-w-[400px] flex-col gap-2.5 rounded-blk bg-white px-6 py-5 text-ink shadow-[0_24px_60px_rgb(0_0_0/0.25)]"
        >
          <strong>Samsung Galaxy A70</strong>
          {(
            [
              ['Pin', 82],
              ['Hiệu năng', 50],
            ] as const
          ).map(([label, pct]) => (
            <div key={label} className="grid grid-cols-[90px_1fr_48px] items-center gap-2.5">
              <span className="font-semibold">{label}</span>
              <span className="sent h-2">
                <span className="bg-pos" style={{ width: `${pct}%` }} />
              </span>
              <strong className="text-right text-pos-fg">{pct}%</strong>
            </div>
          ))}
          <span className="text-[13px] text-muted">Tỉ lệ khen · dựa trên 35 và 32 lượt nhắc</span>
        </div>
      </div>
      <p className="m-0 text-sm text-primary-tint">© 2026 Aspectra</p>
    </section>
  )
}

/** Sau khi đăng nhập: về ?next= hoặc trang chính của vai trò. */
function useAfterLogin(next: string | null) {
  const navigate = useNavigate()
  return (role: keyof typeof ROLE_HOME) => void navigate(next ?? ROLE_HOME[role], { replace: true })
}

function LoginForm({ next }: { next: string | null }) {
  const login = useLogin()
  const afterLogin = useAfterLogin(next)
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit((values) =>
    login.mutate(values, { onSuccess: (res) => afterLogin(res.role) }),
  )

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {login.error && (
        <p role="alert" className="note warn m-0">
          {login.error instanceof ApiError && login.error.code === 'INVALID_CREDENTIALS'
            ? 'Email hoặc mật khẩu không đúng. Vui lòng thử lại.'
            : describeError(login.error).message}
        </p>
      )}
      <Field label="Email" error={errors.email?.message}>
        {(a11y) => (
          <input
            {...a11y}
            {...form.register('email')}
            type="email"
            autoComplete="email"
            placeholder="ban@example.com"
            className={`inp ${errors.email ? 'err' : ''}`}
          />
        )}
      </Field>
      <Field label="Mật khẩu" error={errors.password?.message}>
        {(a11y) => (
          <input
            {...a11y}
            {...form.register('password')}
            type="password"
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            className={`inp ${errors.password ? 'err' : ''}`}
          />
        )}
      </Field>
      <button type="submit" className="btn btn-pri btn-lg w-full" disabled={login.isPending}>
        {login.isPending ? 'Đang đăng nhập…' : 'Đăng nhập →'}
      </button>
    </form>
  )
}

function RegisterForm({ next }: { next: string | null }) {
  const register = useRegister()
  const login = useLogin()
  const afterLogin = useAfterLogin(next)
  const form = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) })
  const { errors } = form.formState
  const pending = register.isPending || login.isPending
  const otherError = register.error && !isShownUnderFields(register.error)

  const onSubmit = form.handleSubmit((values) =>
    register.mutate(
      { ...values, full_name: values.full_name.trim() },
      {
        // Đăng ký xong đăng nhập luôn để quay lại đúng trang đang mua.
        onSuccess: () =>
          login.mutate(
            { email: values.email, password: values.password },
            { onSuccess: (res) => afterLogin(res.role) },
          ),
        onError: (error) =>
          applyFieldErrors(error, form.setError, ['full_name', 'email', 'password']),
      },
    ),
  )

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {otherError && (
        <p role="alert" className="note err m-0">
          {describeError(register.error).message}
        </p>
      )}
      <Field label="Họ và tên" required error={errors.full_name?.message}>
        {(a11y) => (
          <input
            {...a11y}
            {...form.register('full_name')}
            autoComplete="name"
            placeholder="Nguyễn Văn Minh"
            className={`inp ${errors.full_name ? 'err' : ''}`}
          />
        )}
      </Field>
      <Field label="Email" required error={errors.email?.message}>
        {(a11y) => (
          <input
            {...a11y}
            {...form.register('email')}
            type="email"
            autoComplete="email"
            placeholder="ban@example.com"
            className={`inp ${errors.email ? 'err' : ''}`}
          />
        )}
      </Field>
      {errors.email?.type === 'server' && (
        <Link to="/login" className="link -mt-3 text-[13px]">
          Đăng nhập bằng email này?
        </Link>
      )}
      <Field label="Mật khẩu" required hint="(tối thiểu 8 ký tự)" error={errors.password?.message}>
        {(a11y) => (
          <input
            {...a11y}
            {...form.register('password')}
            type="password"
            autoComplete="new-password"
            placeholder="Nhập mật khẩu"
            className={`inp ${errors.password ? 'err' : ''}`}
          />
        )}
      </Field>
      <button type="submit" className="btn btn-pri btn-lg w-full" disabled={pending}>
        {pending ? 'Đang tạo tài khoản…' : 'Tạo tài khoản →'}
      </button>
      <p className="m-0 text-center text-xs text-muted">
        Tạo tài khoản là bạn đồng ý với{' '}
        <Link to="/terms" className="link">
          Điều khoản sử dụng
        </Link>{' '}
        của Aspectra.
      </p>
    </form>
  )
}

/** Lỗi đã hiện dưới từng trường (VALIDATION_ERROR, EMAIL_EXISTS) thì không hiện thêm hộp chung. */
function isShownUnderFields(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === 'VALIDATION_ERROR' || error.code === 'EMAIL_EXISTS') &&
    Object.keys(error.fieldErrors).length > 0
  )
}
