import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import {
  ApiError,
  describeError,
  useCart,
  useRemoveCartItem,
  useUpdateCartItem,
  type CartLine,
} from '@/api'
import { PhoneArt } from '@/components/product/PhoneArt'
import { CheckoutSteps } from '@/components/shop/CheckoutSteps'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { QuantityStepper } from '@/components/ui/QuantityStepper'
import { formatVnd } from '@/lib/format'

/**
 * MH-06 · Giỏ hàng — UC24 (Bảng 5.52).
 * Dòng hết hàng hoặc ngừng bán (available = false) được đánh dấu, không tính vào tạm tính và khóa
 * nút đặt hàng (luồng 5a). Từ trang đặt hàng bị trả về vì thiếu hàng (409 OUT_OF_STOCK) thì có
 * thông báo ở đầu trang.
 */
export default function CartPage() {
  const cart = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const fromCheckoutShortage = (location.state as { outOfStock?: boolean } | null)?.outOfStock

  if (cart.isError) {
    return (
      <div data-screen="MH-06" className="mt-4">
        <ErrorNote error={cart.error} onRetry={() => void cart.refetch()} />
      </div>
    )
  }

  const lines = cart.data?.lines ?? []
  const okLines = lines.filter((l) => l.available)
  const count = okLines.reduce((s, l) => s + l.quantity, 0)
  const blocked = lines.length === 0 || okLines.length !== lines.length

  return (
    <div data-screen="MH-06" className="flex flex-col gap-6 pb-4">
      <CheckoutSteps current={1} />
      <h1 className="title-page">
        Giỏ hàng <span className="text-base font-semibold text-muted">· {count} sản phẩm</span>
      </h1>

      {fromCheckoutShortage && !blocked && lines.length > 0 && (
        <div className="note info">Giỏ hàng đã đủ hàng trở lại. Bạn có thể tiếp tục đặt hàng.</div>
      )}
      {fromCheckoutShortage && blocked && lines.length > 0 && (
        <div role="alert" className="note err">
          Một số sản phẩm không còn đủ hàng nên đơn chưa được tạo. Các dòng thiếu hàng được đánh dấu
          bên dưới.
        </div>
      )}

      <div className="flex flex-wrap items-start gap-8 lg:gap-14">
        <section
          aria-label="Các sản phẩm trong giỏ"
          className="flex min-w-0 flex-[999_1_560px] flex-col gap-6"
        >
          {!cart.data ? (
            <div className="h-48 animate-pulse rounded-blk bg-white" aria-busy="true" />
          ) : lines.length === 0 ? (
            <div className="blk flex flex-col items-center gap-3 px-6 py-12 text-center">
              <h2 className="h1">Giỏ hàng trống</h2>
              <p className="m-0 text-ink-2">
                Bạn chưa thêm máy nào. Thử tìm máy theo điều bạn quan tâm.
              </p>
              <Link to="/recommend" className="btn btn-pri btn-lg">
                Nhận gợi ý theo khía cạnh
              </Link>
            </div>
          ) : (
            lines.map((line) => <CartLineRow key={line.product.id} line={line} />)
          )}
        </section>

        <aside
          aria-label="Tổng đơn"
          className="flex w-full flex-[1_1_320px] flex-col gap-4 rounded-blk border border-line bg-white p-6 md:max-w-[400px] md:p-8"
        >
          <h2 className="h1">Tổng đơn</h2>
          <div className="flex justify-between text-ink-2">
            <span>Số máy</span>
            <span>{count}</span>
          </div>
          <div className="flex justify-between text-ink-2">
            <span>Tạm tính</span>
            <span>{formatVnd(cart.data?.subtotal ?? 0)}</span>
          </div>
          <div className="flex justify-between text-ink-2">
            <span>Phí vận chuyển</span>
            <span>Tính ở bước sau</span>
          </div>
          <div className="flex justify-between border-t border-line pt-4 text-[15px]">
            <span>Thành tiền</span>
            <strong className="price">{formatVnd(cart.data?.subtotal ?? 0)}</strong>
          </div>
          <button
            type="button"
            className="btn btn-sun btn-lg mt-1.5 w-full"
            disabled={blocked}
            onClick={() => void navigate('/checkout')}
          >
            Tiến hành đặt hàng
          </button>
          {blocked && lines.length > 0 && (
            <p className="-mt-1.5 mb-0 text-[13px] text-neg-fg">
              Xóa hoặc giảm số lượng các dòng được đánh dấu để tiếp tục.
            </p>
          )}
          <Link to="/" className="btn btn-out w-full">
            Tiếp tục mua sắm
          </Link>
        </aside>
      </div>
    </div>
  )
}

function CartLineRow({ line }: { line: CartLine }) {
  const update = useUpdateCartItem()
  const remove = useRemoveCartItem()
  const [error, setError] = useState<string | null>(null)
  const { product } = line
  const busy = update.isPending || remove.isPending

  const onError = (e: unknown) =>
    setError(
      e instanceof ApiError && e.code === 'OUT_OF_STOCK' ? e.message : describeError(e).message,
    )
  const changeQty = (quantity: number) => {
    setError(null)
    update.mutate({ productId: product.id, quantity }, { onError })
  }
  const removeLine = () => {
    setError(null)
    remove.mutate(product.id, { onError })
  }

  // Dòng không đặt được: hết hàng, không đủ số lượng, hoặc đã ngừng kinh doanh.
  if (!line.available) {
    const reason =
      product.stock === 0
        ? 'Sản phẩm đã hết hàng. Xóa dòng này để tiếp tục đặt hàng.'
        : product.stock < line.quantity
          ? `Chỉ còn ${product.stock} sản phẩm. Giảm số lượng hoặc xóa dòng này.`
          : 'Sản phẩm đã ngừng kinh doanh. Xóa dòng này để tiếp tục đặt hàng.'
    const canReduce = product.stock > 0 && product.stock < line.quantity
    return (
      <article
        aria-label={`${product.name}: không đặt được`}
        className="flex flex-wrap items-center gap-5 rounded-blk border-2 border-warn bg-warn-bg p-4"
      >
        <span className="flex size-24 flex-none items-center justify-center rounded-blk bg-white">
          <PhoneArt
            productId={product.id}
            name={product.name}
            imageUrl={product.image_url}
            height={80}
          />
        </span>
        <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1">
          <h2 className="m-0 text-base font-bold text-ink-2 line-through">{product.name}</h2>
          <p className="m-0 font-bold text-neg-fg">! {reason}</p>
          {error && <p className="m-0 text-[13px] text-neg-fg">{error}</p>}
        </div>
        <div className="flex gap-2">
          {canReduce && (
            <button
              type="button"
              className="btn btn-out"
              disabled={busy}
              onClick={() => changeQty(product.stock)}
            >
              Giảm còn {product.stock}
            </button>
          )}
          <button type="button" className="btn btn-danger" disabled={busy} onClick={removeLine}>
            Xóa
          </button>
        </div>
      </article>
    )
  }

  return (
    <article className="flex flex-wrap gap-6 border-b border-line-strong pb-6">
      <Link
        to={`/products/${product.id}`}
        aria-label={product.name}
        className="flex h-[140px] flex-[0_0_140px] items-center justify-center rounded-blk bg-white md:h-[168px] md:flex-[0_0_168px]"
      >
        <PhoneArt
          productId={product.id}
          name={product.name}
          imageUrl={product.image_url}
          height={130}
        />
      </Link>
      <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5">
        {product.brand.name && (
          <span className="text-[13px] tracking-[0.1em] text-muted uppercase">
            {product.brand.name}
          </span>
        )}
        <h2 className="-mt-1 mb-0 text-lg leading-tight font-bold">
          <Link to={`/products/${product.id}`}>{product.name}</Link>
        </h2>
        <div className="flex flex-wrap justify-between gap-2 text-ink-2">
          <span>
            <span className="price">{formatVnd(line.unit_price)}</span> / chiếc · còn{' '}
            {product.stock}
          </span>
          <strong className="price text-[15px]">{formatVnd(line.line_total)}</strong>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <QuantityStepper
            value={line.quantity}
            max={product.stock}
            disabled={busy}
            onChange={changeQty}
            label={`Số lượng ${product.name}`}
          />
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={removeLine}>
            Xóa
          </button>
        </div>
        {error && (
          <p role="alert" className="m-0 text-[13px] text-neg-fg">
            {error}
          </p>
        )}
      </div>
    </article>
  )
}
