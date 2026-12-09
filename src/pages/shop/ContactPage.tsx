import { BACKEND } from '@/config/backend'
import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { z } from 'zod'
import { ApiError, useCurrentUser, useSendContact, type ContactTopic } from '@/api'
import { CallIcon, ChatIcon, MailIcon, ShieldCheckIcon } from '@/components/icons'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { Field } from '@/components/ui/Field'
import { CONTACT, hotlineHref, zaloHref } from '@/config/contact'
import { PHASE2 } from '@/config/features'
import { applyFieldErrors } from '@/lib/form'
import { trackGlare } from '@/lib/glare'
import { starPoints } from '@/lib/star'

/**
 * MH-26 Liên hệ (BS-47). Giai đoạn 1 chỉ hiện đường dây nóng, Zalo, email, giờ làm việc
 * (PHASE2.contactForm = false, nhóm chốt 02/12). Biểu mẫu gửi email giữ sẵn cho Giai đoạn 2: khách
 * chưa đăng nhập cũng gửi được; đã đăng nhập thì điền sẵn họ tên và email; ?order=AS-… điền sẵn mã
 * đơn. Yêu cầu có mã theo dõi là MH-14 (Giai đoạn 2).
 */

const TOPICS: [ContactTopic, string][] = [
  ['order', 'Đơn hàng'],
  ['product', 'Tư vấn sản phẩm'],
  ['warranty', 'Bảo hành, đổi trả'],
  ['feedback', 'Góp ý'],
  ['other', 'Nội dung khác'],
]
const MAX = 2000

const schema = z.object({
  full_name: z.string().trim().min(1, 'Vui lòng nhập họ và tên'),
  email: z.email('Email không hợp lệ'),
  topic: z.enum(['order', 'product', 'warranty', 'feedback', 'other']),
  order_code: z.string().trim().optional(),
  content: z
    .string()
    .trim()
    .min(10, 'Nội dung cần ít nhất 10 ký tự')
    .max(MAX, 'Nội dung tối đa 2.000 ký tự'),
})
type Values = z.infer<typeof schema>

const STAR = starPoints(200, 210, 200, 0.5)

export default function ContactPage() {
  return (
    <div data-screen="CONTACT" className="flex flex-col gap-4 pt-4 pb-6">
      <h1 className="title-page">Liên hệ</h1>
      {PHASE2.contactForm ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <EmailForm />
          <Channels />
        </div>
      ) : (
        // Giai đoạn 1: chỉ các kênh liên hệ, không có biểu mẫu gửi email.
        <div className="max-w-[560px]">
          <Channels />
        </div>
      )}
    </div>
  )
}

function EmailForm() {
  const [params] = useSearchParams()
  const order = params.get('order') ?? ''
  const { data: user } = useCurrentUser()
  const send = useSendContact()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: '',
      email: '',
      topic: order ? 'order' : 'product',
      order_code: order,
      content: '',
    },
  })
  const { errors } = form.formState
  useEffect(() => {
    if (!user) return
    if (!form.getValues('full_name')) form.setValue('full_name', user.full_name)
    if (!form.getValues('email')) form.setValue('email', user.email)
  }, [user, form])

  const onSubmit = form.handleSubmit((v) =>
    send.mutate(
      { ...v, order_code: v.order_code || undefined },
      {
        onSuccess: () => setSentTo(v.email),
        onError: (e) =>
          void applyFieldErrors(e, form.setError, [
            'full_name',
            'email',
            'topic',
            'order_code',
            'content',
          ]),
      },
    ),
  )
  const generalError =
    send.error && !(send.error instanceof ApiError && Object.keys(send.error.fieldErrors).length)

  if (sentTo) {
    return (
      <section
        role="status"
        className="blk flex flex-col items-center gap-3 px-6 py-14 text-center"
      >
        <span
          aria-hidden="true"
          className="flex size-14 items-center justify-center rounded-full bg-pos-bg text-2xl font-bold text-pos-fg"
        >
          ✓
        </span>
        <h2 className="h1">Đã gửi email</h2>
        <p className="m-0 max-w-[46ch] text-ink-2">
          Cửa hàng sẽ trả lời về <b>{sentTo}</b>.
        </p>
        <button
          type="button"
          className="btn btn-out mt-1"
          onClick={() => {
            setSentTo(null)
            send.reset()
            form.resetField('content')
          }}
        >
          Gửi email khác
        </button>
      </section>
    )
  }

  // Backend chưa có POST /contact (BE-26): chỉ hiện các kênh liên hệ.
  if (!BACKEND.contact) {
    return (
      <section className="blk flex flex-col gap-2 p-6">
        <h2 className="h2">Gửi email</h2>
        <p className="m-0 text-ink-2">
          Biểu mẫu gửi email đang được hoàn thiện. Bạn liên hệ cửa hàng qua hotline hoặc Zalo.
        </p>
      </section>
    )
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-labelledby="h-email"
      className="blk grid gap-4 p-5 sm:grid-cols-2 md:p-7"
    >
      <div className="sm:col-span-2">
        <h2 id="h-email" className="h2">
          Gửi email cho cửa hàng
        </h2>
        <p className="mt-1 mb-0 text-sm text-muted">
          Email được gửi tới {CONTACT.email}. Cửa hàng trả lời về địa chỉ bạn nhập bên dưới.
        </p>
      </div>
      <Field label="Họ và tên" required error={errors.full_name?.message}>
        {(a11y) => (
          <input
            {...a11y}
            {...form.register('full_name')}
            autoComplete="name"
            className={`inp ${errors.full_name ? 'err' : ''}`}
          />
        )}
      </Field>
      <Field label="Email của bạn" required error={errors.email?.message}>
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
      <Field label="Chủ đề" required error={errors.topic?.message}>
        {(a11y) => (
          <select {...a11y} {...form.register('topic')} className="inp">
            {TOPICS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Mã đơn hàng" hint="(nếu có)" error={errors.order_code?.message}>
        {(a11y) => (
          <input
            {...a11y}
            {...form.register('order_code')}
            placeholder="Ví dụ: AS-261130-0001"
            className="inp"
          />
        )}
      </Field>
      <Field label="Nội dung" required error={errors.content?.message} className="sm:col-span-2">
        {(a11y) => (
          <textarea
            {...a11y}
            {...form.register('content')}
            rows={7}
            maxLength={MAX}
            className={`inp leading-relaxed ${errors.content ? 'err' : ''}`}
            placeholder="Bạn cần cửa hàng hỗ trợ điều gì?"
          />
        )}
      </Field>
      {generalError && (
        <div className="sm:col-span-2">
          <ErrorNote error={send.error} />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
        <p className="m-0 max-w-[52ch] text-xs text-muted">
          Thông tin bạn gửi chỉ dùng để trả lời. Xem{' '}
          <Link to="/terms#bao-mat" className="link">
            Chính sách bảo mật
          </Link>
          .
        </p>
        <button type="submit" className="btn btn-pri btn-lg" disabled={send.isPending}>
          {send.isPending ? 'Đang gửi…' : 'Gửi email'}
        </button>
      </div>
    </form>
  )
}

/** Hotline, Zalo, email; số chỉ bấm gọi được khi là số thật (CONTACT.live). */
function Channels() {
  return (
    <aside
      aria-label="Kênh liên hệ"
      onPointerMove={trackGlare}
      className="sunlit flex flex-col gap-4 rounded-blk p-5 md:p-6"
    >
      <svg
        viewBox="0 0 400 400"
        aria-hidden="true"
        className="absolute -right-16 -bottom-24 -z-1 h-[380px] text-white"
      >
        <polygon points={STAR} fill="currentColor" opacity=".5" />
      </svg>
      <h2 className="h2 text-ink">Gọi hoặc nhắn trực tiếp</h2>
      <div className="glass flex flex-col p-2">
        {CONTACT.hotline && (
          <Channel
            icon={<CallIcon size={22} />}
            label="Hotline"
            value={CONTACT.hotline}
            href={hotlineHref}
          />
        )}
        {CONTACT.zalo && (
          <Channel
            icon={<ChatIcon size={22} />}
            label="Zalo"
            value={CONTACT.zalo}
            href={zaloHref}
          />
        )}
        <Channel icon={<MailIcon size={22} />} label="Email" value={CONTACT.email} />
        <Channel
          icon={<ShieldCheckIcon size={22} />}
          label="Giờ làm việc"
          value={CONTACT.hours}
          copy={false}
        />
      </div>
      <nav aria-label="Trợ giúp nhanh" className="flex flex-col gap-1 text-sm font-semibold">
        {[
          ['/account/orders', 'Tra cứu đơn hàng'],
          ['/terms#mua-hang', 'Hướng dẫn mua hàng'],
          ['/terms#doi-tra', 'Chính sách đổi trả'],
          ['/terms#bao-hanh', 'Chính sách bảo hành'],
        ].map(([to, label]) => (
          <Link key={to} to={to!} className="py-1 text-ink underline-offset-4 hover:underline">
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  )
}

function Channel(props: {
  icon: ReactNode
  label: string
  value: string
  href?: string
  copy?: boolean
}) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(props.value)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Trình duyệt chặn bộ nhớ tạm: số vẫn hiện để người dùng tự chép.
    }
  }
  return (
    <div className="flex min-h-14 items-center gap-3 px-3 py-2">
      <span className="flex-none text-primary">{props.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold">{props.label}</span>
        {props.href ? (
          <a href={props.href} className="block text-base font-bold break-words">
            {props.value}
          </a>
        ) : (
          <span className="block text-base font-bold break-words">{props.value}</span>
        )}
      </span>
      {props.copy !== false && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-label={`Sao chép ${props.label.toLowerCase()}`}
          onClick={() => void copy()}
        >
          {copied ? 'Đã chép' : 'Sao chép'}
        </button>
      )}
    </div>
  )
}
