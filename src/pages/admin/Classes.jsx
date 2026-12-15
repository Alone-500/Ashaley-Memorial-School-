import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

const emptyForm = { class_level_id: '', academic_year: '', homeroom_teacher_id: '' }

export default function Classes() {
  const { profile } = useAuth()
  const [classes, setClasses] = useState(null)
  const [levels, setLevels] = useState([])
  const [teachers, setTeachers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [del, setDel] = useState(null)            // { id, moveTo } while the delete warning is open
  const [counts, setCounts] = useState({})        // students per class id
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadClasses() {
    const { data, error } = await supabase
      .from('classes')
      // Explicitly naming the FK constraint (rather than just "profiles(...)")
      // avoids relying on PostgREST auto-detecting a single valid path —
      // makes this immune to schema-cache timing issues, and to any future
      // second foreign key to profiles being added to this table.
      .select('id, academic_year, class_level_id, homeroom_teacher_id, class_levels(name, sort_order), profiles!classes_homeroom_teacher_id_fkey(full_name)')
      .order('academic_year', { ascending: false })
    if (error) setError(error.message)
    else setClasses((data || []).sort((a, b) => (a.class_levels?.sort_order ?? 0) - (b.class_levels?.sort_order ?? 0)))
  }

  async function loadCounts() {
    const { data } = await supabase.from('students').select('current_class_id')
    if (!data) return
    const m = {}
    data.forEach((s) => { if (s.current_class_id) m[s.current_class_id] = (m[s.current_class_id] || 0) + 1 })
    setCounts(m)
  }

  useEffect(() => {
    loadClasses()
    loadCounts()
    supabase.from('class_levels').select('id, name').order('sort_order').then(({ data }) => data && setLevels(data))
    supabase.from('profiles').select('id, full_name').eq('role', 'teacher').order('full_name').then(({ data }) => data && setTeachers(data))
  }, [])

  // Same level + same academic year = the same class. The year is compared by its starting year
  // (the first 4 digits), so "2026-2027", "2026/2027", "2026 / 2027" and typos like "2026/20207"
  // all count as 2026. If there are no 4 digits at all, the text itself is compared.
  const yearKey = (y) => {
    const text = (y || '').trim()
    const start = text.match(/\d{4}/)
    return start ? start[0] : text.replace(/[^0-9a-z]/gi, '').toLowerCase()
  }
  const classKey = (c) => `${c.class_level_id}|${yearKey(c.academic_year)}`
  const keyCounts = {}
  ;(classes || []).forEach((c) => { keyCounts[classKey(c)] = (keyCounts[classKey(c)] || 0) + 1 })
  const isDuplicate = (c) => keyCounts[classKey(c)] > 1

  function startAdd() {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setNotice('')
    setShowForm(true)
  }

  function startEdit(c) {
    setEditingId(c.id)
    setForm({
      class_level_id: c.class_level_id ?? '',
      academic_year: c.academic_year || '',
      homeroom_teacher_id: c.homeroom_teacher_id || '',
    })
    setDel(null)
    setError('')
    setNotice('')
    setShowForm(true)
  }

  // A teacher can be homeroom teacher of only one class, so before giving
  // this teacher a class we clear any class they were in charge of before
  // (same rule the Teacher Assignments page uses).
  async function freeTeacher(teacherId, exceptClassId) {
    let q = supabase.from('classes').update({ homeroom_teacher_id: null }).eq('homeroom_teacher_id', teacherId)
    if (exceptClassId) q = q.neq('id', exceptClassId)
    return q
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')

    const wanted = { class_level_id: Number(form.class_level_id), academic_year: form.academic_year.trim() }
    const alreadyThere = (classes || []).some(
      (c) => c.id !== editingId && classKey(c) === classKey(wanted)
    )
    if (alreadyThere && !window.confirm('A class with this level and academic year already exists. Save it anyway?')) return

    setBusy(true)
    const teacherId = form.homeroom_teacher_id || null
    const payload = {
      class_level_id: form.class_level_id,
      academic_year: form.academic_year.trim(),
      homeroom_teacher_id: teacherId,
    }

    if (teacherId) {
      const { error: clearErr } = await freeTeacher(teacherId, editingId)
      if (clearErr) { setError(`Couldn't update the teacher's other class: ${clearErr.message}`); setBusy(false); return }
    }

    const { error } = editingId
      ? await supabase.from('classes').update(payload).eq('id', editingId)
      : await supabase.from('classes').insert(payload)
    setBusy(false)
    if (error) { setError(`Couldn't ${editingId ? 'save' : 'create'} class: ${error.message}`); return }

    setNotice(editingId ? 'Class updated.' : 'Class created.')
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    loadClasses()
  }

  // Best guess for where the students of a class being deleted should go:
  // its twin (same level and year) first, then another class of the same level.
  function suggestTarget(c) {
    const others = (classes || []).filter((x) => x.id !== c.id)
    const twin = others.find((x) => classKey(x) === classKey(c))
    if (twin) return twin.id
    const sameLevel = others.filter((x) => x.class_level_id === c.class_level_id)
    return (sameLevel.find((x) => x.homeroom_teacher_id) || sameLevel[0])?.id || ''
  }

  function startDelete(c) {
    setError('')
    setNotice('')
    loadCounts()
    setDel({ id: c.id, moveTo: suggestTarget(c) })
  }

  async function handleDelete(c) {
    setBusy(true)
    setError('')
    setNotice('')
    const { data, error } = await supabase.rpc('delete_class', {
      p_class_id: c.id,
      p_move_students_to: del?.moveTo || null,
    })
    setBusy(false)
    setDel(null)
    if (error) { setError(error.message); return }

    const moved = data?.students_moved ?? 0
    const target = (classes || []).find((x) => x.id === data?.moved_to)
    setNotice(
      `${data?.deleted || 'Class'} was deleted.` +
      (moved > 0
        ? target
          ? ` ${moved} student${moved === 1 ? ' was' : 's were'} moved to ${target.class_levels?.name} · ${target.academic_year}.`
          : ` ${moved} student${moved === 1 ? ' now has' : 's now have'} no class. Assign them a class on the Students page.`
        : '')
    )
    loadClasses()
    loadCounts()
  }

  const canManage = profile?.role === 'principal'

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl">Classes</h1>
        {canManage && !showForm && (
          <button onClick={startAdd} className="btn-solid">Add Class</button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8">
          <h2 className="text-xl">{editingId ? 'Edit Class' : 'Create Class'}</h2>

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
            <button type="submit" disabled={busy} className="btn-solid">{busy ? 'Saving…' : 'Save'}</button>
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null) }} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {!showForm && error && <p className="text-red-700 font-bold mb-4">{error}</p>}
      {!showForm && notice && <p className="text-violet-deep font-bold mb-4">{notice}</p>}
      {classes === null && <p>Loading…</p>}

      <div className="space-y-3">
        {classes?.map((c) => (
          <div key={c.id} className="plain-card">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-lg">{c.class_levels?.name} · {c.academic_year}</div>
                <div className="text-base">
                  Teacher: {c.profiles?.full_name || 'Unassigned'}
                </div>
                <div className="text-base">
                  Students: {counts[c.id] || 0}
                </div>
                {(canManage || (profile?.role === 'teacher' && c.homeroom_teacher_id === profile.id)) && (
                  <Link
                    to={`/admin/classes/${c.id}/report-cards`}
                    className="mt-2 inline-block text-base font-bold text-violet-deep underline"
                  >
                    Report cards
                  </Link>
                )}
                {isDuplicate(c) && (
                  <div className="mt-2">
                    <div className="text-sm font-bold text-red-700">
                      Duplicate: another class has the same level and year
                    </div>
                    {canManage && (
                      <button
                        onClick={() => startDelete(c)}
                        className="mt-1 text-sm font-bold text-red-700 underline"
                      >
                        Delete this duplicate
                      </button>
                    )}
                  </div>
                )}
              </div>

              {canManage && (
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => startEdit(c)} className="btn-outline !py-2 !px-4 text-base whitespace-nowrap">Edit</button>
                  <button
                    onClick={() => startDelete(c)}
                    className="btn-outline !py-2 !px-4 text-base whitespace-nowrap text-red-700 border-red-700"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>

            {del?.id === c.id && (() => {
              const n = counts[c.id] || 0
              const others = (classes || []).filter((x) => x.id !== c.id)
              const sameLevel = others.filter((x) => x.class_level_id === c.class_level_id)
              const rest = others.filter((x) => x.class_level_id !== c.class_level_id)
              const label = (x) =>
                `${x.class_levels?.name} · ${x.academic_year} — ${counts[x.id] || 0} students, ${x.profiles?.full_name || 'no teacher'}`
              const target = others.find((x) => x.id === del.moveTo)
              return (
                <div className="mt-4 border-2 border-red-700 rounded-2xl p-4 space-y-3">
                  <p className="font-bold">
                    Delete {c.class_levels?.name} · {c.academic_year}? This can't be undone.
                  </p>

                  {n > 0 ? (
                    <>
                      <p className="font-bold text-red-700">
                        Warning: {n} student{n === 1 ? ' is' : 's are'} in this class. Deleting it takes
                        {n === 1 ? ' them' : ' all of them'} out of it. Choose where they should go:
                      </p>
                      <select
                        className="input"
                        value={del.moveTo}
                        onChange={(e) => setDel({ ...del, moveTo: e.target.value })}
                      >
                        <option value="">Leave them without a class</option>
                        {sameLevel.length > 0 && (
                          <optgroup label="Same level">
                            {sameLevel.map((x) => <option key={x.id} value={x.id}>{label(x)}</option>)}
                          </optgroup>
                        )}
                        {rest.length > 0 && (
                          <optgroup label="Other levels">
                            {rest.map((x) => <option key={x.id} value={x.id}>{label(x)}</option>)}
                          </optgroup>
                        )}
                      </select>
                      <p className="text-base">
                        {target
                          ? `They will be moved to ${target.class_levels?.name} · ${target.academic_year}.`
                          : 'They will have no class until you assign one on the Students page, and they will not appear in any class list or register.'}
                      </p>
                    </>
                  ) : (
                    <p className="text-base">This class has no students.</p>
                  )}

                  <p className="text-base">
                    A class that still has attendance, scores, report cards, a timetable or teacher
                    assignments can't be deleted.
                  </p>

                  <div className="flex gap-3">
                    <button
                      onClick={() => handleDelete(c)}
                      disabled={busy}
                      className="btn-solid bg-none bg-red-700 border-red-700"
                    >
                      {busy ? 'Deleting…' : n > 0 ? `Yes, delete and move ${n}` : 'Yes, delete'}
                    </button>
                    <button onClick={() => setDel(null)} disabled={busy} className="btn-outline">Cancel</button>
                  </div>
                </div>
              )
            })()}
          </div>
        ))}
      </div>
    </div>
  )
}
