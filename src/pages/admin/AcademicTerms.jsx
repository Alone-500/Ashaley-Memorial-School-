import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

export default function AcademicTerms() {
  const [terms, setTerms] = useState(null)
  const [form, setForm] = useState({ academic_year: '', term: 'Term 1', start_date: '', end_date: '' })
  const [error, setError] = useState('')

  const [current, setCurrent] = useState({ academic_year: '', term: 'Term 1' })
  const [currentSaved, setCurrentSaved] = useState(false)
  const [currentError, setCurrentError] = useState('')

  function load() {
    supabase.from('terms').select('*').order('academic_year').order('term')
      .then(({ data }) => setTerms(data || []))
  }
  function loadCurrent() {
    supabase.from('current_term_setting').select('*').eq('id', 1).maybeSingle()
      .then(({ data }) => { if (data) setCurrent({ academic_year: data.academic_year, term: data.term }) })
  }
  useEffect(() => { load(); loadCurrent() }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.from('terms').upsert(form, { onConflict: 'academic_year,term' })
    if (error) { setError(error.message); return }
    setForm({ academic_year: form.academic_year, term: 'Term 1', start_date: '', end_date: '' })
    load()
  }

  async function remove(id) {
    if (!window.confirm('Delete this term? This cannot be undone.')) return
    await supabase.from('terms').delete().eq('id', id)
    load()
  }

  async function saveCurrent(e) {
    e.preventDefault()
    setCurrentError('')
    setCurrentSaved(false)
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('current_term_setting')
      .upsert({ id: 1, academic_year: current.academic_year, term: current.term, updated_by: user.id, updated_at: new Date().toISOString() }, { onConflict: 'id' })
    if (error) { setCurrentError(error.message); return }
    setCurrentSaved(true)
    setTimeout(() => setCurrentSaved(false), 2000)
  }

  return (
    <div>
      <h1 className="text-2xl mb-2">Academic Terms</h1>
      <p className="text-base mb-6">
        Sets each term's date range — used to calculate accurate "days present this term" on report cards.
      </p>

      <form onSubmit={saveCurrent} className="plain-card space-y-4 mb-8 max-w-md bg-lavender/30">
        <h2 className="text-xl">Current Term</h2>
        <p className="text-base">This pre-fills the term/year on SBA Entry, Attendance, and Checklist screens.</p>
        <label className="block">
          <span className="block font-bold mb-2">Academic Year</span>
          <input required className="input" placeholder="e.g. 2026/2027" value={current.academic_year}
            onChange={(e) => setCurrent({ ...current, academic_year: e.target.value })} />
        </label>
        <label className="block">
          <span className="block font-bold mb-2">Term</span>
          <select className="input" value={current.term} onChange={(e) => setCurrent({ ...current, term: e.target.value })}>
            <option>Term 1</option><option>Term 2</option><option>Term 3</option>
          </select>
        </label>
        {currentError && <p className="text-red-700 font-bold">{currentError}</p>}
        {currentSaved && <p className="text-violet-deep font-bold">Saved ✓</p>}
        <button type="submit" className="btn-solid w-full">Set as Current Term</button>
      </form>

      <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8 max-w-md">
        <h2 className="text-xl">Add / Edit a Term's Dates</h2>
        <label className="block">
          <span className="block font-bold mb-2">Academic Year</span>
          <input required className="input" placeholder="e.g. 2026/2027" value={form.academic_year}
            onChange={(e) => setForm({ ...form, academic_year: e.target.value })} />
        </label>
        <label className="block">
          <span className="block font-bold mb-2">Term</span>
          <select className="input" value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })}>
            <option>Term 1</option><option>Term 2</option><option>Term 3</option>
          </select>
        </label>
        <label className="block">
          <span className="block font-bold mb-2">Start Date</span>
          <input required type="date" className="input" value={form.start_date}
            onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
        </label>
        <label className="block">
          <span className="block font-bold mb-2">End Date</span>
          <input required type="date" className="input" value={form.end_date}
            onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
        </label>
        {error && <p className="text-red-700 font-bold">{error}</p>}
        <button type="submit" className="btn-solid w-full">Save Term</button>
      </form>

      <h2 className="text-xl mb-4">Existing Terms</h2>
      {terms === null && <p>Loading…</p>}
      <div className="space-y-2">
        {terms?.map((t) => (
          <div key={t.id} className="plain-card flex items-center justify-between gap-4">
            <span className="text-base font-bold">{t.term} — {t.academic_year} ({t.start_date} to {t.end_date})</span>
            <button onClick={() => remove(t.id)} className="btn-outline">Delete</button>
          </div>
        ))}
      </div>
    </div>
  )
}
