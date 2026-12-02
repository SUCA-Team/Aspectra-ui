import { BACKEND } from '@/config/backend'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useSearchParams } from 'react-router'
import { z } from 'zod'
import {
  ApiError,
  describeError,
  useAdminUsers,
  useAuditLogs,
  useCreateStaff,
  useCurrentUser,
  useUpdateUser,
  type AdminUser,
  type AdminUserColumn,
  type AuditLogColumn,
} from '@/api'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { Field } from '@/components/ui/Field'
import { ListFooter } from '@/components/ui/ListFooter'
import { SortableTh } from '@/components/ui/SortableTh'
import { SortBar } from '@/components/ui/SortBar'
import { ROLE_LABELS, STAFF_ROLES, USER_ROLES, type UserRole } from '@/constants/roles'
import { formatDateTime } from '@/lib/format'
import type { SortColumn } from '@/lib/sort'
import { useListParams } from '@/lib/use-list'

/**
 * MH-21 · Hệ thống: tài khoản và phân quyền — UC19 (Bảng 5.52).
 * Bảng tài khoản lọc theo vai trò; tạo tài khoản nhân viên với mật khẩu ban đầu (tối thiểu 8 ký
 * tự, trao trực tiếp — lời mời qua email là Giai đoạn 2); khóa (có bước xác nhận), mở khóa, đổi vai
 * trò; nhật ký thao tác. Trạng thái riêng: không thao tác được trên tài khoản của chính mình.
 */

const COLUMNS: SortColumn<AdminUserColumn>[] = [
  { key: 'full_name', label: 'Tài khoản', kind: 'text' },
  { key: 'role', label: 'Vai trò', kind: 'number', ends: ['người mua', 'quản trị'] },
  { key: 'is_locked', label: 'Trạng thái', kind: 'number', ends: ['hoạt động', 'đã khóa'] },
  { key: 'last_login_at', label: 'Đăng nhập gần nhất', kind: 'date' },
]
const LOG_COLUMNS: SortColumn<AuditLogColumn>[] = [
  { key: 'created_at', label: 'Thời điểm', kind: 'date' },
  { key: 'actor', label: 'Người thực hiện', kind: 'text' },
  { key: 'action', label: 'Thao tác', kind: 'text' },
  { key: 'target', label: 'Đối tượng', kind: 'text' },
]

const ACTION_LABELS: Record<string, string> = {
  'user.create': 'tạo',
  'user.lock': 'khóa',
  'user.unlock': 'mở khóa',
  'user.role': 'đổi vai trò',
  'model.approve': 'duyệt đưa vào vận hành',
  'model.reject': 'từ chối',
  'model.restore': 'khôi phục',
  'run.create': 'chạy',
  'run.publish': 'duyệt công bố',
  'run.reject': 'từ chối công bố',
  'run.schedule': 'đặt',
  'review.approve': 'duyệt',
  'review.correct': 'sửa nhãn và duyệt',
  'review.retarget': 'đổi đối tượng',
  'review.reject': 'từ chối',
}

const staffSchema = z.object({
  full_name: z.string().trim().min(1, 'Vui lòng nhập họ và tên'),
  email: z.email('Email không hợp lệ'),
  role: z.enum(STAFF_ROLES),
  password: z.string().min(8, 'Mật khẩu ban đầu tối thiểu 8 ký tự'),
})
type StaffValues = z.infer<typeof staffSchema>

export default function AccountsPage() {
  const [params, setParams] = useSearchParams()
  const roleParam = params.get('role')
  const role = USER_ROLES.find((r) => r === roleParam)
  const paging = useListParams({ defaultSize: 20, columns: COLUMNS })
  const users = useAdminUsers({
    role,
    // Backend chưa sắp xếp theo cột (BE-12) thì không gửi, tiêu đề cột không bấm được.
    sort_by: BACKEND.columnSort ? paging.sort?.key : undefined,
    order: BACKEND.columnSort ? paging.sort?.order : undefined,
    page: paging.page,
    size: paging.size,
  })
  const { data: me } = useCurrentUser()
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState<string | null>(null)

  const update = (patch: Record<string, string | undefined>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v)
        else next.delete(k)
      }
      next.delete('page')
      return next
    })

  const tabs: [UserRole | undefined, string][] = [
    [undefined, 'Tất cả'],
    ['buyer', 'Người mua'],
    ['sales_staff', 'Bán hàng'],
    ['category_manager', 'Ngành hàng'],
    ['cs_agent', 'CSKH'],
    ['admin', 'Quản trị'],
  ]

  return (
    <div data-screen="MH-21" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-page">Tài khoản và phân quyền</h1>
        <button
          type="button"
          className="btn btn-pri"
          aria-expanded={creating}
          onClick={() => {
            setCreating((v) => !v)
            setCreated(null)
          }}
        >
          + Tạo tài khoản nhân viên
        </button>
      </div>

      {creating && (
        <CreateStaffForm
          onDone={(email) => {
            setCreating(false)
            setCreated(email)
          }}
          onCancel={() => setCreating(false)}
        />
      )}
      {created && (
        <div role="status" className="note ok">
          Đã tạo tài khoản {created}. Trao mật khẩu ban đầu trực tiếp cho nhân viên.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div role="tablist" aria-label="Lọc theo vai trò" className="flex flex-wrap gap-1.5">
          {tabs.map(([key, label]) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={role === key}
              onClick={() => update({ role: key })}
              className={`h-ctl cursor-pointer rounded-full border px-3.5 text-sm ${
                role === key
                  ? 'border-sun-strong bg-sun font-bold text-on-sun'
                  : 'border-line-strong bg-white font-semibold text-ink-2'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <SortBar list={paging} columns={COLUMNS} initial="Mặc định" />
      </div>

      <div className="table-scroll">
        {users.isError ? (
          <div className="p-4">
            <ErrorNote error={users.error} onRetry={() => void users.refetch()} />
          </div>
        ) : !users.data ? (
          <div className="h-48 animate-pulse" aria-busy="true" />
        ) : users.data.total === 0 ? (
          <p className="m-0 px-4 py-10 text-center text-ink-2">
            Không có tài khoản nào ở vai trò này.
          </p>
        ) : (
          <>
            <table className="w-full min-w-[880px] border-collapse">
              <thead>
                <tr className="bg-page text-left text-ink-2">
                  {COLUMNS.map((c) =>
                    BACKEND.columnSort ? (
                      <SortableTh key={c.key} list={paging} column={c} />
                    ) : (
                      <th key={c.key} scope="col" className="px-3 py-3 font-semibold">
                        {c.label}
                      </th>
                    ),
                  )}
                  <th scope="col" className="px-3 py-3">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.data.items.map((u) => (
                  <UserRow key={u.id} user={u} isSelf={u.id === me?.id} />
                ))}
              </tbody>
            </table>
            <ListFooter
              inTable
              list={paging}
              total={users.data.total}
              noun="tài khoản"
              label="Phân trang tài khoản"
              stale={users.isPlaceholderData}
            />
          </>
        )}
      </div>

      {BACKEND.auditLogs && <AuditLogSection />}
    </div>
  )
}

function CreateStaffForm({
  onDone,
  onCancel,
}: {
  onDone: (email: string) => void
  onCancel: () => void
}) {
  const create = useCreateStaff()
  const form = useForm<StaffValues>({
    resolver: zodResolver(staffSchema),
    defaultValues: { role: 'sales_staff' },
  })
  const { errors } = form.formState
  const onSubmit = form.handleSubmit((v) =>
    create.mutate(
      { ...v, full_name: v.full_name.trim() },
      {
        onSuccess: (user) => onDone(user.email),
        onError: (e) => {
          if (!(e instanceof ApiError)) return
          for (const [k, message] of Object.entries(e.fieldErrors)) {
            if (['full_name', 'email', 'role', 'password'].includes(k)) {
              form.setError(k as keyof StaffValues, { type: 'server', message })
            }
          }
        },
      },
    ),
  )
  const generalError =
    create.error &&
    !(create.error instanceof ApiError && Object.keys(create.error.fieldErrors).length)

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label="Tạo tài khoản nhân viên"
      className="blk grid gap-3.5 p-6 md:grid-cols-2 lg:grid-cols-4"
    >
      <Field label="Họ và tên" required error={errors.full_name?.message}>
        {(a11y) => (
          <input
            {...a11y}
            {...form.register('full_name')}
            placeholder="Nguyễn Văn A"
            className={`inp ${errors.full_name ? 'err' : ''}`}
          />
        )}
      </Field>
      <Field label="Email công việc" required error={errors.email?.message}>
        {(a11y) => (
          <input
            {...a11y}
            {...form.register('email')}
            type="email"
            placeholder="ten@aspectra.test"
            className={`inp ${errors.email ? 'err' : ''}`}
          />
        )}
      </Field>
      <Field label="Vai trò" required error={errors.role?.message}>
        {(a11y) => (
          <select {...a11y} {...form.register('role')} className="inp">
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Mật khẩu ban đầu" required hint="(≥ 8 ký tự)" error={errors.password?.message}>
        {(a11y) => (
          <input
            {...a11y}
            {...form.register('password')}
            type="text"
            autoComplete="off"
            className={`inp ${errors.password ? 'err' : ''}`}
          />
        )}
      </Field>
      <div className="flex flex-wrap items-center gap-2.5 md:col-span-2 lg:col-span-4">
        <button type="submit" className="btn btn-pri" disabled={create.isPending}>
          Tạo tài khoản
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Hủy
        </button>
        <p className="m-0 text-[13px] text-muted">
          Quản trị viên đặt mật khẩu ban đầu và trao trực tiếp cho nhân viên. Tài khoản người mua do
          khách tự đăng ký.
        </p>
      </div>
      {generalError && (
        <div className="md:col-span-2 lg:col-span-4">
          <ErrorNote error={create.error} />
        </div>
      )}
    </form>
  )
}

function UserRow({ user, isSelf }: { user: AdminUser; isSelf: boolean }) {
  const update = useUpdateUser()
  const [confirmLock, setConfirmLock] = useState(false)
  const [editingRole, setEditingRole] = useState(false)
  const [role, setRole] = useState<UserRole>(user.role)
  const mutateAnd = (body: Parameters<typeof update.mutate>[0]['body'], after?: () => void) =>
    update.mutate({ id: user.id, body }, { onSuccess: after })

  return (
    <>
      <tr className="border-t border-line">
        <td className="px-3 py-3">
          <strong className="block">{user.full_name}</strong>
          <span className="text-[13px] text-muted">{user.email}</span>
        </td>
        <td className="px-3 py-3">
          {editingRole ? (
            <span className="flex items-center gap-1.5">
              <select
                aria-label={`Vai trò mới của ${user.full_name}`}
                className="inp w-auto"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-pri btn-sm"
                disabled={update.isPending || role === user.role}
                onClick={() => mutateAnd({ role }, () => setEditingRole(false))}
              >
                Lưu
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingRole(false)}
              >
                Hủy
              </button>
            </span>
          ) : (
            <span
              className={`rounded-md px-2.5 py-0.5 text-[13px] font-bold ${
                user.role === 'buyer'
                  ? 'bg-neu-bg text-neu-fg'
                  : 'bg-primary-tint text-primary-strong'
              }`}
            >
              {ROLE_LABELS[user.role]}
            </span>
          )}
        </td>
        <td className="px-3 py-3">
          <span
            className={`rounded-md px-2.5 py-0.5 text-[13px] font-bold ${
              user.is_locked ? 'bg-neg-bg text-neg-fg' : 'bg-pos-bg text-pos-fg'
            }`}
          >
            {user.is_locked ? 'Đã khóa' : 'Hoạt động'}
          </span>
        </td>
        <td className="px-3 py-3 text-ink-2">
          {user.last_login_at ? formatDateTime(user.last_login_at) : '—'}
        </td>
        <td className="px-3 py-2.5 text-right whitespace-nowrap">
          {isSelf ? (
            <span className="text-[13px] font-semibold text-muted">Tài khoản của bạn</span>
          ) : (
            <span className="inline-flex gap-1.5">
              {user.is_locked ? (
                <button
                  type="button"
                  className="btn btn-sm border-pos text-pos-fg"
                  disabled={update.isPending}
                  onClick={() => mutateAnd({ is_locked: false })}
                >
                  Mở khóa
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setConfirmLock(true)}
                >
                  Khóa
                </button>
              )}
              {!editingRole && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditingRole(true)}
                >
                  Đổi vai trò
                </button>
              )}
            </span>
          )}
        </td>
      </tr>
      {confirmLock && (
        <tr>
          <td colSpan={5} className="px-3 pb-3">
            <div
              role="alertdialog"
              aria-label={`Khóa tài khoản ${user.full_name}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-blk border-2 border-warn bg-warn-bg px-4 py-3 text-warn-fg"
            >
              <span>
                <strong>Khóa tài khoản {user.full_name}?</strong> Mọi phiên đăng nhập của tài khoản
                này bị hủy ngay; tài khoản không bị xóa để giữ lịch sử thao tác.
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  className="btn border-0 bg-warn text-white"
                  disabled={update.isPending}
                  onClick={() => mutateAnd({ is_locked: true }, () => setConfirmLock(false))}
                >
                  Xác nhận khóa
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setConfirmLock(false)}
                >
                  Hủy
                </button>
              </span>
            </div>
          </td>
        </tr>
      )}
      {update.error && (
        <tr>
          <td colSpan={5} className="px-3 pb-3 text-sm text-neg-fg">
            {describeError(update.error).message}
          </td>
        </tr>
      )}
    </>
  )
}

function AuditLogSection() {
  const paging = useListParams({ defaultSize: 10, columns: LOG_COLUMNS, prefix: 'log_' })
  const logs = useAuditLogs({
    sort_by: paging.sort?.key,
    order: paging.sort?.order,
    page: paging.page,
    size: paging.size,
  })
  return (
    <section aria-labelledby="h-audit" className="blk flex flex-col gap-3 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 id="h-audit" className="h2">
          Nhật ký thao tác
        </h2>
        <SortBar list={paging} columns={LOG_COLUMNS} initial="Mới nhất trước" />
      </div>
      {logs.isError ? (
        <ErrorNote error={logs.error} />
      ) : !logs.data ? (
        <div className="h-24 animate-pulse rounded-ctl bg-page" />
      ) : logs.data.total === 0 ? (
        <p className="m-0 text-muted">Chưa có thao tác nào.</p>
      ) : (
        <>
          <ol className="m-0 flex list-none flex-col p-0">
            {logs.data.items.map((l) => (
              <li
                key={l.id}
                className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-t border-line py-2.5"
              >
                <span>
                  <strong>{l.actor}</strong> {ACTION_LABELS[l.action] ?? l.action}{' '}
                  <span className="text-ink-2">
                    {l.target.charAt(0).toLowerCase() + l.target.slice(1)}
                  </span>
                </span>
                <span className="text-sm text-muted">{formatDateTime(l.created_at)}</span>
              </li>
            ))}
          </ol>
          <ListFooter
            list={paging}
            total={logs.data.total}
            noun="thao tác"
            label="Phân trang nhật ký"
            stale={logs.isPlaceholderData}
          />
        </>
      )}
    </section>
  )
}
