import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

const STATUSES = ['present', 'absent', 'late']
const ACTIVE = {
  present: 'bg-violet text-white border-violet',
  absent: 'bg-red-700 text-white border-red-700',
  late: 'bg-sk-gold text-sk-ink border-sk-gold',
}
const IDLE = 'bg-white text-violet-deep border-[#cdbfe8]'
const LABEL_COLOUR = { present: 'text-violet-deep', absent: 'text-red-700', late: 'text-sk-ink' }

function todayLocal() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
function prettyDate(d) {
  return new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}
function tally(list) {
  const t = { present: 0, absent: 0, late: 0 }
  list.forEach((s) => { t[s.status] += 1 })
  return t
}

/**
 * Class register for the homeroom teacher: every pupil of the class on one page.
 * Mark -> Save. Once a day is saved it is locked; changing it needs a reason and the
 * principal's approval (public.request_attendance_edit / review_attendance_edit /
 * save_attendance — the database enforces this, not just this screen).
 */
export default function Attendance() {
  const { profile } = useAuth()
  const [classes, setClasses] = useState(null)
  const [selectedClass, setSelectedClass] = useState(null)

  useEffect(() => {
    if (!profile?.id) return
    supabase
      .from('classes')
      .select('id, academic_year, class_levels(name)')
      .eq('homeroom_teacher_id', profile.id)
      .then(({ data }) => {
        const list = data || []
        setClasses(list)
        if (list.length === 1) setSelectedClass(list[0])
      })
  }, [profile?.id])

  if (classes === null) return <p className="text-lg">Loading your class…</p>

  if (classes.length === 0) {
    return (
      <div>
        <h1 className="text-2xl mb-3">Attendance</h1>
        <p className="text-lg">
          You aren't the homeroom teacher of any class yet, so there is no register for you to mark.
          Ask the headmaster to set you as the homeroom teacher of your class.
        </p>
      </div>
    )
  }

  if (!selectedClass) {
    return (
      <div>
        <h1 className="text-2xl mb-6">Attendance</h1>
        <div className="space-y-3">
          {classes.map((c) => (
            <button key={c.id} onClick={() => setSelectedClass(c)} className="plain-card w-full text-left font-bold text-lg">
              {c.class_levels?.name} <span className="font-normal">· {c.academic_year}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <Register
      key={selectedClass.id}
      cls={selectedClass}
      onBack={classes.length > 1 ? () => setSelectedClass(null) : null}
    />
  )
}

function Register({ cls, onBack }) {
  const today = todayLocal()
  const [date, setDate] = useState(today)
  const [students, setStudents] = useState(null)
  const [request, setRequest] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedNote, setSavedNote] = useState('')
  const [error, setError] = useState('')

  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setStudents(null)
      setLoadError('')
      const { data: list, error: e1 } = await supabase
        .from('students').select('id, full_name')
        .eq('current_class_id', cls.id).order('full_name')
      if (cancelled) return
      if (e1) { setLoadError(e1.message); return }

      const ids = (list || []).map((s) => s.id)
      let existing = []
      if (ids.length) {
        const { data, error: e2 } = await supabase
          .from('attendance').select('student_id, status')
          .in('student_id', ids).eq('date', date)
        if (cancelled) return
        if (e2) { setLoadError(e2.message); return }
        existing = data || []
      }

      const { data: reqs } = await supabase
        .from('attendance_edit_requests').select('id, status, reason')
        .eq('class_id', cls.id).eq('date', date)
        .order('created_at', { ascending: false }).limit(1)
      if (cancelled) return

      const byId = {}
      existing.forEach((r) => { byId[r.student_id] = r.status })
      setStudents((list || []).map((s) => ({
        id: s.id,
        full_name: s.full_name,
        saved: s.id in byId,
        savedStatus: byId[s.id] || null,
        status: byId[s.id] || 'present',
      })))
      setRequest(reqs?.[0] || null)
    }
    load()
    return () => { cancelled = true }
  }, [cls.id, date, reloadKey])

  const hasSaved = !!students?.some((s) => s.saved)
  const approved = request?.status === 'approved'
  const pending = request?.status === 'pending'
  const locked = hasSaved && !approved
  const dirty = !!students?.some((s) => s.status !== (s.savedStatus ?? 'present'))

  // What a Save will send: everyone on a fresh day or with approval; only pupils with no record yet on a locked day
  const payload = useMemo(() => {
    if (!students) return []
    return locked ? students.filter((s) => !s.saved) : students
  }, [students, locked])

  const canSave = !!students && (
    !hasSaved ? students.length > 0
      : approved ? students.some((s) => !s.saved || s.status !== s.savedStatus)
        : payload.length > 0
  )

  function isEditable(s) { return !locked || !s.saved }

  function setStatus(id, status) {
    setStudents((prev) => prev.map((s) => (s.id === id && isEditable(s) ? { ...s, status } : s)))
    setConfirming(false)
    setSavedNote('')
  }
  function markAllPresent() {
    setStudents((prev) => prev.map((s) => (isEditable(s) ? { ...s, status: 'present' } : s)))
    setConfirming(false)
    setSavedNote('')
  }

  function changeDate(next) {
    if (!next || next === date) return
    if (dirty && !window.confirm('You have changes that are not saved yet. Switch day and lose them?')) return
    setDate(next > today ? today : next)
    setConfirming(false); setAsking(false); setError(''); setSavedNote('')
  }
  function goBack() {
    if (dirty && !window.confirm('You have changes that are not saved yet. Leave and lose them?')) return
    onBack()
  }

  async function save() {
    setSaving(true)
    setError('')
    const rows = payload.map((s) => ({ student_id: s.id, status: s.status }))
    const { error } = await supabase.rpc('save_attendance', { p_class_id: cls.id, p_date: date, p_rows: rows })
    setSaving(false)
    setConfirming(false)
    if (error) { setError(error.message); return }
    setSavedNote(approved ? 'Changes saved. This day is locked again.' : 'Register saved. This day is now locked.')
    setReloadKey((k) => k + 1)
  }

  async function sendRequest() {
    if (reason.trim().length < 5) { setError('Please write a short reason for the change.'); return }
    setSending(true)
    setError('')
    const { error } = await supabase.rpc('request_attendance_edit', {
      p_class_id: cls.id, p_date: date, p_reason: reason.trim(),
    })
    setSending(false)
    if (error) { setError(error.message); return }
    setAsking(false)
    setReason('')
    setSavedNote('Request sent to the headmaster.')
    setReloadKey((k) => k + 1)
  }

  const counts = students ? tally(students) : null
  const toSaveCounts = tally(payload)

  return (
    <div>
      {onBack && (
        <button onClick={goBack} className="text-violet-deep underline font-bold mb-4">← Back to classes</button>
      )}
      <h1 className="text-2xl mb-1">Attendance</h1>
      <p className="text-lg font-bold text-violet-deep mb-5">
        {cls.class_levels?.name} <span className="font-normal">· {cls.academic_year}</span>
      </p>

      <label className="block max-w-xs mb-2">
        <span className="block font-bold mb-2">Day</span>
        <input type="date" className="input" value={date} max={today} onChange={(e) => changeDate(e.target.value)} />
      </label>
      <p className="text-base mb-5">{prettyDate(date)}</p>

      {loadError && <p className="text-red-700 font-bold mb-4">Couldn't load this register: {loadError}</p>}
      {!loadError && students === null && <p>Loading pupils…</p>}
      {students?.length === 0 && <p className="text-lg">There are no pupils in this class yet.</p>}

      {students && students.length > 0 && (
        <>
          {/* Where this day stands */}
          {!hasSaved && (
            <Banner>
              Not saved yet. Everyone starts as <b>Present</b>: change anyone who isn't, then press <b>Save register</b>.
              Nothing is recorded until you save.
            </Banner>
          )}
          {locked && !pending && request?.status !== 'rejected' && (
            <Banner>
              This day's register is saved and locked. To change it, send the headmaster a reason and wait for approval.
            </Banner>
          )}
          {locked && pending && (
            <Banner>
              Edit request sent. Waiting for the headmaster to approve it.
              <span className="block font-normal mt-1">Your reason: {request.reason}</span>
            </Banner>
          )}
          {locked && request?.status === 'rejected' && (
            <Banner tone="warn">
              The headmaster did not approve your last request for this day. You can send a new one with a clearer reason.
              <span className="block font-normal mt-1">Your reason was: {request.reason}</span>
            </Banner>
          )}
          {approved && (
            <Banner tone="ok">
              Approved. You can change this day's register once. Make your changes, then press <b>Save changes</b>.
            </Banner>
          )}

          {/* Totals */}
          <div className="grid grid-cols-4 gap-2 mb-5 text-center">
            <Stat label="Present" value={counts.present} />
            <Stat label="Absent" value={counts.absent} />
            <Stat label="Late" value={counts.late} />
            <Stat label="Pupils" value={students.length} />
          </div>

          {students.some(isEditable) && (
            <button onClick={markAllPresent} className="btn-outline mb-4 !py-3">Mark everyone present</button>
          )}

          <div className="space-y-2 mb-6">
            {students.map((s, i) => (
              <div key={s.id} className="plain-card !p-4">
                <div className={`flex items-baseline justify-between gap-3 ${isEditable(s) ? 'mb-2 sm:mb-0' : ''}`}>
                  <div className="font-bold min-w-0">
                    <span className="text-violet-deep mr-2">{i + 1}.</span>{s.full_name}
                  </div>
                  {!isEditable(s) && (
                    <span className={`font-bold capitalize shrink-0 ${LABEL_COLOUR[s.status]}`}>{s.status}</span>
                  )}
                </div>
                {isEditable(s) && (
                  <div className="grid grid-cols-3 gap-2 sm:max-w-sm sm:mt-2">
                    {STATUSES.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setStatus(s.id, val)}
                        aria-pressed={s.status === val}
                        className={`min-h-[44px] rounded-xl border-2 font-bold capitalize text-sm ${
                          s.status === val ? ACTIVE[val] : IDLE
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                )}
                {locked && !s.saved && (
                  <p className="text-sm mt-2 mb-0">Not marked on this day yet (joined the class later).</p>
                )}
              </div>
            ))}
          </div>

          {error && <p className="text-red-700 font-bold mb-3">{error}</p>}
          {savedNote && <p className="text-violet-deep font-bold mb-3">{savedNote} ✓</p>}

          {/* Save / confirm */}
          {canSave && (
            <div className="sticky bottom-0 bg-white/95 backdrop-blur py-3 -mx-1 px-1">
              {!confirming ? (
                <button onClick={() => { setConfirming(true); setSavedNote(''); setError('') }} className="btn-solid w-full">
                  {approved ? 'Save changes' : 'Save register'}
                </button>
              ) : (
                <div className="plain-card border-2 !border-violet">
                  <p className="font-bold mb-1">
                    {approved ? 'Save your changes for' : 'Save the register for'} {prettyDate(date)}?
                  </p>
                  <p className="text-base mb-1">
                    {payload.length} pupil{payload.length !== 1 ? 's' : ''}: {toSaveCounts.present} present,{' '}
                    {toSaveCounts.absent} absent, {toSaveCounts.late} late.
                  </p>
                  <p className="text-base mb-4">
                    {approved
                      ? 'This uses up the approval. Changing this day again will need a new request.'
                      : 'After saving, this day is locked. Changing it later needs the headmaster\u2019s approval.'}
                  </p>
                  <div className="flex gap-3">
                    <button onClick={save} disabled={saving} className="btn-solid flex-1 !px-3">
                      {saving ? 'Saving…' : 'Yes, save'}
                    </button>
                    <button onClick={() => setConfirming(false)} disabled={saving} className="btn-outline flex-1 !px-3">
                      Go back
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Ask to edit a locked day */}
          {locked && !pending && (
            <div className="mt-2">
              {!asking ? (
                <button onClick={() => { setAsking(true); setError('') }} className="btn-outline w-full">
                  Request an edit for this day
                </button>
              ) : (
                <div className="plain-card">
                  <label className="block">
                    <span className="block font-bold mb-2">Why does this day need to change?</span>
                    <textarea
                      rows={3} className="input" value={reason} maxLength={500}
                      placeholder="e.g. Ama was marked absent but she was in school"
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </label>
                  <div className="flex gap-3 mt-4">
                    <button onClick={sendRequest} disabled={sending} className="btn-solid flex-1 !px-3">
                      {sending ? 'Sending…' : 'Send request'}
                    </button>
                    <button onClick={() => { setAsking(false); setReason(''); setError('') }} disabled={sending} className="btn-outline flex-1 !px-3">
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Banner({ children, tone }) {
  const style = tone === 'warn'
    ? 'bg-[#FFF4D6] text-sk-ink'
    : tone === 'ok'
      ? 'bg-[#DDF3F3] text-sk-ink'
      : 'bg-lavender text-violet-deep'
  return <div className={`rounded-2xl p-4 mb-4 text-base font-bold ${style}`}>{children}</div>
}

function Stat({ label, value }) {
  return (
    <div className="plain-card !p-2">
      <div className="text-xl font-bold text-violet-deep">{value}</div>
      <div className="text-xs font-bold">{label}</div>
    </div>
  )
}
