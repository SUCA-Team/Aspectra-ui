import { BACKEND } from '@/config/backend'
import { useSearchParams } from 'react-router'
import { useProductReviews } from '@/api'
import { ReviewItem } from '@/components/review/ReviewItem'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { ListFooter } from '@/components/ui/ListFooter'
import { PHASE2 } from '@/config/features'
import { isServiceTarget, SERVICE_TARGET_NAMES, SERVICE_TARGETS } from '@/constants/moderation'
import { useListParams } from '@/lib/use-list'

/**
 * Phản hồi về dịch vụ (MH-02; Bảng 5.8, hành động B): bình luận nói về nhân viên, giao hàng, website.
 * Vẫn hiển thị nhưng tách khỏi đánh giá sản phẩm và không tính vào điểm của máy. Không có phản hồi
 * nào thì không hiện mục này.
 */
export function ServiceFeedback({ productId }: { productId: number }) {
  return PHASE2.moderation && BACKEND.serviceFeedback ? <Section productId={productId} /> : null
}

function Section({ productId }: { productId: number }) {
  const [params, setParams] = useSearchParams()
  const target = SERVICE_TARGETS.find((t) => t === params.get('service'))
  const paging = useListParams({
    defaultSize: 5,
    sizes: [5, 10, 20],
    prefix: 'sv_',
    preventScrollReset: true,
  })
  const any = useProductReviews(productId, { target: 'service', size: 1 })
  const list = useProductReviews(productId, {
    target: target ?? 'service',
    page: paging.page,
    size: paging.size,
  })
  if (!any.data || any.data.total === 0) return null

  const pick = (next: string | undefined) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        if (next) p.set('service', next)
        else p.delete('service')
        p.delete('sv_page')
        return p
      },
      { preventScrollReset: true },
    )

  return (
    <section
      id="phan-hoi-dich-vu"
      aria-labelledby="h-service"
      className="blk grid scroll-mt-28 gap-7 p-5 md:grid-cols-[280px_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-2">
        <h2 id="h-service" className="h2">
          Phản hồi về dịch vụ
        </h2>
        <p className="m-0 text-[13px] text-muted">
          Người mua nói về nhân viên, giao hàng, website. Không tính vào điểm của máy.
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-3.5">
        <div role="group" aria-label="Loại phản hồi" className="flex flex-wrap gap-2">
          {[undefined, ...SERVICE_TARGETS].map((t) => (
            <button
              key={t ?? 'all'}
              type="button"
              aria-pressed={target === t}
              className={`chip ${target === t ? 'on' : ''}`}
              onClick={() => pick(t)}
            >
              {t ? SERVICE_TARGET_NAMES[t] : 'Tất cả'}
            </button>
          ))}
        </div>
        {list.isError ? (
          <ErrorNote error={list.error} onRetry={() => void list.refetch()} />
        ) : !list.data ? (
          <div className="h-40 animate-pulse rounded-ctl bg-page" aria-busy="true" />
        ) : list.data.total === 0 ? (
          <p className="m-0 border-t border-line py-6 text-center text-ink-2">
            Chưa có phản hồi về {target ? SERVICE_TARGET_NAMES[target].toLowerCase() : 'dịch vụ'}.
          </p>
        ) : (
          <div aria-busy={list.isPlaceholderData || undefined}>
            {list.data.items.map((r) => (
              <ReviewItem
                key={r.id}
                review={r}
                tag={
                  isServiceTarget(r.feedback_target)
                    ? SERVICE_TARGET_NAMES[r.feedback_target]
                    : undefined
                }
              />
            ))}
            <div className="border-t border-line pt-3">
              <ListFooter
                list={paging}
                total={list.data.total}
                noun="phản hồi"
                label="Phân trang phản hồi dịch vụ"
                stale={list.isPlaceholderData}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
