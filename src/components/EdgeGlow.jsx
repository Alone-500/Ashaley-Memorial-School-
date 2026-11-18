import { useEffect, useRef, useState } from 'react'

// Soft semicircles on the page edges (main site only). One is in view at a
// time, they alternate right / left, scroll with the page, and repeat down to
// the end of the page. Each one is built from three stacked layers (gold,
// orange, purple) animated with transform/opacity only, which runs smoothly
// on older phones and doesn't depend on newer CSS features.
export default function EdgeGlow() {
  const ref = useRef(null)
  const [count, setCount] = useState(4)
  const [vh, setVh] = useState(() => (typeof window === 'undefined' ? 800 : window.innerHeight))

  useEffect(() => {
    const el = ref.current
    const parent = el && el.parentElement
    if (!parent) return

    let lastWidth = window.innerWidth
    const update = () => {
      // Ignore height-only changes (mobile address bar showing/hiding)
      // so the semicircles don't jump while scrolling.
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth
        setVh(window.innerHeight)
      }
      const spacing = vh * 1.5
      setCount(Math.max(1, Math.ceil((parent.scrollHeight - vh * 0.7) / spacing)))
    }

    update()
    const ro = new ResizeObserver(update)
    ro.observe(parent)
    window.addEventListener('resize', update)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [vh])

  return (
    <div ref={ref} className="edge-glow" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className={`edge-glow__blob ${i % 2 === 0 ? 'is-right' : 'is-left'}`}
          style={{ top: `${vh * 1.2 + i * vh * 1.5}px`, '--d': `min(clamp(420px, 116vw, 1040px), ${Math.round(vh * 0.92)}px)` }}
        >
          <span className="eg-layer eg-gold" />
          <span className="eg-layer eg-orange" />
          <span className="eg-layer eg-purple" />
        </div>
      ))}
    </div>
  )
}
