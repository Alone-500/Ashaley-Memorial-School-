import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

const STATUS_FLOW = {
  student: ['pending', 'interview', 'enrolled', 'rejected'],
  staff: ['pending', 'interview', 'hired', 'rejected'],
}

export default function Admissions() {
  const { profile } = useAuth()
  const [applications, setApplications] = useState(null)
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState('')

  function load() {
    supabase.from('applications').select('*').order('submitted_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setApplications(data)
      })
  }
  useEffect(load, [])

  async function updateStatus(id, status) {
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('applications')
      .update({ status, reviewed_by: user.id }).eq('id', id)
    if (error) setError(error.message)
    else load()
  }

  const filtered = applications?.filter((a) => filter === 'all' || a.status === filter)

  return (
    <div>
      <h1 className="text-2xl mb-6">Admissions</h1>

      <div className="flex flex-wrap gap-2 mb-6">
        {['all', 'pending', 'interview', 'enrolled', 'hired', 'rejected'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-md font-bold capitalize ${
              filter === f ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {applications === null && <p>Loading…</p>}
      {filtered?.length === 0 && <p>No applications match this filter.</p>}

      <div className="space-y-4">
        {filtered?.map((app) => (
          <ApplicationCard
            key={app.id}
            application={app}
            canReview={profile?.role === 'principal'}
            onUpdateStatus={updateStatus}
          />
        ))}
      </div>
    </div>
  )
}

function ApplicationCard({ application, canReview, onUpdateStatus }) {
  const [expanded, setExpanded] = useState(false)
  const data = application.form_data || {}
  const flow = STATUS_FLOW[application.applicant_type] || STATUS_FLOW.student

  const displayName = application.applicant_type === 'student'
    ? data.child_name
    : data.full_name

  const statusColor = application.status === 'enrolled' || application.status === 'hired'
    ? 'bg-violet text-white'
    : application.status === 'rejected'
      ? 'bg-red-700 text-white'
      : 'bg-lavender text-violet-deep'

  return (
    <div className="plain-card">
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center justify-between gap-4 text-left">
        <div>
          <div className="font-bold text-lg">{displayName || 'Unnamed applicant'}</div>
          <div className="text-sm capitalize">{application.applicant_type} application · {new Date(application.submitted_at).toLocaleDateString('en-GB')}</div>
        </div>
        <span className={`text-sm font-bold py-1 px-3 rounded-full capitalize whitespace-nowrap ${statusColor}`}>
          {application.status}
        </span>
      </button>

      {expanded && (
        <div className="mt-4 space-y-3">
          <div className="space-y-1">
            {Object.entries(data).map(([key, value]) => (
              <div key={key} className="flex justify-between text-base border-b border-lavender py-1">
                <span className="font-bold capitalize">{key.replace(/_/g, ' ')}</span>
                <span>{value || '—'}</span>
              </div>
            ))}
          </div>

          {canReview && (
            <div className="flex flex-wrap gap-2 pt-2">
              {flow.filter((s) => s !== application.status).map((s) => (
                <button
                  key={s}
                  onClick={() => onUpdateStatus(application.id, s)}
                  className="btn-outline capitalize"
                >
                  Move to {s}
                </button>
              ))}
            </div>
          )}

          {application.applicant_type === 'student' && application.status === 'enrolled' && (
            <Link to="/admin/students" className="inline-block mt-2 text-violet-deep underline font-bold">
              Go add their student record →
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
