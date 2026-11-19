import { useEffect, useRef, useState } from 'react'

// Fluid gradient background (main site only). It is part of the page, so it
// scrolls with the content, and the same set of five independently animated
// gradient layers repeats in "panels" down the whole page height. Each panel
// starts at a different point of the animation so neighbours never look alike.
// All the motion is CSS (see "Fluid gradient background" in index.css); the
// script only counts how many panels the page needs and pauses the ones that
// are far off-screen, to keep phones fast.
const PANEL_RATIO = 1.1 // panel height = 1.1 x the screen height, so every screen shows all the layers

export default function FluidBackground() {
  const ref = useRef(null)
  const [count, setCount] = useState(6)
  const [vh, setVh] = useState(() => (typeof window === 'undefined' ? 800 : window.innerHeight))

  // How many panels does the page need? (re-measured as content loads/resizes)
  useEffect(() => {
    const parent = ref.current && ref.current.parentElement
    if (!parent) return

    let lastWidth = window.innerWidth
    const update = () => {
      // Ignore height-only changes (mobile address bar) so nothing jumps while scrolling.
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth
        setVh(window.innerHeight)
      }
      setCount(Math.max(1, Math.ceil(parent.scrollHeight / (vh * PANEL_RATIO))))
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

  // Only animate panels that are near the screen
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const panels = root.querySelectorAll('.fg-panel')
    if (!('IntersectionObserver' in window)) {
      panels.forEach((p) => p.classList.add('is-near'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle('is-near', e.isIntersecting)),
      { rootMargin: '100% 0px 100% 0px' }
    )
    panels.forEach((p) => io.observe(p))
    return () => io.disconnect()
  }, [count])

  return (
    <div ref={ref} className="edge-glow" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="fg-panel"
          style={{
            top: `${i * vh * PANEL_RATIO}px`,
            height: `${vh * PANEL_RATIO}px`,
            '--fg-d': `${-i * 9}s`,
          }}
        >
          <span className="fg fg-1" />
          <span className="fg fg-2" />
          <span className="fg fg-3" />
          <span className="fg fg-4" />
          <span className="fg fg-5" />
        </div>
      ))}
    </div>
  )
}
