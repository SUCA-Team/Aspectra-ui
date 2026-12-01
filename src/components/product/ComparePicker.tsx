import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { productsQuery } from '@/api'
import { formatVnd } from '@/lib/format'
import { useDebounced } from '@/lib/use-debounced'
import { PhoneArt } from './PhoneArt'

/** Ô tìm và thêm một máy vào trang so sánh; chưa gõ thì gợi ý máy được đánh giá cao. */
export function ComparePicker(props: { exclude: readonly number[]; onPick: (id: number) => void }) {
  const [q, setQ] = useState('')
  const term = useDebounced(q.trim(), 200)
  const found = useQuery(
    productsQuery({ q: term.length >= 2 ? term : undefined, sort: 'rating', size: 8 }),
  )
  const items = (found.data?.items ?? []).filter((p) => !props.exclude.includes(p.id)).slice(0, 4)
  return (
    <div className="flex h-full flex-col gap-2 rounded-blk border border-dashed border-line-strong p-3">
      <label className="field">
        <span className="text-[13px] font-semibold text-ink-2">Thêm máy để so sánh</span>
        <input
          type="search"
          className="inp"
          placeholder="Tên máy"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <ul className="m-0 flex list-none flex-col p-0">
        {items.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="grid min-h-11 w-full cursor-pointer grid-cols-[32px_minmax(0,1fr)] items-center gap-2 rounded-ctl border-0 bg-transparent px-1.5 py-1 text-left hover:bg-sun-soft"
              onClick={() => props.onPick(p.id)}
            >
              <PhoneArt
                productId={p.id}
                name={p.name}
                imageUrl={p.image_url}
                className="h-9 w-auto"
              />
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold">{p.name}</span>
                <span className="block text-xs text-muted">{formatVnd(p.price)}</span>
              </span>
            </button>
          </li>
        ))}
        {found.data && items.length === 0 && (
          <li className="px-1.5 py-2 text-xs text-muted">Không có máy nào khớp.</li>
        )}
      </ul>
    </div>
  )
}
