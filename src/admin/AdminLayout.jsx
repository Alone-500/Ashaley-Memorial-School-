import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from './AuthContext'

// Grouped into 5 categories so the sidebar doesn't require endless
// scrolling — each category collapses/expands independently.
const CATEGORIES = [
  {
    name: 'School',
    items: [
      { to: '/admin/students', label: 'Students', roles: ['principal', 'accountant', 'teacher'] },
      { to: '/admin/teachers', label: 'Teachers & Staff', roles: ['principal', 'accountant'] },
      { to: '/admin/classes', label: 'Classes', roles: ['principal', 'accountant', 'teacher'] },
      { to: '/admin/departments', label: 'Departments', roles: ['principal'] },
      { to: '/admin/teacher-assignments', label: 'Teacher Assignments', roles: ['principal'] },
    ],
  },
  {
    name: 'Academics',
    items: [
      { to: '/admin/sba', label: 'SBA Entry', roles: ['teacher'] },
      { to: '/admin/checklist', label: 'Checklist (Creche/Nursery)', roles: ['teacher'] },
      { to: '/admin/attendance', label: 'Mark Register', roles: ['teacher'] },
      { to: '/admin/approvals', label: 'Pending Approvals', roles: ['principal', 'teacher'] },
      { to: '/admin/timetable', label: 'Timetable', roles: ['principal', 'accountant', 'teacher'] },
      { to: '/admin/academic-terms', label: 'Academic Terms', roles: ['principal'] },
      { to: '/admin/promotion-archive', label: 'Promotion & Archive', roles: ['principal'] },
    ],
  },
  {
    name: 'Admissions & Finance',
    items: [
      { to: '/admin/admissions', label: 'Admissions', roles: ['principal', 'accountant', 'teacher'] },
      { to: '/admin/finance', label: 'Finance', roles: ['principal', 'accountant'] },
    ],
  },
  {
    name: 'Communication',
    items: [
      { to: '/admin/announcements', label: 'Announcements', roles: ['principal', 'accountant', 'teacher'] },
      { to: '/admin/messages', label: 'Messages', roles: ['principal', 'accountant', 'teacher'] },
    ],
  },
  {
    name: 'System',
    items: [
      { to: '/admin/manage-admins', label: 'Manage Admins', roles: ['principal'] },
      { to: '/admin/content', label: 'Website Content', roles: ['principal'] },
      { to: '/admin/settings', label: 'Account Settings', roles: ['principal', 'accountant', 'teacher'] },
    ],
  },
]

export default function AdminLayout() {
  const { profile, signOut } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [expandedCategory, setExpandedCategory] = useState(null)

  // Filter every category's items by role, then drop any category left empty
  const visibleCategories = CATEGORIES
    .map((cat) => ({
      ...cat,
      items: cat.items.filter((item) => profile && item.roles.includes(profile.role)),
    }))
    .filter((cat) => cat.items.length > 0)

  function closeDrawer() {
    setDrawerOpen(false)
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="bg-violet-deep text-white px-5 py-4 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="text-2xl leading-none font-bold px-1"
          >
            ☰
          </button>
          <img src="/crest.png" alt="" className="w-9 h-9" />
          <div className="font-display font-bold">Admin Panel</div>
        </div>
        <button onClick={signOut} className="text-sm font-bold underline">
          Log Out
        </button>
      </header>

      <div className="px-5 py-2 bg-cream text-violet-deep text-sm font-bold print:hidden">
        Logged in as {profile?.full_name} · {profile?.role}
      </div>

      {/* Backdrop */}
      {drawerOpen && (
        <div
          onClick={closeDrawer}
          className="fixed inset-0 bg-black/40 z-40"
        />
      )}

      {/* Slide-out drawer */}
      <div
        className={`fixed top-0 left-0 h-full w-[85%] max-w-xs bg-white z-50 shadow-lg transform transition-transform duration-200 overflow-y-auto print:hidden ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="bg-violet-deep text-white px-5 py-4 flex items-center justify-between">
          <span className="font-display font-bold">Menu</span>
          <button onClick={closeDrawer} aria-label="Close menu" className="text-2xl leading-none font-bold">✕</button>
        </div>

        <NavLink
          to="/admin"
          end
          onClick={closeDrawer}
          className={({ isActive }) =>
            `block px-5 py-3 font-bold text-base border-b border-cream ${isActive ? 'bg-violet text-white' : 'text-violet-deep'}`
          }
        >
          Dashboard
        </NavLink>

        {visibleCategories.map((cat) => {
          const isExpanded = expandedCategory === cat.name
          return (
            <div key={cat.name} className="border-b border-cream">
              <button
                onClick={() => setExpandedCategory(isExpanded ? null : cat.name)}
                className="w-full flex items-center justify-between px-5 py-3 font-bold text-base text-violet-deep"
              >
                {cat.name}
                <span className="text-sm">{isExpanded ? '▲' : '▼'}</span>
              </button>
              {isExpanded && (
                <div className="pb-2">
                  {cat.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={closeDrawer}
                      className={({ isActive }) =>
                        `block pl-8 pr-5 py-2.5 text-base ${isActive ? 'bg-cream font-bold text-violet-deep' : 'text-ink'}`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <main className="flex-1 p-5 md:p-8 max-w-4xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  )
}
