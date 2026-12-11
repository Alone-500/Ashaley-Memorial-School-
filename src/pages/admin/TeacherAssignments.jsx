import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

export default function TeacherAssignments() {
  const [teachers, setTeachers] = useState(null)
  const [classes, setClasses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [expandedId, setExpandedId] = useState(null)
  const [error, setError] = useState('')

  async function loadTeachers() {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('role', 'teacher')
      .order('full_name')
    if (error) setError(error.message)
    else setTeachers(data)
  }

  useEffect(() => {
    loadTeachers()
    supabase.from('classes').select('id, academic_year, class_levels(name)')
      .then(({ data }) => setClasses(data || []))
    supabase.from('subjects').select('id, name').order('name')
      .then(({ data }) => setSubjects(data || []))
  }, [])

  return (
    <div>
      <h1 className="text-2xl mb-2">Teacher Assignments</h1>
      <p className="text-base mb-6">
        Set each teacher's homeroom class (if any) and which subjects they teach, and in which classes.
      </p>

      {error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {teachers === null && <p>Loading…</p>}
      {teachers?.length === 0 && <p>No teacher accounts yet — add one from Manage Admins first.</p>}

      <div className="space-y-3">
        {teachers?.map((t) => (
          <TeacherCard
            key={t.id}
            teacher={t}
            classes={classes}
            subjects={subjects}
            expanded={expandedId === t.id}
            onToggle={() => setExpandedId(expandedId === t.id ? null : t.id)}
          />
        ))}
      </div>
    </div>
  )
}

function TeacherCard({ teacher, classes, subjects, expanded, onToggle }) {
  const [homeroomClassId, setHomeroomClassId] = useState('')
  const [subjectAssignments, setSubjectAssignments] = useState([])
  const [newSubjectId, setNewSubjectId] = useState('')
  const [newClassId, setNewClassId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function loadDetails() {
    const { data: homeroom } = await supabase
      .from('classes').select('id').eq('homeroom_teacher_id', teacher.id).maybeSingle()
    setHomeroomClassId(homeroom?.id || '')

    const { data: assignments } = await supabase
      .from('teacher_subjects')
      .select('subject_id, class_id, subjects(name), classes(class_levels(name))')
      .eq('teacher_id', teacher.id)
    setSubjectAssignments(assignments || [])
  }

  useEffect(() => { if (expanded) loadDetails() }, [expanded]) // eslint-disable-line react-hooks/exhaustive-deps

  async function saveHomeroom(newClassId) {
    setSaving(true)
    setError('')
    // Clear this teacher from whatever class they were previously homeroom of
    await supabase.from('classes').update({ homeroom_teacher_id: null }).eq('homeroom_teacher_id', teacher.id)

    if (newClassId) {
      const { error } = await supabase.from('classes').update({ homeroom_teacher_id: teacher.id }).eq('id', newClassId)
      if (error) { setError(error.message); setSaving(false); return }
    }
    setHomeroomClassId(newClassId)
    setSaving(false)
  }

  async function addSubjectAssignment() {
    if (!newSubjectId || !newClassId) return
    setError('')
    const { error } = await supabase.from('teacher_subjects').insert({
      teacher_id: teacher.id, subject_id: newSubjectId, class_id: newClassId,
    })
    if (error) { setError(error.message); return }
    setNewSubjectId('')
    setNewClassId('')
    loadDetails()
  }

  async function removeAssignment(subjectId, classId) {
    if (!window.confirm('Remove this subject assignment from this teacher?')) return
    await supabase.from('teacher_subjects').delete()
      .eq('teacher_id', teacher.id).eq('subject_id', subjectId).eq('class_id', classId)
    loadDetails()
  }

  return (
    <div className="plain-card">
      <button onClick={onToggle} className="w-full text-left font-bold text-lg">
        {teacher.full_name}
      </button>

      {expanded && (
        <div className="mt-4 space-y-5">
          <div>
            <label className="block font-bold mb-2">Homeroom Class</label>
            <select
              className="input"
              value={homeroomClassId}
              onChange={(e) => saveHomeroom(e.target.value)}
              disabled={saving}
            >
              <option value="">None — not a homeroom teacher</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.class_levels?.name} ({c.academic_year})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold mb-2">Subjects Taught</label>
            {subjectAssignments.length === 0 && <p className="text-base mb-2">No subjects assigned yet.</p>}
            <div className="space-y-2 mb-3">
              {subjectAssignments.map((a) => (
                <div key={`${a.subject_id}-${a.class_id}`} className="flex items-center justify-between bg-lavender/40 border border-violet rounded-md p-2">
                  <span className="text-base">{a.subjects?.name} — {a.classes?.class_levels?.name}</span>
                  <button onClick={() => removeAssignment(a.subject_id, a.class_id)} className="text-violet-deep font-bold underline text-sm">
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <select className="input" value={newSubjectId} onChange={(e) => setNewSubjectId(e.target.value)}>
                <option value="">Choose subject…</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select className="input" value={newClassId} onChange={(e) => setNewClassId(e.target.value)}>
                <option value="">Choose class…</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.class_levels?.name}</option>)}
              </select>
              <button onClick={addSubjectAssignment} className="btn-solid whitespace-nowrap">Add</button>
            </div>
          </div>

          {error && <p className="text-red-700 font-bold">{error}</p>}
        </div>
      )}
    </div>
  )
}
