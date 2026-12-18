import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * Photo viewer used for events, news covers and the gallery.
 *
 * In the page:
 *  - Renders NOTHING when there is no photo (or it fails to load): never an empty placeholder.
 *  - The photo is shown whole at its own proportions (never cropped or stretched), as wide as the
 *    card allows and at most 80% of the screen height.
 *
 * On tap it opens a full-screen viewer:
 *  - Solid background, the whole photo fitted to the screen.
 *  - Pinch or double-tap to zoom in, drag to move around, double-tap again to fit.
 *  - Tap outside the photo, the Close button, Esc, or the phone's Back button closes it.
 * The viewer is portalled to <body> because a fixed element inside the header/blur layers of the
 * public site would be trapped inside them.
 */
export default function PhotoZoom({ src, alt = '', className = '', hint = true }) {
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)

  // Opening adds one history entry so the phone's Back button closes the viewer instead of leaving the page.
  const openViewer = () => {
    window.history.pushState({ ...(window.history.state || {}), photoViewer: true }, '')
    setOpen(true)
  }
  const closeViewer = useCallback(() => {
    setOpen(false)
    if (window.history.state?.photoViewer) window.history.back()
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const onPop = () => setOpen(false)
    const onKey = (e) => { if (e.key === 'Escape') closeViewer() }
    window.addEventListener('popstate', onPop)
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('popstate', onPop)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, closeViewer])

  if (!src || failed) return null

  return (
    <div className={className}>
      <button
        type="button"
        onClick={openViewer}
        aria-label={`View photo${alt ? `: ${alt}` : ''} full screen`}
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
          Tap the photo to view it full screen
        </p>
      )}
      {open && createPortal(<Viewer src={src} alt={alt} onClose={closeViewer} />, document.body)}
    </div>
  )
}

const MAX_SCALE = 5

function Viewer({ src, alt, onClose }) {
  const boxRef = useRef(null)
  const imgRef = useRef(null)
  const [view, setView] = useState({ s: 1, x: 0, y: 0 })
  const viewRef = useRef(view)
  viewRef.current = view
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const lastTap = useRef({ t: 0, x: 0, y: 0 })
  const [showHint, setShowHint] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => setShowHint(false), 3500)
    return () => clearTimeout(t)
  }, [])

  // Keeps the scale in range and stops the photo being dragged out of sight
  const clamp = useCallback((s, x, y) => {
    const box = boxRef.current
    const img = imgRef.current
    const scale = Math.min(MAX_SCALE, Math.max(1, s))
    if (!box || !img || !img.naturalWidth) return { s: scale, x: 0, y: 0 }
    const cw = box.clientWidth
    const ch = box.clientHeight
    const fit = Math.min(cw / img.naturalWidth, ch / img.naturalHeight)
    const mx = Math.max(0, (img.naturalWidth * fit * scale - cw) / 2)
    const my = Math.max(0, (img.naturalHeight * fit * scale - ch) / 2)
    return { s: scale, x: Math.min(mx, Math.max(-mx, x)), y: Math.min(my, Math.max(-my, y)) }
  }, [])

  const centre = () => {
    const r = boxRef.current.getBoundingClientRect()
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 }
  }

  // Zoom to newScale keeping the photo point under (px, py) [relative to the screen centre] where it is
  const zoomAbout = (base, newScale, px, py) => {
    const lx = (px - base.x) / base.s
    const ly = (py - base.y) / base.s
    const s = Math.min(MAX_SCALE, Math.max(1, newScale))
    return clamp(s, px - s * lx, py - s * ly)
  }

  // Is this screen point on the photo itself (as opposed to the empty dark space around it)?
  const onPhoto = (clientX, clientY) => {
    const img = imgRef.current
    if (!img || !img.naturalWidth) return true
    const { cx, cy } = centre()
    const box = boxRef.current
    const fit = Math.min(box.clientWidth / img.naturalWidth, box.clientHeight / img.naturalHeight)
    const v = viewRef.current
    const w = img.naturalWidth * fit * v.s
    const h = img.naturalHeight * fit * v.s
    return Math.abs(clientX - cx - v.x) <= w / 2 && Math.abs(clientY - cy - v.y) <= h / 2
  }

  function onPointerDown(e) {
    boxRef.current.setPointerCapture?.(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, multi: false })
    if (pointers.current.size >= 2) {
      pointers.current.forEach((p) => { p.multi = true })
      const [a, b] = [...pointers.current.values()]
      const { cx, cy } = centre()
      gesture.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        base: viewRef.current,
        mx: (a.x + b.x) / 2 - cx,
        my: (a.y + b.y) / 2 - cy,
      }
    }
  }

  function onPointerMove(e) {
    const p = pointers.current.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    p.x = e.clientX
    p.y = e.clientY
    if (pointers.current.size >= 2 && gesture.current) {
      const [a, b] = [...pointers.current.values()]
      const { cx, cy } = centre()
      const g = gesture.current
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      const mx = (a.x + b.x) / 2 - cx
      const my = (a.y + b.y) / 2 - cy
      const s = Math.min(MAX_SCALE, Math.max(1, g.base.s * (dist / g.dist)))
      const lx = (g.mx - g.base.x) / g.base.s
      const ly = (g.my - g.base.y) / g.base.s
      setView(clamp(s, mx - s * lx, my - s * ly))
    } else if (pointers.current.size === 1 && viewRef.current.s > 1) {
      setView((v) => clamp(v.s, v.x + dx, v.y + dy))
    }
  }

  function onPointerUp(e) {
    const p = pointers.current.get(e.pointerId)
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) gesture.current = null
    if (!p || p.multi || pointers.current.size > 0) return
    if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 10) return // it was a drag, not a tap

    const now = Date.now()
    const lt = lastTap.current
    if (now - lt.t < 320 && Math.hypot(e.clientX - lt.x, e.clientY - lt.y) < 40) {
      // double tap: zoom in where tapped, or back to fit
      const { cx, cy } = centre()
      const v = viewRef.current
      setView(v.s > 1 ? { s: 1, x: 0, y: 0 } : zoomAbout(v, 2.5, e.clientX - cx, e.clientY - cy))
      lastTap.current = { t: 0, x: 0, y: 0 }
    } else {
      lastTap.current = { t: now, x: e.clientX, y: e.clientY }
      // a tap on the empty dark area (not on the photo) closes the viewer
      if (!onPhoto(e.clientX, e.clientY)) onClose()
    }
  }

  function onWheel(e) {
    const { cx, cy } = centre()
    const v = viewRef.current
    setView(zoomAbout(v, v.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - cx, e.clientY - cy))
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt || 'Photo'}
      style={{ position: 'fixed', inset: 0, zIndex: 1000, background: '#0b1330' }}
    >
      <div
        ref={boxRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        style={{ position: 'absolute', inset: 0, touchAction: 'none', overflow: 'hidden', userSelect: 'none', WebkitUserSelect: 'none' }}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
          style={{
            position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain',
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`, transformOrigin: 'center',
            pointerEvents: 'none', willChange: 'transform',
          }}
        />
      </div>

      {/* Close sits beside the gesture area (not inside it) so pointer capture never swallows its tap */}
      <button
        type="button"
        onClick={onClose}
        style={{
          position: 'absolute', zIndex: 2, right: 12, top: 'calc(env(safe-area-inset-top, 0px) + 12px)',
          background: '#fff', color: '#152458', fontWeight: 700, fontSize: 15,
          padding: '10px 22px', borderRadius: 999, border: 0, minHeight: 44,
        }}
      >
        Close
      </button>

      {showHint && (
        <p
          style={{
            position: 'absolute', zIndex: 1, left: 0, right: 0, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)',
            margin: 0, textAlign: 'center', color: 'rgba(255,255,255,.75)', fontSize: 13, pointerEvents: 'none',
          }}
        >
          Pinch or double-tap to zoom
        </p>
      )}
    </div>
  )
}
