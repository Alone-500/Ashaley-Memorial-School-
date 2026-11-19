import { useEffect, useRef, useState } from 'react'

// Edge semicircles (main site only), on a white page.
// One semicircle is in view at a time, alternating right / left, scrolling with
// the page and repeating down to the end. Inside each one, four colour fields
// (violet, lavender, orange, gold) flow and blend like a fluid gradient.
// All motion is CSS (see "Edge semicircles" in index.css). The script only
// counts how many semicircles the page needs and pauses far-away ones.
const SPACING = 1.5 // distance between semicircles, in screen heights

export default function EdgeGlow() {
  const ref = useRef(null)
  const [count, setCount] = useState(4)
  const [vh, setVh] = useState(() => (typeof window === 'undefined' ? 800 : window.innerHeight))

  useEffect(() => {
    const parent = ref.current && ref.current.parentElement
    if (!parent) return
    let lastWidth = window.innerWidth
    const update = () => {
      // ignore height-only changes (mobile address bar) so nothing jumps while scrolling
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth
        setVh(window.innerHeight)
      }
      setCount(Math.max(1, Math.ceil((parent.scrollHeight - vh * 0.7) / (vh * SPACING))))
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

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const blobs = root.querySelectorAll('.sc')
    if (!('IntersectionObserver' in window)) {
      blobs.forEach((b) => b.classList.add('is-near'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle('is-near', e.isIntersecting)),
      { rootMargin: '60% 0px 60% 0px' }
    )
    blobs.forEach((b) => io.observe(b))
    return () => io.disconnect()
  }, [count])

  return (
    <div ref={ref} className="edge-glow" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className={`sc ${i % 2 === 0 ? 'sc-right' : 'sc-left'}`}
          style={{
            top: `${vh * 1.2 + i * vh * SPACING}px`,
            '--d': `min(clamp(640px, 180vw, 1250px), ${Math.round(vh * 0.9)}px)`,
            '--sc-d': `${-i * 5}s`,
          }}
        >
          <span className="sc-f sc-f1" />
          <span className="sc-f sc-f2" />
          <span className="sc-f sc-f3" />
          <span className="sc-f sc-f4" />
        </div>
      ))}
    </div>
  )
}
