import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

export default function PendingApprovals() {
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
