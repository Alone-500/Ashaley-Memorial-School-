import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from './AuthContext'

export default function AdminLayout() {
  const { profile, signOut } = useAuth()

  const navItems = [
    { to: '/admin', label: 'Dashboard', end: true, roles: ['principal', 'accountant', 'teacher'] },
    { to: '/admin/students', label: 'Students', roles: ['principal', 'accountant', 'teacher'] },
    { to: '/admin/teachers', label: 'Teachers & Staff', roles: ['principal', 'accountant'] },
    { to: '/admin/classes', label: 'Classes', roles: ['principal', 'accountant', 'teacher'] },
    { to: '/admin/sba', label: 'SBA Entry', roles: ['principal', 'teacher'] },
    { to: '/admin/checklist', label: 'Checklist (Creche/Nursery)', roles: ['principal', 'teacher'] },
    { to: '/admin/academic-terms', label: 'Academic Terms', roles: ['principal'] },
    { to: '/admin/attendance', label: 'Mark Register', roles: ['principal', 'teacher'] },
    { to: '/admin/finance', label: 'Finance', roles: ['principal', 'accountant'] },
    { to: '/admin/admissions', label: 'Admissions', roles: ['principal', 'accountant', 'teacher'] },
    { to: '/admin/announcements', label: 'Announcements', roles: ['principal', 'accountant', 'teacher'] },
    { to: '/admin/messages', label: 'Messages', roles: ['principal', 'accountant', 'teacher'] },
    { to: '/admin/timetable', label: 'Timetable', roles: ['principal', 'accountant', 'teacher'] },
    { to: '/admin/departments', label: 'Departments', roles: ['principal'] },
    { to: '/admin/promotion-archive', label: 'Promotion & Archive', roles: ['principal'] },
    { to: '/admin/approvals', label: 'Pending Approvals', roles: ['principal', 'teacher'] },
    { to: '/admin/teacher-assignments', label: 'Teacher Assignments', roles: ['principal'] },
    { to: '/admin/manage-admins', label: 'Manage Admins', roles: ['principal'] },
    { to: '/admin/content', label: 'Website Content', roles: ['principal'] },
    { to: '/admin/settings', label: 'Account Settings', roles: ['principal', 'accountant', 'teacher'] },
  ]

  const visible = navItems.filter((item) => profile && item.roles.includes(profile.role))

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="bg-violet-deep text-white px-5 py-4 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-3">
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

      <nav className="flex overflow-x-auto gap-1 px-5 py-3 border-b-2 border-violet print:hidden">
        {visible.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `whitespace-nowrap px-4 py-2 rounded-md font-bold text-base ${
                isActive ? 'bg-violet text-white' : 'text-violet-deep hover:bg-cream'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <main className="flex-1 p-5 md:p-8 max-w-4xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  )
}
