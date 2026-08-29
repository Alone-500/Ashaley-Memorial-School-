import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

export default function Departments() {
  const [departments, setDepartments] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  function load() {
    supabase.from('departments').select('*').order('name').then(({ data }) => setDepartments(data || []))
  }
  useEffect(load, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.from('departments').insert({ name })
    if (error) { setError(error.message); return }
    setName('')
    load()
  }

  async function remove(id) {
    if (!window.confirm('Delete this department? This cannot be undone.')) return
    await supabase.from('departments').delete().eq('id', id)
    load()
  }

  return (
    <div>
      <h1 className="text-2xl mb-6">Departments</h1>
      <p className="text-base mb-6">
        Groups for organizing staff — e.g. Early Years, Primary, JHS. Assign each staff member's
        department from the Teachers & Staff screen.
      </p>

      <form onSubmit={handleSubmit} className="plain-card flex gap-3 mb-8 max-w-md">
        <input required className="input" placeholder="e.g. Early Years Department" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="btn-solid whitespace-nowrap">Add</button>
      </form>
      {error && <p className="text-red-700 font-bold mb-4">{error}</p>}

      {departments === null && <p>Loading…</p>}
      <div className="space-y-2">
        {departments?.map((d) => (
          <div key={d.id} className="plain-card flex items-center justify-between gap-4">
            <span className="font-bold">{d.name}</span>
            <button onClick={() => remove(d.id)} className="btn-outline">Delete</button>
          </div>
        ))}
      </div>
    </div>
  )
}
