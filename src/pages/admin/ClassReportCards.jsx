import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'
import { useCurrentTerm } from '../../lib/useCurrentTerm'
import ReportCard from './ReportCard'

const CRECHE_NURSERY_LEVELS = ['Creche', 'Nursery 1', 'Nursery 2']

// All report cards of one class: the class teacher forwards them to the headmaster,
// the headmaster reviews and approves them (applying signature + school stamp),
// and anyone allowed can print the whole class, one card per page.
export default function ClassReportCards() {
  const { classId } = useParams()
  const { profile } = useAuth()
  const { academicYear: defaultYear, term: defaultTerm, loading: termLoading } = useCurrentTerm()

  const [term, setTerm] = useState('Term 1')
  const [year, setYear] = useState('')
  const [klass, setKlass] = useState(null)
  const [students, setStudents] = useState(null)
  const [cards, setCards] = useState({})          // student_id -> report card row
  const [scored, setScored] = useState({})        // student_id -> true when every subject is fully scored
  const [signed, setSigned] = useState({ mine: null, stamp: null, checked: false })
  const [show, setShow] = useState(false)         // show the stack of full report cards
  const [filter, setFilter] = useState('all')     // 'all' | 'approved'
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!termLoading && defaultYear && !year) { setTerm(defaultTerm); setYear(defaultYear) }
  }, [termLoading, defaultYear, defaultTerm, year])

  useEffect(() => {
    supabase.from('classes')
      .select('id, academic_year, homeroom_teacher_id, class_levels(name)')
      .eq('id', classId).maybeSingle()
      .then(({ data, error }) => { if (error) setError(error.message); else setKlass(data) })
    supabase.from('students').select('id, full_name').eq('current_class_id', classId).order('full_name')
      .then(({ data }) => setStudents(data || []))
  }, [classId])

  async function loadCards() {
    if (!year || !students) return
    const ids = students.map((s) => s.id)
    if (ids.length === 0) { setCards({}); setScored({}); return }

    const { data: rc } = await supabase.from('report_cards').select('*')
      .in('student_id', ids).eq('term', term).eq('academic_year', year)
    const m = {}
    ;(rc || []).forEach((r) => { m[r.student_id] = r })
    setCards(m)

    const { data: sba } = await supabase.from('sba_records')
      .select('student_id, class_exercise, project_practical, group_work, class_test_1, class_test_2, exam_score')
      .in('student_id', ids).eq('term', term).eq('academic_year', year)
    const by = {}
    ;(sba || []).forEach((r) => {
      const ok = [r.class_exercise, r.project_practical, r.group_work, r.class_test_1, r.class_test_2, r.exam_score].every((v) => v !== null)
      by[r.student_id] = by[r.student_id] === undefined ? ok : by[r.student_id] && ok
    })
    setScored(by)
  }

  useEffect(() => { loadCards() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [students, term, year])

  // Is the signature / stamp the headmaster needs actually uploaded?
  useEffect(() => {
    if (!profile?.id) return
    Promise.all([
      supabase.from('signatures').select('image_url').eq('profile_id', profile.id).maybeSingle(),
      supabase.from('school_stamp').select('image_url').eq('id', 1).maybeSingle(),
    ]).then(([a, b]) => setSigned({ mine: a.data?.image_url || null, stamp: b.data?.image_url || null, checked: true }))
  }, [profile?.id])

  const isPrincipal = profile?.role === 'principal'
  const isClassTeacher = profile?.role === 'teacher' && klass?.homeroom_teacher_id === profile?.id
  const levelName = klass?.class_levels?.name
  const usesSba = !CRECHE_NURSERY_LEVELS.includes(levelName)

  const statusOf = (id) => cards[id]?.status || 'none'
  const list = students || []
  const notApproved = list.filter((s) => statusOf(s.id) !== 'approved')
  const toForward = list.filter((s) => statusOf(s.id) === 'none' || statusOf(s.id) === 'pending')
  const pending = list.filter((s) => statusOf(s.id) === 'pending')
  const approved = list.filter((s) => statusOf(s.id) === 'approved')
  const incomplete = usesSba ? toForward.filter((s) => !scored[s.id]) : []
  const shown = filter === 'approved' ? approved : list

  async function forwardAll() {
    setError(''); setNotice('')
    if (toForward.length === 0) { setNotice('Nothing to forward. Every report card is already approved.'); return }
    const warn = incomplete.length > 0
      ? `\n\n${incomplete.length} of them still have subjects that are not fully scored.`
      : ''
    if (!window.confirm(`Forward ${toForward.length} report card${toForward.length === 1 ? '' : 's'} to the headmaster for review and approval?${warn}`)) return

    setBusy(true)
    const { data: { user } } = await supabase.auth.getUser()
    const now = new Date().toISOString()
    const rows = toForward.map((s) => ({
      student_id: s.id, class_id: classId, term, academic_year: year,
      status: 'pending', submitted_by: user.id, submitted_at: now,
    }))
    const { error } = await supabase.from('report_cards').upsert(rows, { onConflict: 'student_id,term,academic_year' })
    setBusy(false)
    if (error) { setError(`Couldn't forward the report cards: ${error.message}`); return }
    setNotice(`${rows.length} report card${rows.length === 1 ? '' : 's'} forwarded to the headmaster.`)
    await loadCards(); setReloadKey((k) => k + 1)
  }

  async function approveAll() {
    setError(''); setNotice('')
    if (pending.length === 0) { setNotice('There are no report cards waiting for approval.'); return }
    if (!signed.mine && !window.confirm('You have not uploaded your signature yet, so the approved report cards will have no headmaster signature. Approve anyway?')) return
    if (!window.confirm(`Approve ${pending.length} report card${pending.length === 1 ? '' : 's'}? Your signature and the school stamp will be applied to each of them.`)) return

    setBusy(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('report_cards')
      .update({ status: 'approved', approved_by: user.id, approved_at: new Date().toISOString() })
      .in('student_id', pending.map((s) => s.id)).eq('term', term).eq('academic_year', year).eq('status', 'pending')
    setBusy(false)
    if (error) { setError(`Couldn't approve: ${error.message}`); return }
    setNotice(`${pending.length} report card${pending.length === 1 ? '' : 's'} approved with your signature and the school stamp.`)
    await loadCards(); setReloadKey((k) => k + 1)
  }

  if (error && !klass) return <p className="text-red-700 font-bold">{error}</p>
  if (!klass || students === null) return <p>Loading…</p>

  if (!isPrincipal && !isClassTeacher) {
    return (
      <div>
        <Link to="/admin/classes" className="text-violet-deep underline font-bold">← Back to Classes</Link>
        <p className="mt-4 text-lg">Class report cards are available to the principal and to this class's teacher.</p>
      </div>
    )
  }

  const badge = (status) =>
    status === 'approved' ? ['Approved', 'bg-violet text-white']
    : status === 'pending' ? ['Waiting for headmaster', 'bg-lavender text-violet-deep']
    : ['Not forwarded yet', 'bg-white text-red-700 border border-red-700']

  return (
    <div>
      <div className="print:hidden">
        <Link to="/admin/classes" className="text-violet-deep underline font-bold">← Back to Classes</Link>
        <h1 className="text-2xl mt-4 mb-1">Report Cards · {levelName}</h1>
        <p className="text-base mb-6">{klass.academic_year} · {students.length} student{students.length === 1 ? '' : 's'}</p>

        <div className="plain-card mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block font-bold mb-2">Term</span>
            <select className="input" value={term} onChange={(e) => { setTerm(e.target.value); setShow(false) }}>
              <option>Term 1</option><option>Term 2</option><option>Term 3</option>
            </select>
          </label>
          <label className="block">
            <span className="block font-bold mb-2">Academic Year</span>
            <input className="input" placeholder="e.g. 2026/2027" value={year}
              onChange={(e) => { setYear(e.target.value); setShow(false) }} />
          </label>
        </div>

        {error && <p className="text-red-700 font-bold mb-4">{error}</p>}
        {notice && <p className="text-violet-deep font-bold mb-4">{notice}</p>}

        {/* what the headmaster needs before approving */}
        {isPrincipal && signed.checked && (!signed.mine || !signed.stamp) && (
          <div className="plain-card mb-4 border-2 border-red-700">
            <p className="font-bold text-red-700">
              {!signed.mine && !signed.stamp ? 'Your signature and the school stamp have not been uploaded yet.'
                : !signed.mine ? 'Your signature has not been uploaded yet.'
                : 'The school stamp has not been uploaded yet.'}
            </p>
            <p className="text-base">
              Approved report cards can only show them once they are uploaded.{' '}
              <Link to="/admin/settings" className="text-violet-deep underline font-bold">Open Account Settings</Link>
            </p>
          </div>
        )}

        <div className="plain-card mb-6 space-y-3">
          <div className="text-base">
            <span className="font-bold">{approved.length}</span> approved ·{' '}
            <span className="font-bold">{pending.length}</span> waiting for the headmaster ·{' '}
            <span className="font-bold">{list.length - approved.length - pending.length}</span> not forwarded yet
          </div>

          {isClassTeacher && (
            <>
              <button onClick={forwardAll} disabled={busy || !year || toForward.length === 0} className="btn-solid w-full">
                {busy ? 'Forwarding…' : `Forward ${toForward.length} report card${toForward.length === 1 ? '' : 's'} to the headmaster`}
              </button>
              {incomplete.length > 0 && (
                <p className="text-sm font-bold text-red-700">
                  {incomplete.length} student{incomplete.length === 1 ? ' has' : 's have'} subjects that are not fully scored yet.
                </p>
              )}
            </>
          )}

          {isPrincipal && (
            <button onClick={approveAll} disabled={busy || !year || pending.length === 0} className="btn-solid w-full">
              {busy ? 'Approving…' : `Approve ${pending.length} and apply signature & stamp`}
            </button>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button onClick={() => setShow((v) => !v)} className="btn-outline flex-1" disabled={list.length === 0}>
              {show ? 'Hide the report cards' : 'Review all report cards'}
            </button>
            {show && (
              <button onClick={() => window.print()} className="btn-outline flex-1">Print all (one per page)</button>
            )}
          </div>
          {show && (
            <label className="block">
              <span className="block font-bold mb-2">Show</span>
              <select className="input" value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">All students (unapproved cards print without the headmaster's signature and stamp)</option>
                <option value="approved">Approved report cards only</option>
              </select>
            </label>
          )}
        </div>

        <h2 className="text-xl mb-3">Students</h2>
        <div className="space-y-2 mb-8">
          {list.map((s) => {
            const [label, cls] = badge(statusOf(s.id))
            return (
              <div key={s.id} className="plain-card !py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                <div className="min-w-0">
                  <div className="font-bold">{s.full_name}</div>
                  {usesSba && statusOf(s.id) !== 'approved' && (
                    <div className="text-sm">{scored[s.id] ? 'All subjects scored' : 'Some subjects not fully scored'}</div>
                  )}
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <span className={`text-sm font-bold py-1 px-3 rounded-full ${cls}`}>{label}</span>
                  <Link
                    to={`/admin/students/${s.id}/report-card?term=${encodeURIComponent(term)}&year=${encodeURIComponent(year)}`}
                    className="text-violet-deep underline font-bold text-base"
                  >
                    Open
                  </Link>
                </div>
              </div>
            )
          })}
          {list.length === 0 && <p>No students are in this class yet.</p>}
        </div>
      </div>

      {show && year && (
        <div>
          {shown.length === 0 && <p className="print:hidden">No report cards to show for this selection.</p>}
          {shown.map((s) => (
            <ReportCard key={`${s.id}-${term}-${year}-${reloadKey}`} studentId={s.id} term={term} academicYear={year} embedded />
          ))}
        </div>
      )}
    </div>
  )
}
