import { useEffect, useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'
import { useCurrentTerm } from '../../lib/useCurrentTerm'

const CRECHE_NURSERY_LEVELS = ['Creche', 'Nursery 1', 'Nursery 2']
const JHS_LEVELS = ['JHS 1', 'JHS 2', 'JHS 3']

// Used on its own (one student, from the URL) and, with `embedded`, inside the
// class page, where many cards are shown in a stack and printed one per page.
export default function ReportCard({ studentId: studentIdProp, term: termProp, academicYear: yearProp, embedded = false } = {}) {
  const params = useParams()
  const studentId = studentIdProp || params.studentId
  const { profile } = useAuth()
  const [searchParams] = useSearchParams()
  const { academicYear: defaultYear, term: defaultTerm, loading: termLoading } = useCurrentTerm()
  const [term, setTerm] = useState(termProp || searchParams.get('term') || 'Term 1')
  const [academicYear, setAcademicYear] = useState(yearProp || searchParams.get('year') || '')
  const [yearInput, setYearInput] = useState('')

  const [student, setStudent] = useState(null)
  const [classLevelName, setClassLevelName] = useState(null)
  const [sbaRows, setSbaRows] = useState(null)
  const [totals, setTotals] = useState(null)
  const [aggregate, setAggregate] = useState(null)
  const [checklist, setChecklist] = useState(null)
  const [attendance, setAttendance] = useState(null)
  const [reportCard, setReportCard] = useState(null)
  const [signatures, setSignatures] = useState({ teacher: null, principal: null, stamp: null })
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)

  useEffect(() => {
    if (!academicYear) return
    loadEverything()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId, term, academicYear])

  async function loadEverything() {
    setError('')

    const { data: studentData, error: studentErr } = await supabase
      .from('students')
      .select('id, full_name, current_class_id, classes(id, class_levels(name))')
      .eq('id', studentId).single()

    if (studentErr) { setError(studentErr.message); return }
    setStudent(studentData)
    const levelName = studentData.classes?.class_levels?.name
    setClassLevelName(levelName)

    const { data: sba } = await supabase
      .from('sba_records')
      .select('*, subjects(name)')
      .eq('student_id', studentId).eq('term', term).eq('academic_year', academicYear)
    setSbaRows(sba || [])

    const { data: totalRow } = await supabase
      .from('student_term_totals')
      .select('*')
      .eq('student_id', studentId).eq('term', term).eq('academic_year', academicYear)
      .maybeSingle()
    setTotals(totalRow)

    if (JHS_LEVELS.includes(levelName)) {
      const { data: agg } = await supabase.rpc('compute_jhs_aggregate', {
        p_student_id: studentId, p_term: term, p_year: academicYear,
      })
      setAggregate(agg)
    }

    if (CRECHE_NURSERY_LEVELS.includes(levelName)) {
      const { data: ratings } = await supabase
        .from('checklist_ratings')
        .select('rating, checklist_items(statement, checklist_categories(name))')
        .eq('student_id', studentId).eq('term', term).eq('academic_year', academicYear)
      setChecklist(ratings || [])
    }

    // Term-scoped attendance — needs the terms table to know the date range
    const { data: termDates } = await supabase
      .from('terms').select('start_date, end_date')
      .eq('academic_year', academicYear).eq('term', term).maybeSingle()

    if (termDates) {
      const { data: attRows } = await supabase
        .from('attendance').select('status')
        .eq('student_id', studentId)
        .gte('date', termDates.start_date).lte('date', termDates.end_date)
      const present = attRows?.filter((a) => a.status === 'present').length || 0
      setAttendance({ present, total: attRows?.length || 0, datesConfigured: true })
    } else {
      setAttendance({ present: 0, total: 0, datesConfigured: false })
    }

    const { data: rc } = await supabase
      .from('report_cards').select('*')
      .eq('student_id', studentId).eq('term', term).eq('academic_year', academicYear)
      .maybeSingle()
    setReportCard(rc)

    // Signatures — teacher's (submitter) and principal's (approver), plus school stamp
    const sigLookups = { teacher: null, principal: null, stamp: null }
    if (rc?.submitted_by) {
      const { data } = await supabase.from('signatures').select('image_url').eq('profile_id', rc.submitted_by).maybeSingle()
      sigLookups.teacher = data?.image_url || null
    }
    if (rc?.approved_by) {
      const { data } = await supabase.from('signatures').select('image_url').eq('profile_id', rc.approved_by).maybeSingle()
      sigLookups.principal = data?.image_url || null
    }
    const { data: stampData } = await supabase.from('school_stamp').select('image_url').eq('id', 1).maybeSingle()
    sigLookups.stamp = stampData?.image_url || null
    setSignatures(sigLookups)
  }

  async function handleSubmit() {
    setWorking(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('report_cards').upsert({
      student_id: studentId,
      class_id: student.current_class_id,
      term, academic_year: academicYear,
      status: 'pending',
      submitted_by: user.id,
      submitted_at: new Date().toISOString(),
    }, { onConflict: 'student_id,term,academic_year' })
    setWorking(false)
    if (error) setError(error.message)
    else loadEverything()
  }

  async function handleApprove() {
    setWorking(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('report_cards')
      .update({ status: 'approved', approved_by: user.id, approved_at: new Date().toISOString() })
      .eq('id', reportCard.id)
    setWorking(false)
    if (error) setError(error.message)
    else loadEverything()
  }

  useEffect(() => {
    if (!termLoading && defaultYear && !academicYear && !searchParams.get('year')) {
      setTerm(defaultTerm)
      setYearInput(defaultYear)
    }
  }, [termLoading, defaultYear, defaultTerm, academicYear, searchParams])

  if (!academicYear) {
    return (
      <div>
        <h1 className="text-2xl mb-6">Report Card</h1>
        <div className="plain-card max-w-sm">
          <label className="block mb-4">
            <span className="block font-bold mb-2">Term</span>
            <select className="input" value={term} onChange={(e) => setTerm(e.target.value)}>
              <option>Term 1</option><option>Term 2</option><option>Term 3</option>
            </select>
          </label>
          <label className="block mb-4">
            <span className="block font-bold mb-2">Academic Year</span>
            <input className="input" placeholder="e.g. 2026/2027" value={yearInput}
              onChange={(e) => setYearInput(e.target.value)} />
          </label>
          {defaultYear && <p className="text-sm text-violet-deep font-bold mb-3">Pre-filled from the current term setting.</p>}
          <button onClick={() => setAcademicYear(yearInput)} disabled={!yearInput} className="btn-solid w-full">
            Continue
          </button>
        </div>
      </div>
    )
  }

  if (!student) return <p className="p-5">Loading…</p>

  const isCreche = CRECHE_NURSERY_LEVELS.includes(classLevelName)
  const isJHS = JHS_LEVELS.includes(classLevelName)
  const allSubjectsComplete = sbaRows?.every((r) =>
    [r.class_exercise, r.project_practical, r.group_work, r.class_test_1, r.class_test_2, r.exam_score]
      .every((v) => v !== null))

  const canSubmit = !embedded && profile?.role === 'teacher' && (!reportCard || reportCard.status === 'pending')
  const canApprove = !embedded && profile?.role === 'principal' && reportCard?.status === 'pending'

  return (
    <div className={embedded ? 'mb-12 pb-8 border-b-4 border-lavender print:mb-0 print:pb-0 print:border-0 print:break-after-page print:last:break-after-auto' : ''}>
      {!embedded && (
        <Link to={`/admin/students/${studentId}`} className="text-violet-deep underline font-bold print:hidden">← Back to Student</Link>
      )}

      {/* Only visible when printing — the admin nav/header are hidden then,
          so the printed page needs its own school identification */}
      <div className="hidden print:flex items-center gap-3 mb-4">
        <img src="/crest.png" alt="" className="w-14 h-14 object-contain" />
        <div>
          <div className="font-display font-bold text-lg">Ashaley Memorial School Complex</div>
          <div className="text-sm">A205 Mensah Road, Ashaiman</div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4 mt-4 print:mt-0">
        <div className="min-w-0">
          <h1 className="text-2xl mb-1">{student.full_name}</h1>
          <p className="text-lg text-violet-deep font-bold mb-1">{classLevelName}</p>
          <p className="text-base mb-2 sm:mb-6">{term} · {academicYear}</p>
        </div>
        {!embedded && (
          <button onClick={() => window.print()} className="btn-outline print:hidden whitespace-nowrap self-start sm:self-auto mb-4 sm:mb-0">
            Print / Save as PDF
          </button>
        )}
      </div>

      {reportCard && (
        <p className={`inline-block text-sm font-bold py-1 px-3 rounded-full mb-4 capitalize print:hidden ${
          reportCard.status === 'approved' ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'
        }`}>
          {reportCard.status}
        </p>
      )}

      {error && <p className="text-red-700 font-bold mb-4 print:hidden">{error}</p>}

      {!allSubjectsComplete && sbaRows?.length > 0 && (
        <p className="text-sm bg-lavender text-violet-deep font-bold inline-block py-1 px-3 rounded-full mb-4 print:hidden">
          Some subjects aren't fully scored yet
        </p>
      )}

      <div className="plain-card mb-6 overflow-x-auto">
        <h2 className="text-xl mb-3">Subjects</h2>
        <table className="w-full text-base">
          <thead>
            <tr className="text-left border-b-2 border-violet">
              <th className="py-2 pr-2">Subject</th>
              <th className="py-2 pr-2">Class Score</th>
              <th className="py-2 pr-2">Exam Score</th>
              <th className="py-2 pr-2">Total</th>
              <th className="py-2">Grade</th>
            </tr>
          </thead>
          <tbody>
            {sbaRows?.map((r) => (
              <tr key={r.id} className="border-b border-lavender">
                <td className="py-2 pr-2">{r.subjects?.name}</td>
                <td className="py-2 pr-2">{r.class_score?.toFixed(1) ?? '—'}</td>
                <td className="py-2 pr-2">{r.exam_score_halved?.toFixed(1) ?? '—'}</td>
                <td className="py-2 pr-2 font-bold">{r.total_score?.toFixed(1) ?? '—'}</td>
                <td className="py-2 font-bold text-violet-deep">{r.grade ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="plain-card text-center">
          <div className="text-2xl font-display font-bold text-violet-deep">
            {totals?.overall_total?.toFixed(1) ?? '—'}
          </div>
          <div className="text-sm font-bold">Overall Total</div>
        </div>
        <div className="plain-card text-center">
          <div className="text-2xl font-display font-bold text-violet-deep">
            {totals?.class_position ? ordinal(totals.class_position) : '—'}
          </div>
          <div className="text-sm font-bold">Position in Class</div>
        </div>
      </div>

      {isJHS && (
        <div className="plain-card mb-6 text-center">
          <div className="text-2xl font-display font-bold text-violet-deep">{aggregate ?? '—'}</div>
          <div className="text-sm font-bold">BECE Aggregate (best 6, lower is better)</div>
        </div>
      )}

      <div className="plain-card mb-6">
        <h2 className="text-xl mb-2">Attendance</h2>
        {!attendance?.datesConfigured ? (
          <p className="text-base text-violet-deep font-bold">
            Term dates haven't been set yet — go to Academic Terms to enable accurate attendance here.
          </p>
        ) : attendance.total === 0 ? (
          <p className="text-base text-violet-deep font-bold">
            No attendance has been marked for this student yet this term.
          </p>
        ) : (
          <p className="text-lg">Present {attendance.present} out of {attendance.total} school days this term.</p>
        )}
      </div>

      {isCreche && checklist && (
        <div className="plain-card mb-6">
          <h2 className="text-xl mb-3">Developmental Checklist</h2>
          <div className="space-y-1">
            {checklist.map((c, i) => (
              <div key={i} className="flex justify-between text-base border-b border-lavender py-1">
                <span>{c.checklist_items?.statement}</span>
                <span className="font-bold text-violet-deep">{c.rating}</span>
              </div>
            ))}
            {checklist.length === 0 && <p>No ratings entered yet.</p>}
          </div>
        </div>
      )}

      {reportCard?.status === 'approved' && (
        <div className="plain-card mb-6">
          <h2 className="text-xl mb-3">Signed By</h2>
          <div className="flex flex-wrap gap-6">
            {signatures.teacher && (
              <div>
                <img src={signatures.teacher} alt="Teacher signature" className="border-2 border-violet rounded-md bg-white" style={{ width: 150, height: 60, objectFit: 'contain' }} />
                <p className="text-sm font-bold mt-1">Class Teacher</p>
              </div>
            )}
            {signatures.principal && (
              <div>
                <img src={signatures.principal} alt="Principal signature" className="border-2 border-violet rounded-md bg-white" style={{ width: 150, height: 60, objectFit: 'contain' }} />
                <p className="text-sm font-bold mt-1">Principal</p>
              </div>
            )}
            {signatures.stamp && (
              <div>
                <img src={signatures.stamp} alt="School stamp" className="border-2 border-violet rounded-md bg-white" style={{ width: 100, height: 100, objectFit: 'contain' }} />
                <p className="text-sm font-bold mt-1">School Stamp</p>
              </div>
            )}
          </div>
        </div>
      )}

      {canSubmit && (
        <button onClick={handleSubmit} disabled={working} className="btn-solid w-full mb-3 print:hidden">
          {working ? 'Submitting…' : reportCard ? 'Re-submit for Approval' : 'Submit for Approval'}
        </button>
      )}
      {canApprove && (
        <button onClick={handleApprove} disabled={working} className="btn-solid w-full mb-3 print:hidden">
          {working ? 'Approving…' : 'Approve & Apply Signature'}
        </button>
      )}
    </div>
  )
}

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}
