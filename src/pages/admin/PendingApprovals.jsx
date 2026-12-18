import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

export default function PendingApprovals() {
  const { profile } = useAuth()
  const isPrincipal = profile?.role === 'principal'
  const [pending, setPending] = useState(null)
  const [error, setError] = useState('')
  const [actingId, setActingId] = useState(null)

  async function load() {
    const { data, error } = await supabase
      .from('sba_pending_changes')
      .select('*, students(full_name), subjects(name), classes(class_levels(name))')
      .eq('status', 'pending')
      .order('created_at')

    if (error) setError(error.message)
    else setPending(data)
  }

  useEffect(() => { load() }, [])

  async function handleApprove(id) {
    setActingId(id)
    setError('')
    const { error } = await supabase.rpc('approve_sba_change', { p_change_id: id })
    setActingId(null)
    if (error) setError(error.message)
    else load()
  }

  async function handleReject(id) {
    setActingId(id)
    setError('')
    const { error } = await supabase.rpc('reject_sba_change', { p_change_id: id })
    setActingId(null)
    if (error) setError(error.message)
    else load()
  }

  return (
    <div>
      <h1 className="text-2xl mb-2">Pending Approvals</h1>

      {isPrincipal && <AttendanceEditRequests />}

      {isPrincipal && <h2 className="text-xl mb-2">Score changes</h2>}
      <p className="text-base mb-6">
        Score changes submitted by a homeroom teacher for a subject you're assigned to teach.
      </p>

      {error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {pending === null && <p>Loading…</p>}
      {pending?.length === 0 && <p>Nothing waiting for your review right now.</p>}

      <div className="space-y-4">
        {pending?.map((p) => (
          <div key={p.id} className="plain-card">
            <div className="font-bold text-lg mb-1">{p.students?.full_name}</div>
            <div className="text-base text-violet-deep font-bold mb-3">
              {p.subjects?.name} · {p.classes?.class_levels?.name} · {p.term} ({p.academic_year})
            </div>

            <div className="grid grid-cols-2 gap-2 text-base mb-4">
              <ScoreItem label="Class Exercise" value={p.class_exercise} />
              <ScoreItem label="Project/Practical" value={p.project_practical} />
              <ScoreItem label="Group Work" value={p.group_work} />
              <ScoreItem label="Class Test 1" value={p.class_test_1} />
              <ScoreItem label="Class Test 2" value={p.class_test_2} />
              <ScoreItem label="Exam Score" value={p.exam_score} />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => handleApprove(p.id)}
                disabled={actingId === p.id}
                className="btn-solid flex-1"
              >
                {actingId === p.id ? 'Working…' : 'Approve'}
              </button>
              <button
                onClick={() => handleReject(p.id)}
                disabled={actingId === p.id}
                className="btn-outline flex-1"
              >
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ScoreItem({ label, value }) {
  return (
    <div>
      <span className="font-bold">{label}:</span> {value ?? '—'}
    </div>
  )
}

// ---------- Register edit requests (principal only) ----------
// A homeroom teacher can't change a saved register day without a reason and the principal's approval.
function AttendanceEditRequests() {
  const [requests, setRequests] = useState(null)
  const [error, setError] = useState('')
  const [actingId, setActingId] = useState(null)

  async function load() {
    const { data, error } = await supabase
      .from('attendance_edit_requests')
      .select('id, class_id, date, reason, created_at, classes(academic_year, class_levels(name)), profiles!attendance_edit_requests_requested_by_fkey(full_name)')
      .eq('status', 'pending')
      .order('created_at')
    if (error) { setError(error.message); return }

    // Show what is currently saved for each day so the decision is informed
    const withCounts = await Promise.all((data || []).map(async (r) => {
      const { data: rows } = await supabase
        .from('attendance').select('status').eq('class_id', r.class_id).eq('date', r.date)
      const t = { present: 0, absent: 0, late: 0 }
      rows?.forEach((x) => { if (x.status in t) t[x.status] += 1 })
      return { ...r, saved: t, savedTotal: rows?.length || 0 }
    }))
    setRequests(withCounts)
  }
  useEffect(() => { load() }, [])

  async function answer(id, approve) {
    setActingId(id)
    setError('')
    const { error } = await supabase.rpc('review_attendance_edit', { p_request_id: id, p_approve: approve })
    setActingId(null)
    if (error) setError(error.message)
    else load()
  }

  return (
    <div className="mb-10">
      <h2 className="text-xl mb-2">Register edit requests</h2>
      <p className="text-base mb-4">
        A homeroom teacher has asked to change a day of attendance that was already saved. If you approve, they can change that
        day once.
      </p>

      {error && <p className="text-red-700 font-bold mb-3">{error}</p>}
      {requests === null && !error && <p>Loading…</p>}
      {requests?.length === 0 && <p>No register edits are waiting for you.</p>}

      <div className="space-y-4">
        {requests?.map((r) => (
          <div key={r.id} className="plain-card">
            <div className="font-bold text-lg mb-1">
              {r.classes?.class_levels?.name} · {new Date(`${r.date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
            <div className="text-base text-violet-deep font-bold mb-3">
              Asked by {r.profiles?.full_name || 'a teacher'}
            </div>
            <p className="text-base mb-1"><span className="font-bold">Reason:</span> {r.reason}</p>
            <p className="text-sm mb-4">
              Saved now: {r.saved.present} present, {r.saved.absent} absent, {r.saved.late} late.
            </p>
            <div className="flex gap-3">
              <button onClick={() => answer(r.id, true)} disabled={actingId === r.id} className="btn-solid flex-1">
                {actingId === r.id ? 'Working…' : 'Approve'}
              </button>
              <button onClick={() => answer(r.id, false)} disabled={actingId === r.id} className="btn-outline flex-1">
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
