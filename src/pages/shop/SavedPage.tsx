import { useQueries } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { ApiError, productQuery } from '@/api'
import { HeartIcon } from '@/components/icons'
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard'
import { ListFooter } from '@/components/ui/ListFooter'
import { pageRows, useListParams } from '@/lib/use-list'
import { useSavedStore } from '@/stores/saved-store'

/** Sản phẩm đã lưu trên trình duyệt này, mới lưu đứng đầu. Máy không còn trong danh mục thì tự bỏ. */
export default function SavedPage() {
  const ids = useSavedStore((s) => s.ids)
  const remove = useSavedStore((s) => s.remove)
  const paging = useListParams({ defaultSize: 10 })
  const shown = pageRows(ids, paging)
  const products = useQueries({ queries: shown.map((id) => productQuery(id)) })

  const gone = shown.filter((_, i) => {
    const error = products[i]?.error
    return error instanceof ApiError && error.status === 404
  })
  const goneKey = gone.join()
  useEffect(() => {
    if (goneKey) for (const id of goneKey.split(',')) remove(Number(id))
  }, [goneKey, remove])

  return (
    <div data-screen="SAVED" className="flex flex-col gap-4 pt-4 pb-6">
      <div className="flex flex-wrap items-baseline gap-2.5">
        <h1 className="title-page">Sản phẩm đã lưu</h1>
        {ids.length > 0 && <span className="text-muted">{ids.length} sản phẩm</span>}
      </div>
      {ids.length === 0 ? (
        <div className="blk flex flex-col items-center gap-2.5 px-6 py-14 text-center">
          <HeartIcon size={40} className="text-disabled" />
          <h2 className="h2">Chưa lưu sản phẩm nào</h2>
          <p className="m-0 text-ink-2">
            Bấm trái tim trên thẻ sản phẩm để lưu lại. Danh sách chỉ có trên trình duyệt này.
          </p>
          <Link to="/" className="btn btn-pri mt-1">
            Xem sản phẩm
          </Link>
        </div>
      ) : (
        <section aria-label="Danh sách đã lưu" className="blk flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {shown.map((id, i) => {
              const p = products[i]?.data
              return p ? <ProductCard key={id} product={p} /> : <ProductCardSkeleton key={id} />
            })}
          </div>
          <ListFooter list={paging} total={ids.length} noun="sản phẩm" />
        </section>
      )}
    </div>
  )
}
