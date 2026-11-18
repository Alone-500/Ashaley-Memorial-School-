import { NavLink } from 'react-router-dom'
import { useEffect, useState } from 'react'

const links = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/academics', label: 'Academics' },
  { to: '/admissions', label: 'Admissions' },
  { to: '/news', label: 'News' },
  { to: '/events', label: 'Events' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)

  // Lock page scroll while the full-screen mobile menu is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const brand = (light) => (
    <NavLink
      to="/"
      className="flex items-center gap-3 no-underline min-w-0"
      onClick={() => setOpen(false)}
    >
      <img
        src="/crest.png"
        alt="Ashaley Memorial School Complex crest"
        className="w-10 h-10 sm:w-11 sm:h-11 object-contain shrink-0"
      />
      <span
        className={`font-serif font-semibold text-[16px] sm:text-[19px] leading-[1.15] tracking-tight min-w-0 ${
          light ? 'text-white' : 'text-sk-ink'
        }`}
      >
        Ashaley Memorial<br /> School Complex
      </span>
    </NavLink>
  )

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-none border-b border-[rgba(74,37,105,.12)] shadow-[0_4px_24px_rgba(74,37,105,.06)]">
        <nav className="container-sk min-h-[74px] lg:min-h-[86px] flex items-center justify-between gap-4">
          {brand(false)}

          {/* Desktop links */}
          <div className="hidden lg:flex items-center gap-7 xl:gap-9">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `font-manrope text-[13px] font-bold no-underline py-2 border-b-2 transition-colors ${
                    isActive
                      ? 'text-sk-purple border-sk-purple'
                      : 'text-sk-ink border-transparent hover:text-sk-mid'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          {/* Mobile / tablet menu toggle */}
          <button
            className="lg:hidden shrink-0 w-11 h-11 inline-flex items-center justify-center rounded-full border border-[#dccbe8] bg-white text-sk-purple"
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

      {/* Full-screen mobile menu. Rendered OUTSIDE the header on purpose: a
          fixed element inside a parent with backdrop-filter/transform is
          positioned relative to that parent, not the screen. */}
      {open && (
        <div
          id="mobile-menu"
          className="lg:hidden fixed inset-0 z-[60] overflow-y-auto overflow-x-hidden"
          style={{ background: "linear-gradient(160deg,#4a2569 0%,#291439 70%)" }}
        >
          <div className="container-sk pt-5 pb-10">
            <div className="flex items-center justify-between gap-4 min-h-[54px]">
              {brand(true)}
              <button
                className="shrink-0 w-11 h-11 inline-flex items-center justify-center rounded-full border border-white/30 text-white"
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
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `font-serif text-[27px] sm:text-[30px] no-underline py-4 border-b border-white/15 ${
                      isActive ? 'text-[#d6bddf] italic' : 'text-white'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
