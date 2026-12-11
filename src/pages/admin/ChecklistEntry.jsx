import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useCurrentTerm } from '../../lib/useCurrentTerm'

const CRECHE_NURSERY_LEVELS = ['Creche', 'Nursery 1', 'Nursery 2']

export default function ChecklistEntry() {
  const { academicYear: defaultYear, term: defaultTerm, loading: termLoading } = useCurrentTerm()
  const [term, setTerm] = useState('Term 1')
  const [academicYear, setAcademicYear] = useState('')
  const [yearInput, setYearInput] = useState('')
  const [classes, setClasses] = useState(null)
  const [selectedClass, setSelectedClass] = useState(null)
  const [students, setStudents] = useState(null)
  const [expandedStudentId, setExpandedStudentId] = useState(null)
  const [categories, setCategories] = useState([])
  const [error, setError] = useState('')

  // Categories + items loaded once — same for every student
  useEffect(() => {
    supabase.from('checklist_categories').select('id, name, sort_order, checklist_items(id, statement, sort_order)')
      .order('sort_order')
      .then(({ data }) => {
        const sorted = data?.map((c) => ({
          ...c,
          checklist_items: [...(c.checklist_items || [])].sort((a, b) => a.sort_order - b.sort_order),
        }))
        setCategories(sorted || [])
      })
  }, [])

  // Classes this teacher can access, restricted to Creche/Nursery levels only
  useEffect(() => {
    async function loadClasses() {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: homerooms } = await supabase
        .from('classes')
        .select('id, class_levels(name)')
        .eq('homeroom_teacher_id', user.id)

      const relevant = (homerooms || []).filter((c) => CRECHE_NURSERY_LEVELS.includes(c.class_levels?.name))
      setClasses(relevant)
    }
    loadClasses()
  }, [])

  useEffect(() => {
    if (!selectedClass || !academicYear) return

    async function loadStudents() {
      setStudents(null)
      const { data: studentList } = await supabase
        .from('students').select('id, full_name')
        .eq('current_class_id', selectedClass.id).order('full_name')

      const totalItems = categories.reduce((sum, c) => sum + c.checklist_items.length, 0)

      const withCompletion = await Promise.all((studentList || []).map(async (s) => {
        const { count } = await supabase
          .from('checklist_ratings').select('id', { count: 'exact', head: true })
          .eq('student_id', s.id).eq('term', term).eq('academic_year', academicYear)
        return { ...s, completion: totalItems ? Math.round(((count || 0) / totalItems) * 100) : 0 }
      }))

      setStudents(withCompletion)
    }
    loadStudents()
  }, [selectedClass, term, academicYear, categories])

  useEffect(() => {
    if (!termLoading && defaultYear && !academicYear) {
      setTerm(defaultTerm)
      setYearInput(defaultYear)
    }
  }, [termLoading, defaultYear, defaultTerm, academicYear])

  if (!academicYear) {
    return (
      <div>
        <h1 className="text-2xl mb-6">Developmental Checklist</h1>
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

  if (!selectedClass) {
    return (
      <div>
        <h1 className="text-2xl mb-2">Developmental Checklist</h1>
        <p className="text-base text-violet-deep font-bold mb-6">{term} · {academicYear}</p>

        {classes === null && <p>Loading your classes…</p>}
        {classes?.length === 0 && <p>You aren't the homeroom teacher of a Creche/Nursery class.</p>}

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
      <p className="text-base text-violet-deep font-bold mb-6">{term} · {academicYear}</p>

      {error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {students === null && <p>Loading students…</p>}

      <div className="space-y-3">
        {students?.map((s) => (
          <ChecklistStudentRow
            key={s.id}
            student={s}
            categories={categories}
            term={term}
            academicYear={academicYear}
            expanded={expandedStudentId === s.id}
            onToggle={() => setExpandedStudentId(expandedStudentId === s.id ? null : s.id)}
            onError={setError}
          />
        ))}
      </div>
    </div>
  )
}

function ChecklistStudentRow({ student, categories, term, academicYear, expanded, onToggle, onError }) {
  const [ratings, setRatings] = useState({})
  const [saving, setSaving] = useState(false)
  const [completion, setCompletion] = useState(student.completion)

  useEffect(() => {
    if (!expanded) return
    supabase.from('checklist_ratings').select('checklist_item_id, rating')
      .eq('student_id', student.id).eq('term', term).eq('academic_year', academicYear)
      .then(({ data }) => {
        const map = {}
        data?.forEach((r) => { map[r.checklist_item_id] = r.rating })
        setRatings(map)
      })
  }, [expanded, student.id, term, academicYear])

  async function setRating(itemId, rating) {
    setRatings((prev) => ({ ...prev, [itemId]: rating }))
  }

  async function saveAll() {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const rows = Object.entries(ratings).map(([checklist_item_id, rating]) => ({
      student_id: student.id, checklist_item_id, term, academic_year: academicYear,
      rating, submitted_by: user.id,
    }))
    const { error } = await supabase
      .from('checklist_ratings')
      .upsert(rows, { onConflict: 'student_id,checklist_item_id,term,academic_year' })

    setSaving(false)
    if (error) { onError(error.message); return }

    const totalItems = categories.reduce((sum, c) => sum + c.checklist_items.length, 0)
    setCompletion(totalItems ? Math.round((Object.keys(ratings).length / totalItems) * 100) : 0)
    onToggle()
  }

  const completionColor = completion === 100
    ? 'bg-violet text-white'
    : completion === 0
      ? 'bg-white border-2 border-violet text-violet-deep'
      : 'bg-lavender text-violet-deep'

  return (
    <div className="plain-card">
      <button onClick={onToggle} className="w-full flex items-center justify-between gap-4 text-left">
        <span className="font-bold text-lg">{student.full_name}</span>
        <span className={`text-sm font-bold py-1 px-3 rounded-full whitespace-nowrap ${completionColor}`}>
          {completion}% filled
        </span>
      </button>

      {expanded && (
        <div className="mt-4 space-y-5">
          {categories.map((cat) => (
            <div key={cat.id}>
              <h3 className="font-bold text-base text-violet-deep mb-2">{cat.name}</h3>
              <div className="space-y-2">
                {cat.checklist_items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2">
                    <span className="text-base flex-1">{item.statement}</span>
                    <div className="flex gap-1">
                      {['A', 'S', 'N'].map((val) => (
                        <button
                          key={val}
                          onClick={() => setRating(item.id, val)}
                          className={`w-9 h-9 rounded-full font-bold text-sm ${
                            ratings[item.id] === val ? 'bg-violet text-white' : 'bg-white border-2 border-violet text-violet-deep'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <p className="text-sm text-ink">A = Always · S = Sometimes · N = Never</p>
          <button onClick={saveAll} disabled={saving} className="btn-solid w-full">
            {saving ? 'Saving…' : 'Save All Ratings'}
          </button>
        </div>
      )}
    </div>
  )
}
