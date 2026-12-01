import { useEffect, useRef, useState } from 'react'
import { ChevronDownIcon, CloseIcon, ZoomIcon } from '@/components/icons'

/** Vuốt ngang quá mức này (px) thì chuyển ảnh. */
const SWIPE = 50

/**
 * Xem ảnh toàn màn hình (MH-02): mũi tên hai bên, phím mũi tên, vuốt; bấm ảnh để phóng to gấp đôi rồi
 * kéo hoặc cuộn để xem; Esc để đóng (dialog của trình duyệt giữ tiêu điểm bên trong).
 */
export function Lightbox(props: {
  images: string[]
  name: string
  start: number
  onClose: (index: number) => void
}) {
  const { images, name, onClose } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(props.start)
  const [zoom, setZoom] = useState(false)
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    const el = dialog.current
    if (!el || el.open) return
    if (el.showModal) el.showModal()
    else el.setAttribute('open', '')
  }, [])

  const go = (step: number) => {
    setZoom(false)
    setIndex((i) => (i + step + images.length) % images.length)
  }
  const arrow =
    'absolute top-1/2 z-1 flex size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-white text-primary shadow-lg hover:bg-sun hover:text-on-sun'
  const tool =
    'flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-page text-ink hover:bg-sun'

  return (
    <dialog
      ref={dialog}
      aria-label={`Ảnh ${name}`}
      onClose={() => onClose(index)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(-1)
        if (e.key === 'ArrowRight') go(1)
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-white p-0 text-ink backdrop:bg-ink/70"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <span className="min-w-0 truncate font-semibold">
            {name}{' '}
            <span className="font-normal text-muted" aria-live="polite">
              {index + 1} / {images.length}
            </span>
          </span>
          <span className="flex flex-none gap-2">
            <button
              type="button"
              className={tool}
              aria-label={zoom ? 'Thu nhỏ ảnh' : 'Phóng to ảnh'}
              aria-pressed={zoom}
              onClick={() => setZoom((v) => !v)}
            >
              <ZoomIcon size={22} />
            </button>
            <button type="button" className={tool} aria-label="Đóng" onClick={() => onClose(index)}>
              <CloseIcon size={22} />
            </button>
          </span>
        </div>
        <div className="relative min-h-0 flex-1">
          <div
            className={`h-full ${zoom ? 'overflow-auto' : 'flex items-center justify-center overflow-hidden p-4 md:px-20'}`}
            onTouchStart={(e) => (touchX.current = e.touches[0]!.clientX)}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0]!.clientX - (touchX.current ?? 0)
              if (!zoom && images.length > 1 && Math.abs(dx) > SWIPE) go(dx < 0 ? 1 : -1)
            }}
          >
            <img
              src={images[index]}
              alt={`Ảnh ${index + 1} của ${name}`}
              onClick={() => setZoom((v) => !v)}
              className={
                zoom
                  ? 'h-[200%] w-auto max-w-none cursor-zoom-out object-contain md:mx-auto'
                  : 'max-h-full max-w-full cursor-zoom-in object-contain'
              }
            />
          </div>
          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Ảnh trước"
                className={`${arrow} left-3`}
                onClick={() => go(-1)}
              >
                <ChevronDownIcon size={24} className="rotate-90" />
              </button>
              <button
                type="button"
                aria-label="Ảnh sau"
                className={`${arrow} right-3`}
                onClick={() => go(1)}
              >
                <ChevronDownIcon size={24} className="-rotate-90" />
              </button>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div className="flex justify-center gap-2 overflow-x-auto px-4 py-3">
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                aria-label={`Xem ảnh ${i + 1}`}
                aria-pressed={i === index}
                onClick={() => {
                  setZoom(false)
                  setIndex(i)
                }}
                className={`size-16 flex-none cursor-pointer overflow-hidden rounded-ctl bg-page ${
                  i === index ? 'border-2 border-primary' : 'border border-line'
                }`}
              >
                <img src={src} alt="" className="size-full object-contain" />
              </button>
            ))}
          </div>
        )}
      </div>
    </dialog>
  )
}
