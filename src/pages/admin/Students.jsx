import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

const emptyForm = {
  full_name: '', dob: '', guardian_name: '', guardian_contact: '', address: '', current_class_id: '',
}

export default function Students() {
  const { profile } = useAuth()
  const [students, setStudents] = useState(null)
  const [search, setSearch] = useState('')
  const [classes, setClasses] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')

  const canSeeFinance = profile?.role === 'principal' || profile?.role === 'accountant'

  async function loadStudents() {
    // student_summary already folds in attendance counts + arrears, and
    // (because it's a security_invoker view) automatically respects the
    // same RLS a teacher/accountant/principal would get querying the raw
    // tables directly — a teacher only ever sees their own class here too.
    const { data, error } = await supabase
      .from('student_summary')
      .select('*')
      .order('full_name')
    if (error) setError(error.message)
    else setStudents(data)
  }

  useEffect(() => {
    loadStudents()
    supabase.from('classes').select('id, class_levels(name)').then(({ data }) => {
      if (data) setClasses(data)
    })
  }, [])

  function startEdit(student) {
    setEditingId(student.id)
    setForm({
      full_name: student.full_name, dob: student.dob || '',
      guardian_name: student.guardian_name || '', guardian_contact: student.guardian_contact || '',
      address: student.address || '', current_class_id: student.current_class_id || '',
    })
    setShowForm(true)
  }

  function startAdd() {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (editingId) {
      const { error } = await supabase.from('students').update(form).eq('id', editingId)
      if (error) { setError(`Couldn't save: ${error.message}`); return }
    } else {
      const { error } = await supabase.from('students').insert(form)
      if (error) { setError(`Couldn't add student: ${error.message}`); return }
    }

    setShowForm(false)
    loadStudents()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl">Students</h1>
        {profile?.role === 'principal' && !showForm && (
          <button onClick={startAdd} className="btn-solid">Add Student</button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8">
          <h2 className="text-xl">{editingId ? 'Edit Student' : 'Add Student'}</h2>

          <label className="block">
            <span className="block font-bold mb-2">Full Name</span>
            <input required className="input" value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </label>

          <label className="block">
            <span className="block font-bold mb-2">Date of Birth</span>
            <input type="date" className="input" value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })} />
          </label>

          <label className="block">
            <span className="block font-bold mb-2">Class</span>
            <select className="input" value={form.current_class_id}
              onChange={(e) => setForm({ ...form, current_class_id: e.target.value })}>
              <option value="">Select a class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.class_levels?.name}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block font-bold mb-2">Guardian Name</span>
            <input className="input" value={form.guardian_name}
              onChange={(e) => setForm({ ...form, guardian_name: e.target.value })} />
          </label>

          <label className="block">
            <span className="block font-bold mb-2">Guardian Phone</span>
            <input className="input" value={form.guardian_contact}
              onChange={(e) => setForm({ ...form, guardian_contact: e.target.value })} />
          </label>

          <label className="block">
            <span className="block font-bold mb-2">Address</span>
            <input className="input" value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </label>

          {error && <p className="text-red-700 font-bold">{error}</p>}

          <div className="flex gap-3">
            <button type="submit" className="btn-solid">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {!showForm && error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {students === null && <p>Loading…</p>}
      {students && students.length === 0 && (
        <p className="text-lg">
          {profile?.role === 'teacher'
            ? "No students assigned to your class yet."
            : "No students enrolled yet."}
        </p>
      )}

      {students && students.length > 0 && (
        <input
          className="input mb-4"
          placeholder="Search by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}

      <div className="space-y-3">
        {students?.filter((s) => s.full_name.toLowerCase().includes(search.toLowerCase())).map((s) => (
          <div key={s.id} className="plain-card flex items-center justify-between gap-4 flex-wrap">
            <Link to={`/admin/students/${s.id}`} className="flex-1 min-w-[200px]">
              <div className="font-bold text-lg text-violet-deep underline">{s.full_name}</div>
              <div className="text-base text-ink">
                {s.class_name || 'No class assigned'}
                {s.guardian_name && ` · Guardian: ${s.guardian_name}`}
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className="text-sm bg-cream text-violet-deep font-bold py-1 px-2 rounded-full">
                  {s.days_present} present · {s.days_absent} absent
                </span>
                {canSeeFinance && Number(s.arrears) > 0 && (
                  <span className="text-sm bg-violet text-white font-bold py-1 px-2 rounded-full">
                    Owes GH₵{Number(s.arrears).toFixed(2)}
                  </span>
                )}
              </div>
            </Link>
            <button
              onClick={(e) => { e.preventDefault(); startEdit(s) }}
              className="btn-outline whitespace-nowrap"
            >
              Edit
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
