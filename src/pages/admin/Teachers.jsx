import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

const emptyForm = {
  full_name: '', staff_type: 'teaching', teacher_type: 'class_teacher',
  contact: '', address: '', date_of_employment: '',
}

export default function Teachers() {
  const { profile } = useAuth()
  const [staff, setStaff] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')

  async function loadStaff() {
    const { data, error } = await supabase
      .from('staff')
      .select('id, full_name, staff_type, teacher_type, contact, date_of_employment, status')
      .order('full_name')
    if (error) setError(error.message)
    else setStaff(data)
  }

  useEffect(() => { loadStaff() }, [])

  function startEdit(member) {
    setEditingId(member.id)
    setForm({
      full_name: member.full_name, staff_type: member.staff_type,
      teacher_type: member.teacher_type || 'class_teacher',
      contact: member.contact || '', address: '',
      date_of_employment: member.date_of_employment || '',
    })
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const payload = { ...form, teacher_type: form.staff_type === 'teaching' ? form.teacher_type : null }

    if (editingId) {
      const { error } = await supabase.from('staff').update(payload).eq('id', editingId)
      if (error) { setError(`Couldn't save: ${error.message}`); return }
    } else {
      const { error } = await supabase.from('staff').insert(payload)
      if (error) { setError(`Couldn't add staff: ${error.message}`); return }
    }
    setShowForm(false)
    loadStaff()
  }

  const canManage = profile?.role === 'principal'

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl">Teachers & Staff</h1>
        {canManage && !showForm && (
          <button onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm(true) }} className="btn-solid">
            Add Staff
          </button>
        )}
      </div>

      {!canManage && (
        <p className="text-base text-violet-deep font-bold mb-4">
          Only the principal can add or edit staff records. You can view the list below.
        </p>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8">
          <h2 className="text-xl">{editingId ? 'Edit Staff Member' : 'Add Staff Member'}</h2>

          <label className="block">
            <span className="block font-bold mb-2">Full Name</span>
            <input required className="input" value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </label>

          <label className="block">
            <span className="block font-bold mb-2">Staff Type</span>
            <select className="input" value={form.staff_type}
              onChange={(e) => setForm({ ...form, staff_type: e.target.value })}>
              <option value="teaching">Teaching</option>
              <option value="non_teaching">Non-Teaching</option>
            </select>
          </label>

          {form.staff_type === 'teaching' && (
            <label className="block">
              <span className="block font-bold mb-2">Teacher Type</span>
              <select className="input" value={form.teacher_type}
                onChange={(e) => setForm({ ...form, teacher_type: e.target.value })}>
                <option value="class_teacher">Class Teacher (assigned to one class)</option>
                <option value="general_subject">General Subject Teacher (teaches across classes)</option>
              </select>
            </label>
          )}

          <label className="block">
            <span className="block font-bold mb-2">Contact</span>
            <input className="input" value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })} />
          </label>

          <label className="block">
            <span className="block font-bold mb-2">Date of Employment</span>
            <input type="date" className="input" value={form.date_of_employment}
              onChange={(e) => setForm({ ...form, date_of_employment: e.target.value })} />
          </label>

          {error && <p className="text-red-700 font-bold">{error}</p>}

          <div className="flex gap-3">
            <button type="submit" className="btn-solid">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {!showForm && error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {staff === null && <p>Loading…</p>}

      <div className="space-y-3">
        {staff?.map((s) => (
          <div key={s.id} className="plain-card flex items-center justify-between gap-4">
            <div>
              <div className="font-bold text-lg">{s.full_name}</div>
              <div className="text-base capitalize">
                {s.staff_type.replace('_', '-')}
                {s.teacher_type && ` · ${s.teacher_type.replace('_', ' ')}`}
              </div>
            </div>
            {canManage && (
              <button onClick={() => startEdit(s)} className="btn-outline whitespace-nowrap">Edit</button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
