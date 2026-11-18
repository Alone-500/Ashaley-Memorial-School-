import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useCurrentTerm } from '../../lib/useCurrentTerm'

const COMPONENT_FIELDS = [
  { key: 'class_exercise', label: 'Class Exercise', max: 20 },
  { key: 'project_practical', label: 'Project / Practical Work', max: 20 },
  { key: 'group_work', label: 'Group Work / Presentation', max: 20 },
  { key: 'class_test_1', label: 'Class Test 1', max: 20 },
  { key: 'class_test_2', label: 'Class Test 2', max: 20 },
]
const ALL_FIELDS = [...COMPONENT_FIELDS.map((f) => f.key), 'exam_score']

export default function SbaEntry() {
  const { academicYear: defaultYear, term: defaultTerm, loading: termLoading } = useCurrentTerm()
  const [term, setTerm] = useState('Term 1')
  const [academicYear, setAcademicYear] = useState('')
  const [yearInput, setYearInput] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [assignments, setAssignments] = useState(null)
  const [selected, setSelected] = useState(null) // { class_id, subject_id, class_name, subject_name, directAccess }
  const [students, setStudents] = useState(null)
  const [expandedStudentId, setExpandedStudentId] = useState(null)
  const [error, setError] = useState('')

  // ---------- Load what this teacher can see, and mark direct vs. propose-only ----------
  useEffect(() => {
    async function loadAssignments() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Direct assignments: an explicit teacher_subjects row = instant write rights
      const { data: subjectTeaching } = await supabase
        .from('teacher_subjects')
        .select('subject_id, class_id, subjects(name), classes(id, class_levels(name))')
        .eq('teacher_id', user.id)

      const directKeys = new Set()
      const combined = new Map()

      subjectTeaching?.forEach((row) => {
        const key = `${row.class_id}-${row.subject_id}`
        directKeys.add(key)
        combined.set(key, {
          class_id: row.class_id,
          subject_id: row.subject_id,
          subject_name: row.subjects?.name,
          class_name: row.classes?.class_levels?.name,
          directAccess: true,
        })
      })

      // Homeroom teacher: sees every subject for their class too, but only
      // has PROPOSE rights for subjects they aren't directly assigned to
      const { data: homerooms } = await supabase
        .from('classes')
        .select('id, class_level_id, class_levels(name)')
        .eq('homeroom_teacher_id', user.id)

      for (const cls of homerooms || []) {
        const { data: levelSubjects } = await supabase
          .from('class_level_subjects')
          .select('subject_id, subjects(name)')
          .eq('class_level_id', cls.class_level_id)

        levelSubjects?.forEach((row) => {
          const key = `${cls.id}-${row.subject_id}`
          if (!combined.has(key)) {
            combined.set(key, {
              class_id: cls.id,
              subject_id: row.subject_id,
              subject_name: row.subjects?.name,
              class_name: cls.class_levels?.name,
              directAccess: directKeys.has(key), // false unless they also directly teach it
            })
          }
        })
      }

      setAssignments(Array.from(combined.values()))
    }
    loadAssignments()
  }, [])

  // ---------- Load students + existing SBA / pending-proposal state ----------
  useEffect(() => {
    if (!selected || !academicYear) return

    async function loadStudents() {
      setStudents(null)
      const { data: studentList, error: studentErr } = await supabase
        .from('students')
        .select('id, full_name')
        .eq('current_class_id', selected.class_id)
        .order('full_name')

      if (studentErr) { setError(studentErr.message); return }

      const { data: records } = await supabase
        .from('sba_records')
        .select('*')
        .eq('subject_id', selected.subject_id)
        .eq('class_id', selected.class_id)
        .eq('term', term)
        .eq('academic_year', academicYear)

      const recordByStudent = {}
      records?.forEach((r) => { recordByStudent[r.student_id] = r })

      // If this is propose-only mode, also check for an already-pending
      // proposal so the teacher can see its status rather than resubmit blind
      let pendingByStudent = {}
      if (!selected.directAccess) {
        const { data: pending } = await supabase
          .from('sba_pending_changes')
          .select('*')
          .eq('subject_id', selected.subject_id)
          .eq('class_id', selected.class_id)
          .eq('term', term)
          .eq('academic_year', academicYear)
          .eq('status', 'pending')
        pending?.forEach((p) => { pendingByStudent[p.student_id] = p })
      }

      const merged = studentList.map((s) => {
        const record = recordByStudent[s.id]
        const filledCount = record ? ALL_FIELDS.filter((f) => record[f] !== null && record[f] !== undefined).length : 0
        return {
          ...s,
          record: record || null,
          pending: pendingByStudent[s.id] || null,
          completion: Math.round((filledCount / ALL_FIELDS.length) * 100),
        }
      })

      setStudents(merged)
    }
    loadStudents()
  }, [selected, term, academicYear])

  async function saveDirectly(studentId, values) {
    const { data: { user } } = await supabase.auth.getUser()
    const payload = {
      student_id: studentId, subject_id: selected.subject_id, class_id: selected.class_id,
      term, academic_year: academicYear, submitted_by: user.id, ...values,
    }
    const { error } = await supabase
      .from('sba_records')
      .upsert(payload, { onConflict: 'student_id,subject_id,term,academic_year' })

    if (error) { setError(error.message); return false }

    const { data: updated } = await supabase
      .from('sba_records').select('*')
      .eq('student_id', studentId).eq('subject_id', selected.subject_id)
      .eq('term', term).eq('academic_year', academicYear).single()

    setStudents((prev) => prev.map((s) => {
      if (s.id !== studentId) return s
      const filledCount = ALL_FIELDS.filter((f) => updated[f] !== null && updated[f] !== undefined).length
      return { ...s, record: updated, completion: Math.round((filledCount / ALL_FIELDS.length) * 100) }
    }))
    return true
  }

  async function proposeChange(studentId, values) {
    const { data: { user } } = await supabase.auth.getUser()
    const payload = {
      student_id: studentId, subject_id: selected.subject_id, class_id: selected.class_id,
      term, academic_year: academicYear, proposed_by: user.id, ...values,
    }
    const { data: inserted, error } = await supabase
      .from('sba_pending_changes').insert(payload).select().single()

    if (error) { setError(error.message); return false }

    setStudents((prev) => prev.map((s) => s.id === studentId ? { ...s, pending: inserted } : s))
    return true
  }

  // Pre-fill from the school's current term setting once it loads
  useEffect(() => {
    if (!termLoading && defaultYear && !confirmed) {
      setTerm(defaultTerm)
      setYearInput(defaultYear)
    }
  }, [termLoading, defaultYear, defaultTerm, confirmed])

  if (!academicYear) {
    return (
      <div>
        <h1 className="text-2xl mb-6">SBA Entry</h1>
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
          {defaultYear && <p className="text-sm text-violet-deep font-bold mb-3">Pre-filled from the current term setting — change it above if needed.</p>}
          <button
            onClick={() => { setAcademicYear(yearInput); setConfirmed(true) }}
            disabled={!yearInput}
            className="btn-solid w-full"
          >
            Continue
          </button>
        </div>
      </div>
    )
  }

  if (!selected) {
    const bySubject = {}
    assignments?.forEach((a) => {
      if (!bySubject[a.subject_name]) bySubject[a.subject_name] = []
      bySubject[a.subject_name].push(a)
    })

    return (
      <div>
        <h1 className="text-2xl mb-2">SBA Entry</h1>
        <p className="text-base text-violet-deep font-bold mb-6">{term} · {academicYear}</p>

        {assignments === null && <p>Loading your subjects…</p>}
        {assignments?.length === 0 && <p>You aren't assigned to any subject or class yet.</p>}

        <div className="space-y-6">
          {Object.entries(bySubject).map(([subjectName, classList]) => (
            <div key={subjectName} className="plain-card">
              <h2 className="text-xl mb-3">{subjectName}</h2>
              <div className="flex flex-wrap gap-2">
                {classList.map((a) => (
                  <button
                    key={`${a.class_id}-${a.subject_id}`}
                    onClick={() => setSelected(a)}
                    className={a.directAccess ? 'btn-outline' : 'btn-outline opacity-80'}
                  >
                    {a.class_name}{!a.directAccess && ' (propose only)'}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <button onClick={() => setSelected(null)} className="text-violet-deep underline font-bold mb-4">
        ← Back to subjects
      </button>
      <h1 className="text-2xl mb-1">{selected.subject_name}</h1>
      <p className="text-base text-violet-deep font-bold mb-2">
        {selected.class_name} · {term} · {academicYear}
      </p>
      {!selected.directAccess && (
        <p className="text-sm bg-lavender text-violet-deep font-bold inline-block py-1 px-3 rounded-full mb-4">
          You aren't the assigned teacher for this subject — changes go to that teacher for approval.
        </p>
      )}

      {error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {students === null && <p>Loading students…</p>}

      <div className="space-y-3">
        {students?.map((s) => (
          <StudentRow
            key={s.id}
            student={s}
            directAccess={selected.directAccess}
            expanded={expandedStudentId === s.id}
            onToggle={() => setExpandedStudentId(expandedStudentId === s.id ? null : s.id)}
            onSave={(values) => selected.directAccess ? saveDirectly(s.id, values) : proposeChange(s.id, values)}
          />
        ))}
      </div>
    </div>
  )
}

function StudentRow({ student, directAccess, expanded, onToggle, onSave }) {
  const [values, setValues] = useState(() => ({
    class_exercise: student.record?.class_exercise ?? '',
    project_practical: student.record?.project_practical ?? '',
    group_work: student.record?.group_work ?? '',
    class_test_1: student.record?.class_test_1 ?? '',
    class_test_2: student.record?.class_test_2 ?? '',
    exam_score: student.record?.exam_score ?? '',
  }))
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const completionColor = student.completion === 100
    ? 'bg-violet text-white'
    : student.completion === 0
      ? 'bg-white border-2 border-violet text-violet-deep'
      : 'bg-lavender text-violet-deep'

  async function handleSave() {
    setSaveError('')
    for (const f of COMPONENT_FIELDS) {
      const v = values[f.key]
      if (v !== '' && (Number(v) < 0 || Number(v) > f.max)) {
        setSaveError(`${f.label} must be between 0 and ${f.max}.`)
        return
      }
    }
    if (values.exam_score !== '' && (Number(values.exam_score) < 0 || Number(values.exam_score) > 100)) {
      setSaveError('Exam Score must be between 0 and 100.')
      return
    }

    setSaving(true)
    const payload = {}
    Object.keys(values).forEach((k) => { payload[k] = values[k] === '' ? null : Number(values[k]) })
    const ok = await onSave(payload)
    setSaving(false)
    if (ok) onToggle()
  }

  return (
    <div className="plain-card">
      <button onClick={onToggle} className="w-full flex items-center justify-between gap-4 text-left">
        <span className="font-bold text-lg">{student.full_name}</span>
        <span className="flex gap-2">
          {student.pending && (
            <span className="text-sm bg-lavender text-violet-deep font-bold py-1 px-3 rounded-full whitespace-nowrap">
              Pending approval
            </span>
          )}
          <span className={`text-sm font-bold py-1 px-3 rounded-full whitespace-nowrap ${completionColor}`}>
            {student.completion}% filled
          </span>
        </span>
      </button>

      {expanded && (
        <div className="mt-4 space-y-3">
          {COMPONENT_FIELDS.map((f) => (
            <label key={f.key} className="block">
              <span className="block font-bold mb-1 text-base">{f.label} (max {f.max})</span>
              <input
                type="number" min={0} max={f.max} className="input"
                value={values[f.key]}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
              />
            </label>
          ))}
          <label className="block">
            <span className="block font-bold mb-1 text-base">Examination Score (max 100)</span>
            <input
              type="number" min={0} max={100} className="input"
              value={values.exam_score}
              onChange={(e) => setValues({ ...values, exam_score: e.target.value })}
            />
          </label>

          {saveError && <p className="text-red-700 font-bold">{saveError}</p>}

          <button onClick={handleSave} disabled={saving} className="btn-solid w-full">
            {saving ? 'Saving…' : directAccess ? 'Save' : 'Submit for Approval'}
          </button>
        </div>
      )}
    </div>
  )
}
