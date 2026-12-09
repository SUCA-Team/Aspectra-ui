/**
 * Mock UC17 — hàng đợi sàng lọc của CSKH (Bảng B.7, C.1; vòng đời ba trạng thái: BS-43).
 * Đây cũng là đặc tả chạy được cho backend: điều kiện chuyển trạng thái, kiểm tra dữ liệu, mã lỗi.
 */
import { http, HttpResponse } from 'msw'
import type { EnqueueReviewRequest, ReviewAspectLabel, ResolveQueueRequest } from '@/api/types'
import { isAspectCode, POLARITIES, type AspectCode } from '@/constants/aspects'
import {
  FEEDBACK_TARGETS,
  QUEUE_ACTIONS,
  QUEUE_KINDS,
  QUEUE_RISKS,
  QUEUE_STATUSES,
  type QueueKind,
  type QueueStatus,
} from '@/constants/moderation'
import { SAMPLE_PRODUCT_ID } from '../data/catalog'
import type { MockQueueItem } from '../data/queue'
import type { MockUser } from '../data/users'
import { db, nextId, nowIso } from '../db'
import {
  api,
  authorize,
  fail,
  findProduct,
  pageError,
  paginate,
  readJson,
  sortByQuery,
} from '../http'
import {
  allReviews,
  claimExpired,
  enqueue,
  labelsOf,
  moderationOf,
  queueDetail,
  queueView,
} from '../moderation'

const CS = ['cs_agent'] as const

const alreadyDone = () => fail(409, 'ALREADY_REVIEWED', 'Bình luận này đã được xử lý xong.')
const stale = (message: string) => fail(409, 'INVALID_TRANSITION', message)

/** Cần xử lý: rủi ro cao trước, chờ lâu trước. Đang xử lý: của mình trước. Đã xử lý: mới trước. */
function defaultOrder(user: MockUser) {
  const rank = (q: MockQueueItem) => QUEUE_STATUSES.indexOf(q.status)
  const updated = (q: MockQueueItem) => q.history.at(-1)!.created_at
  return (a: MockQueueItem, b: MockQueueItem) => {
    if (a.status !== b.status) return rank(a) - rank(b)
    if (a.status === 'pending') {
      const risk = QUEUE_RISKS.indexOf(b.risk) - QUEUE_RISKS.indexOf(a.risk)
      return risk || a.created_at.localeCompare(b.created_at)
    }
    if (a.status === 'in_progress') {
      const mine = Number(b.assignee_id === user.id) - Number(a.assignee_id === user.id)
      return mine || updated(a).localeCompare(updated(b))
    }
    return updated(b).localeCompare(updated(a))
  }
}

function find(params: { id?: string | readonly string[] }) {
  return db.queue.find((q) => q.id === Number(params.id))
}

/** Chỉ người đang giữ mục mới được thao tác tiếp. */
function notHolder(item: MockQueueItem, user: MockUser): Response | null {
  if (item.status === 'resolved') return alreadyDone()
  if (item.status === 'pending') return stale('Hãy nhận mục này trước khi xử lý.')
  if (item.assignee_id !== user.id) return stale('Mục này đang do chuyên viên khác xử lý.')
  return null
}

export const moderationHandlers = [
  http.get(api('/review-queue'), ({ request }) => {
    const [user, denied] = authorize(request, CS)
    if (denied) return denied
    const url = new URL(request.url)
    const invalidPage = pageError(url)
    if (invalidPage) return invalidPage
    const status = url.searchParams.get('status')
    const kind = url.searchParams.get('kind')
    if (status && !(QUEUE_STATUSES as readonly string[]).includes(status))
      return fail(422, 'VALIDATION_ERROR', 'Trạng thái không hợp lệ.', { status: 'Không hợp lệ' })
    if (kind && !(QUEUE_KINDS as readonly string[]).includes(kind))
      return fail(422, 'VALIDATION_ERROR', 'Nhóm không hợp lệ.', { kind: 'Không hợp lệ' })
    const q = url.searchParams.get('q')?.trim().toLowerCase()
    const mine = url.searchParams.get('mine') === 'true'
    const owner = (i: MockQueueItem) => i.resolution?.resolver_id ?? i.assignee_id

    const filtered = db.queue
      .filter((i) => !kind || i.kind === (kind as QueueKind))
      .sort(defaultOrder(user))
      .filter((i) => {
        if (!q) return true
        const { review } = queueView(i, user)
        return `${review.content} ${review.product.name}`.toLowerCase().includes(q)
      })
    const counts = Object.fromEntries(
      QUEUE_STATUSES.map((s) => [s, filtered.filter((i) => i.status === s).length]),
    ) as Record<QueueStatus, number>
    const rows = filtered
      .filter((i) => (!status || i.status === status) && (!mine || owner(i) === user.id))
      .map((i) => queueView(i, user))
    const [sorted, invalidSort] = sortByQuery(rows, url, {
      risk: (i) => QUEUE_RISKS.indexOf(i.risk),
      created_at: (i) => i.created_at,
      updated_at: (i) => i.updated_at,
      star: (i) => i.review.star,
      product: (i) => i.review.product.name,
    })
    if (invalidSort) return invalidSort
    const today = nowIso().slice(0, 10)
    const my_resolved_today = db.queue.filter(
      (i) => i.resolution?.resolver_id === user.id && i.resolution.resolved_at.startsWith(today),
    ).length
    return HttpResponse.json({ ...paginate(sorted, url), counts, my_resolved_today })
  }),

  // UC16 bước 4: chuyển một đánh giá vào hàng đợi.
  http.post(api('/review-queue'), async ({ request }) => {
    const [user, denied] = authorize(request, CS)
    if (denied) return denied
    const body = await readJson<EnqueueReviewRequest>(request)
    const review = allReviews().find((r) => r.id === body.review_id)
    if (!review) return fail(404, 'NOT_FOUND', 'Không tìm thấy đánh giá.')
    if (!body.kind || !QUEUE_KINDS.includes(body.kind))
      return fail(422, 'VALIDATION_ERROR', 'Chọn nhóm xử lý.', { kind: 'Không hợp lệ' })
    const open = db.queue.find((i) => i.review_id === review.id && i.status !== 'resolved')
    if (open) return HttpResponse.json(queueDetail(open, user))
    // Kho đánh giá mẫu không gắn sản phẩm: MH-18 hiện chúng ở Galaxy A51.
    const item = enqueue(
      review,
      review.product_id ?? SAMPLE_PRODUCT_ID,
      body.kind,
      [{ code: 'manual', detail: body.note?.trim() || null }],
      user.full_name,
    )
    if (!item) return alreadyDone()
    return HttpResponse.json(queueDetail(item, user), { status: 201 })
  }),

  http.get(api('/review-queue/:id'), ({ request, params }) => {
    const [user, denied] = authorize(request, CS)
    if (denied) return denied
    const item = find(params)
    if (!item) return fail(404, 'NOT_FOUND', 'Không tìm thấy mục trong hàng đợi.')
    return HttpResponse.json(queueDetail(item, user))
  }),

  http.post(api('/review-queue/:id/claim'), ({ request, params }) => {
    const [user, denied] = authorize(request, CS)
    if (denied) return denied
    const item = find(params)
    if (!item) return fail(404, 'NOT_FOUND', 'Không tìm thấy mục trong hàng đợi.')
    if (item.status === 'resolved') return alreadyDone()
    if (item.status === 'in_progress') {
      // Gọi lại do mạng chập chờn: coi như đã nhận.
      if (item.assignee_id === user.id) return HttpResponse.json(queueDetail(item, user))
      if (!claimExpired(item)) return stale('Chuyên viên khác vừa nhận mục này.')
    }
    const at = nowIso()
    item.status = 'in_progress'
    item.assignee_id = user.id
    item.claimed_at = at
    item.history.push({ type: 'claimed', actor: user.full_name, note: null, created_at: at })
    return HttpResponse.json(queueDetail(item, user))
  }),

  http.post(api('/review-queue/:id/release'), ({ request, params }) => {
    const [user, denied] = authorize(request, CS)
    if (denied) return denied
    const item = find(params)
    if (!item) return fail(404, 'NOT_FOUND', 'Không tìm thấy mục trong hàng đợi.')
    const blocked = notHolder(item, user)
    if (blocked) return blocked
    item.status = 'pending'
    item.assignee_id = null
    item.claimed_at = null
    item.history.push({
      type: 'released',
      actor: user.full_name,
      note: null,
      created_at: nowIso(),
    })
    return HttpResponse.json(queueDetail(item, user))
  }),

  http.post(api('/review-queue/:id/resolve'), async ({ request, params }) => {
    const [user, denied] = authorize(request, CS)
    if (denied) return denied
    const item = find(params)
    if (!item) return fail(404, 'NOT_FOUND', 'Không tìm thấy mục trong hàng đợi.')
    const blocked = notHolder(item, user)
    if (blocked) return blocked

    const body = await readJson<ResolveQueueRequest>(request)
    const invalid = (details: Record<string, string>) =>
      fail(422, 'VALIDATION_ERROR', 'Kết quả xử lý chưa hợp lệ.', details)
    const { action } = body
    if (!action || !QUEUE_ACTIONS.includes(action)) return invalid({ action: 'Không hợp lệ' })
    const current = labelsOf(item)
    const finals = new Map(current.map((l) => [l.aspect, l.polarity]))
    for (const l of body.labels ?? []) {
      if (!isAspectCode(l.aspect_code)) return invalid({ labels: 'Khía cạnh không hợp lệ' })
      if (l.polarity !== null && !POLARITIES.includes(l.polarity))
        return invalid({ labels: 'Cực không hợp lệ' })
      finals.set(l.aspect_code, l.polarity)
    }
    const modelOf = (a: AspectCode) => current.find((l) => l.aspect === a)?.model_polarity ?? null
    const changed = [...finals].filter(([a, p]) => p !== modelOf(a)).map(([a]) => a)
    const { target: oldTarget } = moderationOf(item.review_id)
    const reason = body.reason?.trim() || null

    if (action === 'approve' && changed.length > 0)
      return invalid({ labels: 'Đã sửa nhãn thì chọn sửa rồi duyệt' })
    if (action === 'correct' && changed.length === 0)
      return invalid({ labels: 'Chưa có nhãn nào được sửa' })
    if ((action === 'approve' || action === 'correct') && oldTarget === 'irrelevant')
      return invalid({ target: 'Đổi đối tượng trước khi đăng' })
    if (action === 'retarget' && (!body.target || !FEEDBACK_TARGETS.includes(body.target)))
      return invalid({ target: 'Chọn đối tượng phản hồi' })
    if (action === 'retarget' && body.target === oldTarget)
      return invalid({ target: 'Đối tượng chưa thay đổi' })
    if (action === 'reject' && !reason) return invalid({ reason: 'Nhập lý do từ chối' })

    const target = action === 'retarget' ? body.target! : oldTarget
    const hidden = action === 'reject' || target === 'irrelevant'
    db.moderation.set(item.review_id, { status: hidden ? 'rejected' : 'visible', target })
    const settles = action !== 'reject'
    if (settles) {
      const settled: ReviewAspectLabel[] = [...finals].flatMap(([aspect, polarity]) => {
        if (polarity === null) return []
        const model = current.find((l) => l.aspect === aspect)
        // Nhãn do người chốt thì độ tin cậy của mô hình không còn ý nghĩa.
        const confidence = changed.includes(aspect) ? undefined : (model?.confidence ?? undefined)
        return [{ aspect, polarity, confidence, below_tau: false }]
      })
      db.settledLabels.set(item.review_id, settled)
      db.correctedLabels += changed.length
    }
    const at = nowIso()
    item.status = 'resolved'
    item.resolution = {
      action,
      target: action === 'retarget' ? target : null,
      reason,
      changed: settles ? changed : [],
      resolver_id: user.id,
      resolved_at: at,
    }
    item.history.push({ type: 'resolved', actor: user.full_name, note: reason, created_at: at })
    const product = findProduct(item.product_id)
    db.auditLogs.unshift({
      id: nextId('audit'),
      actor: user.full_name,
      action: `review.${action}`,
      target: `Bình luận #${item.review_id}${product ? ` về ${product.name}` : ''}`,
      created_at: at,
    })
    return HttpResponse.json(queueDetail(item, user))
  }),
]
