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
    <NavLink to="/" className="flex items-center gap-3 no-underline shrink-0" onClick={() => setOpen(false)}>
      <img
        src="/crest.png"
        alt="Ashaley Memorial School Complex crest"
        className="w-11 h-11 object-contain"
      />
      <span
        className={`font-serif font-semibold text-[17px] sm:text-[19px] leading-[1.1] tracking-tight ${
          light ? 'text-white' : 'text-sk-ink'
        }`}
      >
        Ashaley Memorial<br className="hidden sm:block" /> School Complex
      </span>
    </NavLink>
  )

  return (
    <header className="sticky top-0 z-50 bg-sk-cream/95 backdrop-blur border-b border-[rgba(55,34,65,.15)]">
      <nav className="container-sk min-h-[74px] lg:min-h-[86px] flex items-center justify-between gap-6">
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
          className="lg:hidden w-11 h-11 inline-flex items-center justify-center border border-[rgba(55,34,65,.15)] text-sk-purple font-manrope text-[11px] font-extrabold uppercase tracking-wider"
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

      {/* Full-screen mobile menu */}
      {open && (
        <div
          id="mobile-menu"
          className="lg:hidden fixed inset-0 z-[60] bg-sk-dark overflow-y-auto px-5 sm:px-8 pt-5 pb-10"
        >
          <div className="flex items-center justify-between min-h-[54px]">
            {brand(true)}
            <button
              className="w-11 h-11 inline-flex items-center justify-center border border-white/30 text-white"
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
      )}
    </header>
  )
}
