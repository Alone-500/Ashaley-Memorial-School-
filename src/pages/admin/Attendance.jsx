import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

export default function Attendance() {
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  const [classes, setClasses] = useState(null)
  const [selectedClass, setSelectedClass] = useState(null)
  const [students, setStudents] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadClasses() {
      const { data: { user } } = await supabase.auth.getUser()

      // Classes reachable via homeroom OR any subject assignment — register
      // marking isn't subject-specific, so anyone connected to the class can do it
      const [{ data: homerooms }, { data: subjectClasses }] = await Promise.all([
        supabase.from('classes').select('id, class_levels(name)').eq('homeroom_teacher_id', user.id),
        supabase.from('teacher_subjects').select('classes(id, class_levels(name))').eq('teacher_id', user.id),
      ])

      const map = new Map()
      homerooms?.forEach((c) => map.set(c.id, c))
      subjectClasses?.forEach((row) => { if (row.classes) map.set(row.classes.id, row.classes) })
      setClasses(Array.from(map.values()))
    }
    loadClasses()
  }, [])

  useEffect(() => {
    if (!selectedClass) return

    async function loadStudentsAndAttendance() {
      setStudents(null)
      setSaved(false)
      const { data: studentList } = await supabase
        .from('students').select('id, full_name')
        .eq('current_class_id', selectedClass.id).order('full_name')

      const { data: existing } = await supabase
        .from('attendance').select('student_id, status')
        .eq('class_id', selectedClass.id).eq('date', date)

      const statusByStudent = {}
      existing?.forEach((r) => { statusByStudent[r.student_id] = r.status })

      setStudents((studentList || []).map((s) => ({ ...s, status: statusByStudent[s.id] || 'present' })))
    }
    loadStudentsAndAttendance()
  }, [selectedClass, date])

  function setStatus(studentId, status) {
    setStudents((prev) => prev.map((s) => s.id === studentId ? { ...s, status } : s))
    setSaved(false)
  }

  async function markAllPresent() {
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'present' })))
    setSaved(false)
  }

  async function saveRegister() {
    setSaving(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()

    const rows = students.map((s) => ({
      student_id: s.id, class_id: selectedClass.id, date, status: s.status, marked_by: user.id,
    }))

    const { error } = await supabase.from('attendance').upsert(rows, { onConflict: 'student_id,date' })
    setSaving(false)
    if (error) setError(error.message)
    else setSaved(true)
  }

  if (!selectedClass) {
    return (
      <div>
        <h1 className="text-2xl mb-6">Mark Register</h1>
        {classes === null && <p>Loading your classes…</p>}
        {classes?.length === 0 && <p>You aren't connected to any class yet.</p>}
        <div className="space-y-3">
          {classes?.map((c) => (
            <button key={c.id} onClick={() => setSelectedClass(c)} className="plain-card w-full text-left font-bold text-lg">
              {c.class_levels?.name}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <button onClick={() => setSelectedClass(null)} className="text-violet-deep underline font-bold mb-4">
        ← Back to classes
      </button>
      <h1 className="text-2xl mb-1">{selectedClass.class_levels?.name}</h1>

      <label className="block max-w-xs mb-6">
        <span className="block font-bold mb-2">Date</span>
        <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>

      {error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {students === null && <p>Loading students…</p>}

      {students && (
        <>
          <button onClick={markAllPresent} className="btn-outline mb-4">Mark All Present</button>

          <div className="space-y-2 mb-6">
            {students.map((s) => (
              <div key={s.id} className="plain-card flex items-center justify-between gap-4">
                <span className="font-bold">{s.full_name}</span>
                <div className="flex gap-1">
                  {['present', 'absent', 'late'].map((val) => (
                    <button
                      key={val}
                      onClick={() => setStatus(s.id, val)}
                      className={`text-sm font-bold py-2 px-3 rounded-md capitalize ${
                        s.status === val ? 'bg-violet text-white' : 'bg-white border-2 border-violet text-violet-deep'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {saved && <p className="text-violet-deep font-bold mb-3">Register saved ✓</p>}
          <button onClick={saveRegister} disabled={saving} className="btn-solid w-full">
            {saving ? 'Saving…' : 'Save Register'}
          </button>
        </>
      )}
    </div>
  )
}
