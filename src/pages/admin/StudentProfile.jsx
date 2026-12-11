import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

export default function StudentProfile() {
  const { id } = useParams()
  const { profile } = useAuth()
  const [student, setStudent] = useState(null)
  const [attendance, setAttendance] = useState([])
  const [invoices, setInvoices] = useState([])
  const [error, setError] = useState('')

  const canSeeFinance = profile?.role === 'principal' || profile?.role === 'accountant'

  useEffect(() => {
    supabase.from('student_summary').select('*').eq('id', id).single()
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setStudent(data)
      })

    supabase.from('attendance').select('date, status')
      .eq('student_id', id).order('date', { ascending: false }).limit(30)
      .then(({ data }) => setAttendance(data || []))

    if (canSeeFinance) {
      supabase.from('invoices')
        .select('id, term, academic_year, amount_due, amount_paid, status, fee_types(name)')
        .eq('student_id', id)
        .then(({ data }) => setInvoices(data || []))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (error) {
    return (
      <div>
        <Link to="/admin/students" className="text-violet-deep underline font-bold">← Back to Students</Link>
        <p className="text-red-700 font-bold mt-4">Couldn't load this student: {error}</p>
      </div>
    )
  }

  if (!student) return <p className="text-lg">Loading…</p>

  return (
    <div>
      <Link to="/admin/students" className="text-violet-deep underline font-bold">← Back to Students</Link>

      <h1 className="text-2xl mt-4 mb-1">{student.full_name}</h1>
      <p className="text-lg text-violet-deep font-bold mb-2">{student.class_name || 'No class assigned'}</p>
      <Link to={`/admin/students/${id}/report-card`} className="text-violet-deep underline font-bold text-base">
        View Report Card →
      </Link>
      <div className="mb-4" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="plain-card text-center">
          <div className="text-2xl font-display font-bold text-violet-deep">{student.days_present}</div>
          <div className="text-sm font-bold">Days Present</div>
        </div>
        <div className="plain-card text-center">
          <div className="text-2xl font-display font-bold text-violet-deep">{student.days_absent}</div>
          <div className="text-sm font-bold">Days Absent</div>
        </div>
        {canSeeFinance && (
          <div className="plain-card text-center">
            <div className="text-2xl font-display font-bold text-violet-deep">
              GH₵{Number(student.arrears).toFixed(2)}
            </div>
            <div className="text-sm font-bold">Arrears Owing</div>
          </div>
        )}
      </div>

      <div className="plain-card mb-8">
        <h2 className="text-xl mb-4">Student Details</h2>
        <dl className="space-y-2 text-lg">
          <Row label="Date of Birth" value={student.dob} />
          <Row label="Guardian" value={student.guardian_name} />
          <Row label="Guardian Contact" value={student.guardian_contact} />
          <Row label="Address" value={student.address} />
        </dl>
      </div>

      <div className="plain-card mb-8">
        <h2 className="text-xl mb-4">Recent Attendance</h2>
        {attendance.length === 0 && <p>No attendance recorded yet.</p>}
        <div className="space-y-1">
          {attendance.map((a, i) => (
            <div key={i} className="flex justify-between text-base border-b border-lavender py-1">
              <span>{new Date(a.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              <span className={`font-bold capitalize ${a.status === 'present' ? 'text-violet-deep' : 'text-red-700'}`}>
                {a.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {canSeeFinance && (
        <div className="plain-card">
          <h2 className="text-xl mb-4">Fees & Invoices</h2>
          {invoices.length === 0 && <p>No invoices on record.</p>}
          <div className="space-y-3">
            {invoices.map((inv) => (
              <div key={inv.id} className="border-b border-lavender pb-2">
                <div className="flex justify-between font-bold">
                  <span>{inv.fee_types?.name} — {inv.term} ({inv.academic_year})</span>
                  <span className="capitalize">{inv.status}</span>
                </div>
                <div className="text-base">
                  Due: GH₵{inv.amount_due} · Paid: GH₵{inv.amount_paid}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex flex-col sm:flex-row sm:gap-2">
      <dt className="font-bold min-w-[160px]">{label}:</dt>
      <dd>{value || '—'}</dd>
    </div>
  )
}
