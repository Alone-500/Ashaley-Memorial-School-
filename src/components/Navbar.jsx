import { useEffect, useState } from 'react'

// One-page site: every link scrolls to its section on the home page.
const links = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'academics', label: 'Academics' },
  { id: 'admissions', label: 'Admissions' },
  { id: 'news', label: 'News' },
  { id: 'events', label: 'Events' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'contact', label: 'Contact' },
]

export function goToSection(id) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  window.history.replaceState(null, '', id === 'home' ? '/' : `/#${id}`)
}

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')

  // Lock page scroll while the full-screen mobile menu is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  // Highlight the section currently under the header
  useEffect(() => {
    function onScroll() {
      let current = 'home'
      for (const { id } of links) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 160) current = id
      }
      setActive(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  function handleNav(e, id) {
    e.preventDefault()
    setOpen(false)
    // wait a tick so the body scroll-lock is released before scrolling
    setTimeout(() => goToSection(id), 30)
  }

  const brand = (light) => (
    <a
      href="/"
      className="flex items-center gap-3 no-underline min-w-0"
      onClick={(e) => handleNav(e, 'home')}
    >
      <img
        src="/crest.png"
        alt="Ashaley Memorial School Complex crest"
        className={`h-12 w-auto sm:h-14 lg:h-16 object-contain shrink-0 ${
          light ? '[filter:drop-shadow(0_0_1.5px_#fff)_drop-shadow(0_0_1.5px_#fff)]' : ''
        }`}
      />
      <span
        className={`font-serif font-semibold text-[16px] sm:text-[19px] leading-[1.15] tracking-tight min-w-0 ${
          light ? 'text-white' : 'text-sk-ink'
        }`}
      >
        Ashaley Memorial<br /> School Complex
      </span>
    </a>
  )

  return (
    <>
      {/* Semi-transparent, taller header */}
      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-md border-b border-[rgba(81,40,152,.12)] shadow-[0_4px_24px_rgba(81,40,152,.06)]">
        <nav className="container-sk min-h-[104px] lg:min-h-[120px] flex items-center justify-between gap-4">
          {brand(false)}

          {/* Desktop links */}
          <div className="hidden lg:flex items-center gap-7 xl:gap-9">
            {links.map((link) => (
              <a
                key={link.id}
                href={link.id === 'home' ? '/' : `/#${link.id}`}
                onClick={(e) => handleNav(e, link.id)}
                className={`font-manrope text-[13px] font-bold no-underline py-2 border-b-2 transition-colors ${
                  active === link.id
                    ? 'text-sk-purple border-sk-gold'
                    : 'text-sk-ink border-transparent hover:text-sk-mid'
                }`}
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Mobile / tablet menu toggle */}
          <button
            className="lg:hidden shrink-0 w-12 h-12 inline-flex items-center justify-center rounded-full border border-[#cdbfe8] bg-white/80 text-sk-purple"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label="Open menu"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M3 7h18M3 12h18M3 17h18" />
            </svg>
          </button>
        </nav>
      </header>

      {/* Full-screen mobile menu, outside the blurred header (a fixed child of a
          backdrop-filter parent would be trapped inside the header). */}
      {open && (
        <div
          id="mobile-menu"
          className="lg:hidden fixed inset-0 z-[60] overflow-y-auto overflow-x-hidden"
          style={{ background: 'linear-gradient(160deg,#512898 0%,#152458 75%)' }}
        >
          <div className="container-sk pt-5 pb-10">
            <div className="flex items-center justify-between gap-4 min-h-[64px]">
              {brand(true)}
              <button
                className="shrink-0 w-12 h-12 inline-flex items-center justify-center rounded-full border border-white/30 text-white"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M5 5l14 14M19 5L5 19" />
                </svg>
              </button>
            </div>
            <div className="grid mt-10">
              {links.map((link) => (
                <a
                  key={link.id}
                  href={link.id === 'home' ? '/' : `/#${link.id}`}
                  onClick={(e) => handleNav(e, link.id)}
                  className={`font-serif text-[27px] sm:text-[30px] no-underline py-4 border-b border-white/15 ${
                    active === link.id ? 'text-sk-gold italic' : 'text-white'
                  }`}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
