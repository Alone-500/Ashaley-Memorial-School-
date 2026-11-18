import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

// The real school day: 3 teaching blocks, break after block 1 and block 2
const SCHEDULE = [
  { type: 'block', label: 'Block 1', periods: [1, 2, 3] },
  { type: 'break', label: 'Break' },
  { type: 'block', label: 'Block 2', periods: [4, 5, 6] },
  { type: 'break', label: 'Break' },
  { type: 'block', label: 'Block 3', periods: [7, 8] },
]

export default function Timetable() {
  const { profile } = useAuth()
  const [classes, setClasses] = useState([])
  const [selectedClassId, setSelectedClassId] = useState('')
  const [subjects, setSubjects] = useState([])
  const [teachers, setTeachers] = useState([])
  const [slots, setSlots] = useState({})
  const [editingSlot, setEditingSlot] = useState(null)
  const [error, setError] = useState('')
  const [conflictWarning, setConflictWarning] = useState(null)

  const canEdit = profile?.role === 'principal'

  useEffect(() => {
    supabase.from('classes').select('id, academic_year, class_levels(name)').order('academic_year', { ascending: false })
      .then(({ data }) => setClasses(data || []))
    supabase.from('subjects').select('id, name').order('name').then(({ data }) => setSubjects(data || []))
    supabase.from('profiles').select('id, full_name').eq('role', 'teacher').order('full_name')
      .then(({ data }) => setTeachers(data || []))
  }, [])

  function loadSlots() {
    if (!selectedClassId) return
    supabase.from('timetable_slots')
      .select('*, subjects(name), profiles:teacher_id(full_name)')
      .eq('class_id', selectedClassId)
      .then(({ data }) => {
        const map = {}
        data?.forEach((s) => { map[`${s.day_of_week}-${s.period_number}`] = s })
        setSlots(map)
      })
  }
  useEffect(loadSlots, [selectedClassId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function saveSlot(day, period, subjectId, teacherId) {
    setError('')
    setConflictWarning(null)

    // Conflict check: is this teacher already booked into a DIFFERENT class
    // AT THE SAME LEVEL OF TIME — same academic year, same day/period — but
    // a different class? Cross-year classes are unrelated schedules, not
    // real conflicts, so that's filtered out explicitly.
    if (teacherId) {
      const currentClass = classes.find((c) => c.id === selectedClassId)
      const { data: existing } = await supabase
        .from('timetable_slots')
        .select('class_id, classes(class_levels(name), academic_year)')
        .eq('teacher_id', teacherId)
        .eq('day_of_week', day)
        .eq('period_number', period)
        .neq('class_id', selectedClassId)

      const realConflicts = (existing || []).filter(
        (row) => row.classes?.academic_year === currentClass?.academic_year
      )

      if (realConflicts.length > 0) {
        const teacherName = teachers.find((t) => t.id === teacherId)?.full_name
        const otherClass = realConflicts[0].classes?.class_levels?.name
        setConflictWarning(
          `Conflict: ${teacherName} is already teaching ${otherClass} on ${day}, Period ${period}. Saved anyway — you may want to adjust one of these.`
        )
      }
    }

    const { error } = await supabase.from('timetable_slots').upsert({
      class_id: selectedClassId, day_of_week: day, period_number: period,
      subject_id: subjectId || null, teacher_id: teacherId || null,
    }, { onConflict: 'class_id,day_of_week,period_number' })

    if (error) { setError(error.message); return }
    setEditingSlot(null)
    loadSlots()
  }

  return (
    <div>
      <h1 className="text-2xl mb-6">Timetable</h1>

      <label className="block max-w-sm mb-6">
        <span className="block font-bold mb-2">Class</span>
        <select className="input" value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}>
          <option value="">Select a class…</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.class_levels?.name} ({c.academic_year})</option>
          ))}
        </select>
      </label>

      {error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {conflictWarning && (
        <p className="bg-lavender text-violet-deep font-bold p-3 rounded-md mb-4">{conflictWarning}</p>
      )}

      {selectedClassId && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="p-2 text-left border-b-2 border-violet">Period</th>
                {DAYS.map((d) => <th key={d} className="p-2 text-left border-b-2 border-violet">{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {SCHEDULE.map((item, idx) => (
                item.type === 'break' ? (
                  <tr key={`break-${idx}`}>
                    <td colSpan={DAYS.length + 1} className="p-2 text-center font-bold bg-lavender text-violet-deep border-b border-lavender">
                      {item.label}
                    </td>
                  </tr>
                ) : (
                  item.periods.map((p) => (
                    <tr key={p}>
                      <td className="p-2 font-bold border-b border-lavender">{p}</td>
                      {DAYS.map((d) => {
                        const slot = slots[`${d}-${p}`]
                        const key = `${d}-${p}`
                        return (
                          <td key={d} className="p-1 border-b border-lavender align-top">
                            {canEdit && editingSlot === key ? (
                              <SlotEditor
                                subjects={subjects}
                                teachers={teachers}
                                initialSubject={slot?.subject_id}
                                initialTeacher={slot?.teacher_id}
                                onSave={(subjId, teachId) => saveSlot(d, p, subjId, teachId)}
                                onCancel={() => setEditingSlot(null)}
                              />
                            ) : (
                              <button
                                onClick={() => canEdit && setEditingSlot(key)}
                                className={`w-full text-left p-2 rounded-md ${slot ? 'bg-lavender' : 'bg-white border border-violet/30'}`}
                              >
                                {slot ? (
                                  <>
                                    <div className="font-bold text-violet-deep">{slot.subjects?.name}</div>
                                    <div className="text-xs">{slot.profiles?.full_name}</div>
                                  </>
                                ) : (
                                  <span className="text-xs text-violet-deep">{canEdit ? '+ Add' : '—'}</span>
                                )}
                              </button>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))
                )
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function SlotEditor({ subjects, teachers, initialSubject, initialTeacher, onSave, onCancel }) {
  const [subjectId, setSubjectId] = useState(initialSubject || '')
  const [teacherId, setTeacherId] = useState(initialTeacher || '')

  return (
    <div className="space-y-1 p-1">
      <select className="w-full text-xs border border-violet rounded p-1" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
        <option value="">— Subject —</option>
        {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <select className="w-full text-xs border border-violet rounded p-1" value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
        <option value="">— Teacher —</option>
        {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
      </select>
      <div className="flex gap-1">
        <button onClick={() => onSave(subjectId, teacherId)} className="flex-1 bg-violet text-white text-xs font-bold py-1 rounded">Save</button>
        <button onClick={onCancel} className="flex-1 bg-white border border-violet text-violet-deep text-xs font-bold py-1 rounded">✕</button>
      </div>
    </div>
  )
}
