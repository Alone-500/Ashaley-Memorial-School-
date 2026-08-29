import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

export default function Classes() {
  const { profile } = useAuth()
  const [classes, setClasses] = useState(null)
  const [levels, setLevels] = useState([])
  const [teachers, setTeachers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ class_level_id: '', academic_year: '', homeroom_teacher_id: '' })
  const [error, setError] = useState('')

  async function loadClasses() {
    const { data, error } = await supabase
      .from('classes')
      // Explicitly naming the FK constraint (rather than just "profiles(...)")
      // avoids relying on PostgREST auto-detecting a single valid path —
      // makes this immune to schema-cache timing issues, and to any future
      // second foreign key to profiles being added to this table.
      .select('id, academic_year, class_levels(name, sort_order), profiles!classes_homeroom_teacher_id_fkey(full_name)')
      .order('academic_year', { ascending: false })
    if (error) setError(error.message)
    else setClasses((data || []).sort((a, b) => (a.class_levels?.sort_order ?? 0) - (b.class_levels?.sort_order ?? 0)))
  }

  useEffect(() => {
    loadClasses()
    supabase.from('class_levels').select('id, name').order('sort_order').then(({ data }) => data && setLevels(data))
    supabase.from('profiles').select('id, full_name').eq('role', 'teacher').then(({ data }) => data && setTeachers(data))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.from('classes').insert({
      class_level_id: form.class_level_id,
      academic_year: form.academic_year,
      homeroom_teacher_id: form.homeroom_teacher_id || null,
    })
    if (error) { setError(`Couldn't create class: ${error.message}`); return }
    setShowForm(false)
    setForm({ class_level_id: '', academic_year: '', homeroom_teacher_id: '' })
    loadClasses()
  }

  const canManage = profile?.role === 'principal'

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl">Classes</h1>
        {canManage && !showForm && (
          <button onClick={() => setShowForm(true)} className="btn-solid">Add Class</button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8">
          <h2 className="text-xl">Create Class</h2>

          <label className="block">
            <span className="block font-bold mb-2">Class Level</span>
            <select required className="input" value={form.class_level_id}
              onChange={(e) => setForm({ ...form, class_level_id: e.target.value })}>
              <option value="">Select a level</option>
              {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>

          <label className="block">
            <span className="block font-bold mb-2">Academic Year</span>
            <input required placeholder="e.g. 2026/2027" className="input" value={form.academic_year}
              onChange={(e) => setForm({ ...form, academic_year: e.target.value })} />
          </label>

          <label className="block">
            <span className="block font-bold mb-2">Homeroom Teacher</span>
            <select className="input" value={form.homeroom_teacher_id}
              onChange={(e) => setForm({ ...form, homeroom_teacher_id: e.target.value })}>
              <option value="">Unassigned for now</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
          </label>

          {error && <p className="text-red-700 font-bold">{error}</p>}

          <div className="flex gap-3">
            <button type="submit" className="btn-solid">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {!showForm && error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {classes === null && <p>Loading…</p>}

      <div className="space-y-3">
        {classes?.map((c) => (
          <div key={c.id} className="plain-card">
            <div className="font-bold text-lg">{c.class_levels?.name} · {c.academic_year}</div>
            <div className="text-base">
              Teacher: {c.profiles?.full_name || 'Unassigned'}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
