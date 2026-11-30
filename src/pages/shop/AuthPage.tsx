import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import {
  ApiError,
  describeError,
  useLogin,
  useRecommendations,
  useRegister,
  type Recommendation,
} from '@/api'
import { AspectIcon } from '@/components/aspects/AspectIcon'
import { Field } from '@/components/ui/Field'
import { LogoMark } from '@/components/icons'
import { PhoneArt } from '@/components/product/PhoneArt'
import { ASPECT_LABELS, type AspectCode } from '@/constants/aspects'
import { ROLE_HOME } from '@/constants/roles'
import { applyFieldErrors, safeNext } from '@/lib/form'
import { formatPercent } from '@/lib/format'
import { trackGlare } from '@/lib/glare'
import { starPoints } from '@/lib/star'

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

const INTRO_ASPECTS: AspectCode[] = ['BATTERY', 'CAMERA', 'PERFORMANCE']
const STAR = starPoints(200, 210, 200, 0.5)

/**
 * Khối giới thiệu bên trái: tấm kính như ống kính của logo đặt lên máy được khen nhất, đọc ra điều
 * người mua nói. Số liệu thật từ GET /recommendations, kèm số lượt nhắc.
 */
function AuthIntro() {
  const recs = useRecommendations({ aspects: INTRO_ASPECTS, limit: 10 })
  const statsOf = (r: Recommendation) =>
    INTRO_ASPECTS.map((a) => r.aspect_scores.find((s) => s.aspect === a)).filter(
      (s) => s?.enough_data,
    ) as Recommendation['aspect_scores']
  const lead = recs.data?.items.find(
    (r) => !r.insufficient_data && statsOf(r).length === INTRO_ASPECTS.length,
  )

  return (
    <section
      aria-label="Giới thiệu"
      onPointerMove={trackGlare}
      className="sunlit m-2.5 hidden min-h-[580px] flex-col gap-7 rounded-[10px] p-8 md:flex lg:p-11"
    >
      <svg
        viewBox="0 0 400 400"
        aria-hidden="true"
        className="absolute -right-20 -bottom-24 -z-1 h-[560px] text-white"
      >
        <polygon points={STAR} fill="currentColor" opacity=".5" />
      </svg>
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-2.5 text-lg font-bold">
          <LogoMark inverted={false} />
          Aspectra
        </span>
        <span className="text-sm">© 2026 Aspectra</span>
      </div>
      <h2 className="title-hero max-w-[18ch] text-balance text-ink">
        Biết người dùng thật sự nói gì về chiếc máy bạn định mua.
      </h2>
      {lead && (
        <div aria-hidden="true" className="relative mt-auto h-[300px]">
          <span className="absolute right-0 bottom-0 flex h-full max-w-[72%] items-end drop-shadow-[0_22px_22px_rgb(61_47_8/0.32)]">
            <PhoneArt
              productId={lead.product.id}
              name={lead.product.name}
              imageUrl={lead.product.image_url}
              className="h-full w-auto"
            />
          </span>
          <div className="glass absolute bottom-0 left-0 flex w-[min(100%,312px)] flex-col gap-3 px-5 py-4.5">
            <strong className="text-base leading-snug">{lead.product.name}</strong>
            {statsOf(lead).map((s) => (
              <div
                key={s.aspect}
                className="grid grid-cols-[18px_78px_minmax(0,1fr)_auto] items-center gap-x-2"
              >
                <AspectIcon aspect={s.aspect} size={18} className="text-primary" />
                <span className="font-semibold">{ASPECT_LABELS[s.aspect]}</span>
                <span className="sent h-2 bg-white/80">
                  <span className="bg-pos" style={{ width: `${(s.n_pos / s.n_total) * 100}%` }} />
                </span>
                <strong className="w-11 text-right">{formatPercent(s.n_pos / s.n_total)}</strong>
              </div>
            ))}
            <span className="text-[13px]">
              Tỉ lệ khen · dựa trên{' '}
              {statsOf(lead)
                .map((s) => s.n_total)
                .join(', ')}{' '}
              lượt nhắc
            </span>
          </div>
        </div>
      )}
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
