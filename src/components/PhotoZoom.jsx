import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * Photo viewer used for events, news covers and the gallery.
 *  - Renders NOTHING when there is no photo (or it fails to load), so there is never an empty placeholder.
 *  - In the page the photo is shown whole, at its own proportions: never cropped, never stretched.
 *    It is as wide as the card allows, and at most 80% of the screen height so a tall photo
 *    still fits on one screen.
 *  - Tapping it opens the photo as large as the screen allows (still uncropped), with a Close button.
 * The enlarged view is portalled to <body> because a fixed element inside the header/blur
 * layers of the public site would be trapped inside them.
 */
export default function PhotoZoom({ src, alt = '', className = '', hint = true }) {
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open])

  if (!src || failed) return null

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View photo${alt ? `: ${alt}` : ''} full size`}
        className="block w-full p-0 m-0 border-0 rounded-2xl overflow-hidden bg-sk-gray cursor-zoom-in"
      >
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="block mx-auto max-w-full max-h-[80vh] w-auto h-auto"
        />
      </button>
      {hint && (
        <p className="font-manrope text-[11px] tracking-[.08em] text-sk-soft mt-2 mb-0 text-center">
          Tap the photo to enlarge
        </p>
      )}

      {open && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt || 'Photo'}
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(21,36,88,.97)',
            display: 'flex', flexDirection: 'column',
            paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 12, flex: '0 0 auto' }}>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{
                background: '#fff', color: '#152458', fontWeight: 700, fontSize: 15,
                padding: '10px 22px', borderRadius: 999, border: 0, minHeight: 44,
              }}
            >
              Close
            </button>
          </div>
          <div style={{ flex: '1 1 0', minHeight: 0, position: 'relative', padding: '0 12px 12px' }}>
            <img
              src={src}
              alt={alt}
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute', inset: '0 12px 12px 12px', width: 'calc(100% - 24px)', height: 'calc(100% - 12px)',
                objectFit: 'contain', touchAction: 'pinch-zoom',
              }}
            />
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
