import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import {
  ApiError,
  describeError,
  useAdminProduct,
  useBrands,
  useCreateStockMovement,
  useProductAspects,
  useSaveProduct,
  useSetProductStatus,
  useStockMovements,
  type AdminProduct,
  type UpsertProductRequest,
} from '@/api'
import { ErrorNote } from '@/components/ui/ErrorNote'
import { Field } from '@/components/ui/Field'
import { ListFooter } from '@/components/ui/ListFooter'
import { SortBar } from '@/components/ui/SortBar'
import { QuantityStepper } from '@/components/ui/QuantityStepper'
import { ASPECT_LABELS } from '@/constants/aspects'
import {
  MANUAL_STOCK_REASONS,
  PRODUCT_STATUS_LABELS,
  STOCK_REASON_LABELS,
  type ManualStockReason,
} from '@/constants/orders'
import { formatDayTime, formatPercent, formatStar } from '@/lib/format'
import type { SortColumn } from '@/lib/sort'
import { pageRows, useListState } from '@/lib/use-list'
import { NotFoundPage } from '@/pages/StatusPages'

/**
 * MH-17 · Ngành hàng: hồ sơ sản phẩm — UC15 (Bảng 5.52). Dùng chung cho thêm mới và sửa.
 * Thông tin cơ bản, ảnh, thông số; khung tồn kho với loại điều chỉnh (nhập hàng: số nhập thêm;
 * hư hỏng, thất lạc: số mất đi; kiểm kê: số đếm thực tế), số lượng, ghi chú và lịch sử thay đổi;
 * tóm tắt phản hồi khách hàng; ngừng kinh doanh có bước xác nhận.
 * Trạng thái riêng: thêm sản phẩm mới — nhãn sản phẩm mới, điểm khởi đầu theo mức trung bình.
 */

const DEFAULT_SPECS = ['Màn hình', 'Chip', 'RAM', 'Bộ nhớ trong', 'Camera sau', 'Pin']

const schema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên sản phẩm'),
  brand_id: z.string().min(1, 'Chọn hãng'),
  sku: z.string().trim().min(1, 'Vui lòng nhập mã sản phẩm'),
  price: z
    .string()
    .transform((v) => Number(v.replace(/\D/g, '')))
    .pipe(z.number().positive('Giá phải lớn hơn 0')),
  description: z.string().optional(),
  images: z.array(z.object({ url: z.string() })),
  specs: z.array(z.object({ key: z.string(), value: z.string() })),
})
type FormInput = z.input<typeof schema>
type FormOutput = z.output<typeof schema>

export default function ProductEditorPage() {
  const params = useParams()
  const id = params.productId ? Number(params.productId) : null
  const product = useAdminProduct(id)

  if (id !== null) {
    if (product.isError) {
      if (product.error instanceof ApiError && product.error.status === 404) return <NotFoundPage />
      return (
        <div data-screen="MH-17">
          <ErrorNote error={product.error} onRetry={() => void product.refetch()} />
        </div>
      )
    }
    if (!product.data) {
      return <div data-screen="MH-17" className="blk h-96 animate-pulse" aria-busy="true" />
    }
  }
  return <Editor key={id ?? 'new'} product={id !== null ? product.data! : null} />
}

function toForm(p: AdminProduct | null): FormInput {
  return {
    name: p?.name ?? '',
    brand_id: p ? String(p.brand.id) : '',
    sku: p?.sku ?? '',
    price: p ? p.price.toLocaleString('vi-VN') : '',
    description: p?.description ?? '',
    images: (p?.images ?? []).map((url) => ({ url })),
    specs: p
      ? Object.entries(p.specs).map(([key, value]) => ({ key, value }))
      : DEFAULT_SPECS.map((key) => ({ key, value: '' })),
  }
}

function Editor({ product }: { product: AdminProduct | null }) {
  const navigate = useNavigate()
  const location = useLocation()
  const justCreated = (location.state as { created?: boolean } | null)?.created
  const { data: brands } = useBrands()
  const save = useSaveProduct(product?.id ?? null)
  const [saved, setSaved] = useState(false)
  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: toForm(product),
  })
  const { errors } = form.formState
  const images = useFieldArray({ control: form.control, name: 'images' })
  const specs = useFieldArray({ control: form.control, name: 'specs' })

  const onSubmit = form.handleSubmit((v) => {
    setSaved(false)
    const body: UpsertProductRequest = {
      name: v.name,
      brand_id: Number(v.brand_id),
      sku: v.sku,
      price: v.price,
      description: v.description?.trim() || undefined,
      images: v.images.map((i) => i.url.trim()).filter(Boolean),
      specs: Object.fromEntries(
        v.specs.filter((s) => s.key.trim()).map((s) => [s.key.trim(), s.value.trim()]),
      ),
    }
    save.mutate(body, {
      onSuccess: (created) => {
        if (!product) {
          void navigate(`/category/products/${created.id}/edit`, {
            replace: true,
            state: { created: true },
          })
        } else {
          setSaved(true)
          form.reset(toForm(created))
        }
      },
      onError: (error) => {
        if (!(error instanceof ApiError)) return
        for (const [key, message] of Object.entries(error.fieldErrors)) {
          if (['name', 'brand_id', 'sku', 'price'].includes(key)) {
            form.setError(key as 'name', { type: 'server', message })
          }
        }
      },
    })
  })

  const fieldError =
    save.error instanceof ApiError && Object.keys(save.error.fieldErrors).length > 0

  return (
    <div data-screen="MH-17" className="flex flex-col gap-5.5">
      <Link to="/category/products" className="link self-start text-sm">
        ← Sản phẩm và tồn kho
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="title-page">{product ? product.name : 'Thêm sản phẩm'}</h1>
          <p className="m-0 text-ink-2">
            {product
              ? `${product.sku} · ${PRODUCT_STATUS_LABELS[product.status]}`
              : 'Sản phẩm sẽ hiển thị trên cửa hàng ngay khi lưu'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {product && <StatusAction product={product} />}
          <button
            type="submit"
            form="product-form"
            className="btn btn-pri"
            disabled={save.isPending}
          >
            {save.isPending ? 'Đang lưu…' : product ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
          </button>
        </div>
      </div>

      {justCreated && (
        <div role="status" className="note ok">
          Đã tạo sản phẩm. Sản phẩm mang nhãn “Mới về” cho tới khi đủ đánh giá; nhập hàng ở khung
          tồn kho để mở bán.
        </div>
      )}
      {saved && (
        <div role="status" className="note ok">
          Đã lưu thay đổi.
        </div>
      )}
      {save.error && !fieldError && <ErrorNote error={save.error} />}

      <div className="flex flex-wrap items-start gap-5.5">
        <form
          id="product-form"
          noValidate
          onSubmit={onSubmit}
          className="flex min-w-0 flex-[999_1_520px] flex-col gap-5.5"
        >
          <fieldset className="blk m-0 grid gap-3.5 border-0 p-6 sm:grid-cols-2">
            <legend className="h2 float-left mb-1 w-full p-0 sm:col-span-2">
              Thông tin cơ bản
            </legend>
            <Field
              label="Tên sản phẩm"
              required
              error={errors.name?.message}
              className="sm:col-span-2"
            >
              {(a11y) => (
                <input
                  {...a11y}
                  {...form.register('name')}
                  placeholder="Ví dụ: Samsung Galaxy A31"
                  className={`inp ${errors.name ? 'err' : ''}`}
                />
              )}
            </Field>
            <Field label="Hãng" required error={errors.brand_id?.message}>
              {(a11y) => (
                <select
                  {...a11y}
                  {...form.register('brand_id')}
                  className={`inp ${errors.brand_id ? 'err' : ''}`}
                >
                  <option value="">Chọn hãng</option>
                  {/* Có sẵn hãng hiện tại để ô chọn giữ đúng giá trị trong lúc danh sách hãng đang tải. */}
                  {(brands ?? (product ? [product.brand] : [])).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Mã sản phẩm" required error={errors.sku?.message}>
              {(a11y) => (
                <input
                  {...a11y}
                  {...form.register('sku')}
                  placeholder="SP-0024"
                  className={`inp ${errors.sku ? 'err' : ''}`}
                />
              )}
            </Field>
            <Field label="Giá bán (₫)" required error={errors.price?.message}>
              {(a11y) => (
                <input
                  {...a11y}
                  {...form.register('price')}
                  inputMode="numeric"
                  placeholder="0"
                  className={`inp ${errors.price ? 'err' : ''}`}
                />
              )}
            </Field>
            <Field label="Mô tả ngắn" className="sm:col-span-2">
              {(a11y) => (
                <textarea
                  {...a11y}
                  {...form.register('description')}
                  rows={3}
                  className="inp min-h-20"
                />
              )}
            </Field>
          </fieldset>

          <fieldset className="blk m-0 flex flex-col gap-3 border-0 p-6">
            <legend className="h2 float-left mb-1 w-full p-0">Hình ảnh</legend>
            <p className="m-0 text-[13px] text-muted">
              Dán đường dẫn ảnh; ảnh đầu tiên dùng làm ảnh đại diện trên thẻ sản phẩm.
            </p>
            {images.fields.map((f, i) => (
              <div key={f.id} className="flex gap-2">
                <input
                  {...form.register(`images.${i}.url`)}
                  aria-label={`Đường dẫn ảnh ${i + 1}`}
                  placeholder="https://…"
                  className="inp"
                />
                <button
                  type="button"
                  aria-label={`Xóa ảnh ${i + 1}`}
                  className="btn btn-ghost"
                  onClick={() => images.remove(i)}
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-out self-start"
              onClick={() => images.append({ url: '' })}
            >
              + Thêm ảnh
            </button>
          </fieldset>

          <fieldset className="blk m-0 flex flex-col gap-2.5 border-0 p-6">
            <legend className="h2 float-left mb-1 w-full p-0">Thông số kỹ thuật</legend>
            {specs.fields.map((f, i) => (
              <div key={f.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] gap-2">
                <input
                  {...form.register(`specs.${i}.key`)}
                  aria-label="Tên thông số"
                  className="inp"
                />
                <input
                  {...form.register(`specs.${i}.value`)}
                  aria-label="Giá trị"
                  className="inp"
                />
                <button
                  type="button"
                  aria-label="Xóa thông số"
                  className="btn btn-ghost"
                  onClick={() => specs.remove(i)}
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-out self-start"
              onClick={() => specs.append({ key: '', value: '' })}
            >
              + Thêm thông số
            </button>
          </fieldset>
        </form>

        <div className="flex w-full flex-[1_1_320px] flex-col gap-5.5 md:max-w-[420px]">
          {product ? (
            <>
              <StockPanel product={product} />
              <FeedbackPanel product={product} />
            </>
          ) : (
            <section className="blk flex flex-col gap-2 p-6">
              <h2 className="h2">Phản hồi khách hàng</h2>
              <p className="m-0 text-ink-2">
                Sản phẩm mới chưa có đánh giá. Cửa hàng hiển thị nhãn “Mới về” và điểm từng khía
                cạnh tạm lấy theo mức trung bình của ngành hàng cho tới khi có đủ đánh giá. Sau khi
                tạo, nhập hàng ở khung tồn kho để mở bán.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

/** Ngừng kinh doanh có bước xác nhận (UC15 luồng 2a); mở bán lại không cần xác nhận. */
function StatusAction({ product }: { product: AdminProduct }) {
  const setStatus = useSetProductStatus(product.id)
  const [confirming, setConfirming] = useState(false)
  if (product.status === 'discontinued') {
    return (
      <button
        type="button"
        className="btn btn-out"
        disabled={setStatus.isPending}
        onClick={() => setStatus.mutate('active')}
      >
        Mở bán lại
      </button>
    )
  }
  return (
    <>
      <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>
        Ngừng kinh doanh
      </button>
      {confirming && (
        <div
          role="alertdialog"
          aria-labelledby="h-stop"
          className="flex w-full flex-wrap items-center justify-between gap-3 rounded-blk border-2 border-warn bg-warn-bg px-5 py-4 text-warn-fg"
        >
          <span>
            <strong id="h-stop">Ngừng kinh doanh {product.name}?</strong> Sản phẩm sẽ ẩn khỏi cửa
            hàng và không thể thêm vào giỏ. Đơn đang xử lý và đánh giá cũ vẫn được giữ.
          </span>
          <span className="flex gap-2">
            <button
              type="button"
              className="btn border-0 bg-warn text-white"
              disabled={setStatus.isPending}
              onClick={() =>
                setStatus.mutate('discontinued', { onSuccess: () => setConfirming(false) })
              }
            >
              Xác nhận ngừng
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>
              Hủy
            </button>
          </span>
        </div>
      )}
    </>
  )
}

const KIND_LABELS: Record<ManualStockReason, string> = {
  restock: 'Nhập hàng',
  stocktake: 'Kiểm kê',
  damage: 'Hư hỏng, thất lạc',
}

type MovementColumn = 'created_at' | 'quantity' | 'reason' | 'actor'
const MOVEMENT_COLUMNS: SortColumn<MovementColumn>[] = [
  { key: 'created_at', label: 'Thời điểm', kind: 'date' },
  { key: 'quantity', label: 'Số lượng', kind: 'number' },
  { key: 'reason', label: 'Loại', kind: 'text' },
  { key: 'actor', label: 'Người thực hiện', kind: 'text' },
]

function StockPanel({ product }: { product: AdminProduct }) {
  const movements = useStockMovements(product.id)
  const paging = useListState<MovementColumn>({ defaultSize: 10 })
  const create = useCreateStockMovement(product.id)
  const [kind, setKind] = useState<ManualStockReason>('restock')
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')
  const [done, setDone] = useState(false)

  const pick = (k: ManualStockReason) => {
    setKind(k)
    setQty(k === 'stocktake' ? product.stock : 1)
    create.reset()
    setDone(false)
  }
  const diff = kind === 'stocktake' ? qty - product.stock : kind === 'damage' ? -qty : qty
  const apply = () => {
    setDone(false)
    create.mutate(
      { reason: kind, quantity: qty, note: note.trim() || undefined },
      {
        onSuccess: () => {
          setDone(true)
          setNote('')
          setQty(kind === 'stocktake' ? product.stock + diff : 1)
        },
      },
    )
  }

  return (
    <section
      id="ton-kho"
      aria-labelledby="h-stock"
      className="blk flex scroll-mt-24 flex-col gap-3.5 p-6"
    >
      <div className="flex items-baseline justify-between">
        <h2 id="h-stock" className="h2">
          Tồn kho
        </h2>
        <span>
          <strong className="text-2xl">{product.stock}</strong>{' '}
          <span className="text-muted">sản phẩm</span>
        </span>
      </div>
      <div role="radiogroup" aria-label="Loại điều chỉnh" className="flex flex-wrap gap-1.5">
        {MANUAL_STOCK_REASONS.map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() => pick(k)}
            className={`chip ${kind === k ? 'border-sun-strong bg-sun text-on-sun' : ''}`}
          >
            {KIND_LABELS[k]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm">{kind === 'stocktake' ? 'Số đếm thực tế' : 'Số lượng'}</span>
        <QuantityStepper
          value={qty}
          min={kind === 'stocktake' ? 0 : 1}
          max={kind === 'damage' ? Math.max(1, product.stock) : 99_999}
          onChange={setQty}
          label="Số lượng điều chỉnh"
        />
      </div>
      <p className="m-0 text-[13px] text-ink-2">
        {kind === 'stocktake'
          ? `Hệ thống ghi phần chênh lệch ${diff > 0 ? '+' : ''}${diff} so với tồn hiện tại.`
          : `Tồn kho sau điều chỉnh: ${product.stock + diff}.`}
      </p>
      <label className="field">
        <span className="text-[13px] font-semibold text-ink-2">Ghi chú</span>
        <input
          className="inp"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={
            kind === 'restock'
              ? 'Ví dụ: nhập lô tháng 11 từ nhà phân phối'
              : 'Ví dụ: kiểm kê cuối tháng'
          }
        />
      </label>
      <button
        type="button"
        className="btn btn-pri"
        disabled={create.isPending || (kind === 'stocktake' && diff === 0)}
        onClick={apply}
      >
        Ghi nhận điều chỉnh
      </button>
      {done && (
        <p role="status" className="note ok m-0">
          Đã ghi nhận điều chỉnh tồn kho.
        </p>
      )}
      {create.error && (
        <p role="alert" className="note err m-0">
          {create.error instanceof ApiError && create.error.code === 'NEGATIVE_STOCK'
            ? `Số lượng điều chỉnh làm tồn kho bị âm. Tồn hiện tại: ${product.stock}.`
            : describeError(create.error).message}
        </p>
      )}
      <p className="m-0 text-xs text-muted">
        Tồn kho tự trừ khi có đơn mới và tự hoàn khi đơn bị hủy.
      </p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <h3 className="h3">Lịch sử thay đổi</h3>
        {movements.data && movements.data.length > 0 && (
          <SortBar list={paging} columns={MOVEMENT_COLUMNS} initial="Mới nhất trước" />
        )}
      </div>
      {movements.data && movements.data.length === 0 && (
        <p className="m-0 text-sm text-muted">Chưa có biến động nào.</p>
      )}
      <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
        {pageRows(movements.data ?? [], paging, {
          created_at: (m) => m.created_at,
          quantity: (m) => m.quantity,
          reason: (m) => STOCK_REASON_LABELS[m.reason],
          actor: (m) => m.actor,
        }).map((m) => (
          <li
            key={m.id}
            className="flex items-start justify-between gap-3 border-t border-line pt-2.5"
          >
            <span className="flex flex-col">
              <strong className="text-sm">
                {STOCK_REASON_LABELS[m.reason]}
                {m.order_code ? ` ${m.order_code}` : ''}
              </strong>
              <span className="text-[13px] text-muted">
                {formatDayTime(m.created_at)} · {m.order_code ? 'tự động' : (m.actor ?? 'Hệ thống')}
                {m.note ? ` · ${m.note}` : ''}
              </span>
            </span>
            <strong
              className={m.quantity > 0 ? 'text-pos-fg' : m.quantity < 0 ? 'text-neg-fg' : ''}
            >
              {m.quantity > 0 ? `+${m.quantity}` : m.quantity < 0 ? `−${-m.quantity}` : '0'}
            </strong>
          </li>
        ))}
      </ol>
      {movements.data && movements.data.length > 0 && (
        <ListFooter
          list={paging}
          total={movements.data.length}
          noun="thay đổi"
          label="Phân trang lịch sử tồn kho"
        />
      )}
    </section>
  )
}

function FeedbackPanel({ product }: { product: AdminProduct }) {
  const aspects = useProductAspects(product.id)
  const enough = aspects.data?.filter((s) => s.enough_data) ?? []
  const praised = [...enough].sort((a, b) => b.n_pos / b.n_total - a.n_pos / a.n_total)[0]
  const criticized = [...enough]
    .filter((s) => s.n_neg > 0)
    .sort((a, b) => b.n_neg / b.n_total - a.n_neg / a.n_total)
    .slice(0, 2)
  return (
    <section aria-labelledby="h-fb" className="blk flex flex-col gap-2 p-6">
      <h2 id="h-fb" className="h2">
        Phản hồi khách hàng
      </h2>
      {product.is_new || product.review_count === 0 ? (
        <p className="m-0 text-ink-2">
          Sản phẩm mới chưa đủ đánh giá. Cửa hàng hiển thị nhãn “Mới về” và điểm từng khía cạnh tạm
          lấy theo mức trung bình của ngành hàng cho tới khi có đủ đánh giá.
        </p>
      ) : (
        <>
          <span>
            <span className="stars">★</span> {formatStar(product.avg_star)} · {product.review_count}{' '}
            đánh giá
            {praised && ` · khen nhiều nhất: ${ASPECT_LABELS[praised.aspect]}`}
          </span>
          {criticized.length > 0 && (
            <span className="text-neg-fg">
              Bị chê nhiều nhất:{' '}
              {criticized
                .map((s) => `${ASPECT_LABELS[s.aspect]} (${formatPercent(s.n_neg / s.n_total)})`)
                .join(', ')}
            </span>
          )}
          <Link to={`/category/overview`} className="link mt-1 text-sm">
            Xem trên bảng tổng quan →
          </Link>
        </>
      )}
    </section>
  )
}
