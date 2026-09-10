import { NavLink } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { IconMenu, IconClose } from './icons'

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

  // Lock page scroll while the full-screen menu is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <>
      <header className="sticky top-0 z-40 bg-violet-deep text-white px-5 md:px-10 py-3 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <NavLink to="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
            <img
              src="/crest.png"
              alt="Ashaley Memorial School Complex crest"
              className="w-10 h-10"
            />
            <span className="font-display font-bold text-base leading-tight">
              Ashaley Memorial<br className="hidden sm:block" /> School Complex
            </span>
          </NavLink>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-full font-bold text-sm ${
                    isActive ? 'bg-white text-violet-deep' : 'text-white hover:bg-white/10'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink to="/admissions" className="ml-2 btn-solid py-2 px-4 text-sm">
              Apply Now
            </NavLink>
          </div>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-2 -mr-2"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label="Open menu"
          >
            <IconMenu className="w-7 h-7" />
          </button>
        </div>
      </header>

      {/* Full-screen mobile menu overlay */}
      {open && (
        <div
          id="mobile-menu"
          className="fixed inset-0 z-50 bg-violet-deep text-white flex flex-col md:hidden"
        >
          <div className="flex items-center justify-between px-5 py-3">
            <div className="flex items-center gap-3">
              <img src="/crest.png" alt="" className="w-10 h-10" />
              <span className="font-display font-bold text-base">Ashaley Memorial</span>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="p-2 -mr-2">
              <IconClose className="w-7 h-7" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-5 py-4 flex flex-col">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `px-2 py-4 border-b border-white/15 font-bold text-lg ${
                    isActive ? 'text-cream' : 'text-white'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="px-5 py-5">
            <NavLink
              to="/admissions"
              onClick={() => setOpen(false)}
              className="btn-solid w-full text-lg"
            >
              Apply Now
            </NavLink>
          </div>
        </div>
      )}
    </>
  )
}
