import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

export default function Dashboard() {
  const { profile } = useAuth()
  const [studentCount, setStudentCount] = useState(null)
  const [classCount, setClassCount] = useState(null)
  const [pendingAdmissions, setPendingAdmissions] = useState(null)
  const [pendingApprovals, setPendingApprovals] = useState(null)
  const [pendingAttendance, setPendingAttendance] = useState(null)
  const [finance, setFinance] = useState(null)
  const [myClasses, setMyClasses] = useState([])

  useEffect(() => {
    supabase.from('students').select('id', { count: 'exact', head: true })
      .then(({ count }) => setStudentCount(count))
    supabase.from('classes').select('id', { count: 'exact', head: true })
      .then(({ count }) => setClassCount(count))

    if (profile?.role === 'principal' || profile?.role === 'accountant') {
      supabase.from('applications').select('id', { count: 'exact', head: true }).eq('status', 'pending')
        .then(({ count }) => setPendingAdmissions(count))
    }

    if (profile?.role === 'teacher') {
      supabase.from('classes').select('id, academic_year, class_levels(name)')
        .eq('homeroom_teacher_id', profile.id)
        .then(({ data }) => setMyClasses(data || []))
    }

    if (profile?.role === 'principal') {
      supabase.from('attendance_edit_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending')
        .then(({ count }) => setPendingAttendance(count))
    }

    if (profile?.role === 'teacher' || profile?.role === 'principal') {
      supabase.from('sba_pending_changes').select('id', { count: 'exact', head: true }).eq('status', 'pending')
        .then(({ count }) => setPendingApprovals(count))
    }

    if (profile?.role === 'principal' || profile?.role === 'accountant') {
      Promise.all([
        supabase.from('payments').select('amount').eq('voided', false),
        supabase.from('invoices').select('amount_due, amount_paid'),
      ]).then(([{ data: payments }, { data: invoices }]) => {
        const collected = payments?.reduce((sum, p) => sum + Number(p.amount), 0) || 0
        const outstanding = invoices?.reduce((sum, i) => sum + Math.max(0, Number(i.amount_due) - Number(i.amount_paid)), 0) || 0
        setFinance({ collected, outstanding })
      })
    }
  }, [profile])

  return (
    <div>
      <h1 className="text-2xl mb-2">Welcome, {profile?.full_name?.split(' ')[0] || ''}</h1>
      <p className="text-lg mb-6 capitalize">Role: {profile?.role}</p>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="plain-card text-center">
          <div className="text-3xl font-bold text-violet-deep">{studentCount ?? '—'}</div>
          <div className="text-base">Students</div>
        </div>
        <div className="plain-card text-center">
          <div className="text-3xl font-bold text-violet-deep">{classCount ?? '—'}</div>
          <div className="text-base">Classes</div>
        </div>
      </div>

      {(profile?.role === 'teacher' || profile?.role === 'principal') && pendingApprovals !== null && (
        <div className="plain-card mb-4">
          <p className="text-base">
            <span className="font-bold text-violet-deep">{pendingApprovals}</span> SBA change{pendingApprovals !== 1 ? 's' : ''} waiting for your approval.
          </p>
        </div>
      )}

      {profile?.role === 'principal' && pendingAttendance > 0 && (
        <div className="plain-card mb-4">
          <p className="text-base mb-3">
            <span className="font-bold text-violet-deep">{pendingAttendance}</span> register edit request{pendingAttendance !== 1 ? 's' : ''} waiting for your approval.
          </p>
          <Link to="/admin/approvals" className="btn-solid w-full no-underline">Review requests</Link>
        </div>
      )}

      {(profile?.role === 'principal' || profile?.role === 'accountant') && pendingAdmissions !== null && (
        <div className="plain-card mb-4">
          <p className="text-base">
            <span className="font-bold text-violet-deep">{pendingAdmissions}</span> pending admission application{pendingAdmissions !== 1 ? 's' : ''} to review.
          </p>
        </div>
      )}

      {(profile?.role === 'principal' || profile?.role === 'accountant') && finance && (
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="plain-card text-center">
            <div className="text-2xl font-bold text-violet-deep">GH₵{finance.collected.toFixed(2)}</div>
            <div className="text-sm">Total Collected</div>
          </div>
          <div className="plain-card text-center">
            <div className="text-2xl font-bold text-violet-deep">GH₵{finance.outstanding.toFixed(2)}</div>
            <div className="text-sm">Outstanding</div>
          </div>
        </div>
      )}

      {profile?.role === 'teacher' && myClasses.map((c) => (
        <div key={c.id}>
        <div className="plain-card mb-4">
          <p className="text-base mb-3">
            <span className="font-bold text-violet-deep">{c.class_levels?.name}</span> · {c.academic_year}
            {' '}— take your class's attendance register.
          </p>
          <Link to="/admin/attendance" className="btn-solid w-full no-underline">
            Take attendance
          </Link>
        </div>
        <div className="plain-card mb-4">
          <p className="text-base mb-3">
            <span className="font-bold text-violet-deep">{c.class_levels?.name}</span> · {c.academic_year}
            {' '}— forward your class's report cards to the headmaster, or print them.
          </p>
          <Link to={`/admin/classes/${c.id}/report-cards`} className="btn-solid w-full no-underline">
            Class report cards
          </Link>
        </div>
        </div>
      ))}

      {profile?.role === 'teacher' && (
        <p className="mt-2 text-lg">
          You'll see students and classes assigned to you. Use SBA Entry to record scores and
          Attendance to mark your class register.
        </p>
      )}

      {profile?.role === 'principal' && <StorageUsage />}
    </div>
  )
}

// File storage (photos), not database size — the free tier's 500MB database
// limit won't realistically be reached for decades at this school's scale
// (worked out in chat), so a bar for that would just be noise. The 1GB file
// storage limit is the one actually worth watching as photos accumulate.
function StorageUsage() {
  const [usage, setUsage] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.rpc('get_storage_usage').then(({ data, error }) => {
      if (error) setError(error.message)
      else setUsage(data)
    })
  }, [])

  const LIMIT_BYTES = 1024 * 1024 * 1024
  const totalBytes = usage?.reduce((sum, b) => sum + Number(b.total_bytes), 0) ?? 0
  const percentUsed = Math.min(100, (totalBytes / LIMIT_BYTES) * 100)
  const mb = (bytes) => (bytes / (1024 * 1024)).toFixed(1)

  return (
    <div className="plain-card mt-6">
      <h2 className="text-xl mb-3">File Storage</h2>
      {error && <p className="text-red-700 font-bold">{error}</p>}
      {!error && usage === null && <p>Loading…</p>}

      {usage && (
        <>
          <div className="w-full bg-lavender rounded-full h-4 mb-2 overflow-hidden">
            <div className="bg-violet h-4 rounded-full transition-all" style={{ width: `${percentUsed}%` }} />
          </div>
          <p className="text-base font-bold mb-4">
            {mb(totalBytes)} MB of 1024 MB used ({percentUsed.toFixed(1)}%)
          </p>
          <div className="space-y-1 text-sm">
            {usage.map((b) => (
              <div key={b.bucket_id} className="flex justify-between">
                <span className="capitalize">{b.bucket_id} — {b.file_count} file{b.file_count !== 1 ? 's' : ''}</span>
                <span>{mb(b.total_bytes)} MB</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
