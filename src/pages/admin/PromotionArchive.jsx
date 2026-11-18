import { useEffect, useState } from 'react'
import JSZip from 'jszip'
import { supabase } from '../../lib/supabaseClient'

export default function PromotionArchive() {
  const [tab, setTab] = useState('promotion')

  return (
    <div>
      <h1 className="text-2xl mb-6">Promotion & Archive</h1>
      <div className="flex gap-2 mb-6">
        <button onClick={() => setTab('promotion')} className={`px-4 py-2 rounded-md font-bold ${tab === 'promotion' ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'}`}>
          Promote Students
        </button>
        <button onClick={() => setTab('archive')} className={`px-4 py-2 rounded-md font-bold ${tab === 'archive' ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'}`}>
          Year-End Archive
        </button>
      </div>
      {tab === 'promotion' && <PromotionTab />}
      {tab === 'archive' && <ArchiveTab />}
    </div>
  )
}

// ---------- Promotion ----------
function PromotionTab() {
  const [classes, setClasses] = useState([])
  const [selectedClassId, setSelectedClassId] = useState('')
  const [targetYear, setTargetYear] = useState('')
  const [students, setStudents] = useState(null)
  const [retained, setRetained] = useState(new Set())
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    supabase.from('classes').select('id, academic_year, class_levels(name)').order('academic_year', { ascending: false })
      .then(({ data }) => setClasses(data || []))
  }, [])

  useEffect(() => {
    if (!selectedClassId) { setStudents(null); return }
    supabase.from('students').select('id, full_name').eq('current_class_id', selectedClassId).eq('status', 'active').order('full_name')
      .then(({ data }) => { setStudents(data || []); setRetained(new Set()) })
  }, [selectedClassId])

  function toggleRetain(id) {
    setRetained((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  async function handlePromote() {
    setWorking(true)
    setError('')
    const { data, error } = await supabase.rpc('promote_class', {
      p_source_class_id: selectedClassId,
      p_target_academic_year: targetYear,
      p_retained_student_ids: Array.from(retained),
    })
    setWorking(false)
    setConfirming(false)
    if (error) { setError(error.message); return }
    setResult(data?.[0])
    setStudents(null)
    setSelectedClassId('')
  }

  const selectedClass = classes.find((c) => c.id === selectedClassId)

  return (
    <div>
      <p className="text-base mb-6">
        Moves every active student in the selected class to the next level for a new academic year.
        Checked students below are <strong>retained</strong> (stay at the same level instead of advancing).
        This cannot be undone automatically — review carefully before confirming.
      </p>

      {result && (
        <div className="plain-card mb-6 bg-lavender/30">
          <p className="font-bold">Done: {result.promoted_count} promoted, {result.retained_count} retained, {result.graduated_count} graduated.</p>
        </div>
      )}

      <div className="plain-card space-y-4 mb-6 max-w-md">
        <label className="block">
          <span className="block font-bold mb-2">Source Class</span>
          <select className="input" value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}>
            <option value="">Select a class…</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.class_levels?.name} ({c.academic_year})</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block font-bold mb-2">New Academic Year</span>
          <input className="input" placeholder="e.g. 2027/2028" value={targetYear} onChange={(e) => setTargetYear(e.target.value)} />
        </label>
      </div>

      {students && (
        <>
          <h2 className="text-xl mb-3">Students in {selectedClass?.class_levels?.name}</h2>
          <div className="space-y-2 mb-6">
            {students.map((s) => (
              <label key={s.id} className="plain-card flex items-center justify-between gap-4 cursor-pointer">
                <span className="font-bold">{s.full_name}</span>
                <span className="flex items-center gap-2 text-sm font-bold">
                  {retained.has(s.id) ? 'Retained' : 'Promote'}
                  <input type="checkbox" checked={retained.has(s.id)} onChange={() => toggleRetain(s.id)} className="w-5 h-5" />
                </span>
              </label>
            ))}
            {students.length === 0 && <p>No active students in this class.</p>}
          </div>

          {error && <p className="text-red-700 font-bold mb-4">{error}</p>}

          {!confirming ? (
            <button onClick={() => setConfirming(true)} disabled={!targetYear || students.length === 0} className="btn-solid w-full">
              Promote This Class
            </button>
          ) : (
            <div className="plain-card bg-lavender/30">
              <p className="font-bold mb-4">
                Confirm: {students.length - retained.size} students will advance, {retained.size} will be retained. This cannot be undone automatically.
              </p>
              <div className="flex gap-3">
                <button onClick={handlePromote} disabled={working} className="btn-solid flex-1">
                  {working ? 'Processing…' : 'Yes, Promote'}
                </button>
                <button onClick={() => setConfirming(false)} className="btn-outline flex-1">Cancel</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ---------- Year-End Archive ----------
function ArchiveTab() {
  const [academicYear, setAcademicYear] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportUrl, setExportUrl] = useState(null)
  const [resetting, setResetting] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [pastExports, setPastExports] = useState(null)

  useEffect(() => {
    supabase.from('archive_exports').select('*').order('exported_at', { ascending: false })
      .then(({ data }) => setPastExports(data || []))
  }, [done])

  async function handleExport() {
    setExporting(true)
    setError('')
    try {
      const [{ data: sba }, { data: expenditures }] = await Promise.all([
        supabase.from('sba_records').select('*').eq('academic_year', academicYear),
        supabase.from('expenditures').select('*').eq('academic_year', academicYear),
      ])

      const zip = new JSZip()
      zip.file('sba_records.json', JSON.stringify(sba, null, 2))
      zip.file('expenditures.json', JSON.stringify(expenditures, null, 2))
      zip.file('summary.txt',
        `Ashaley Memorial School Complex — Academic Year Archive\n` +
        `Academic Year: ${academicYear}\n` +
        `Exported: ${new Date().toLocaleString('en-GB')}\n\n` +
        `SBA records: ${sba?.length || 0}\n` +
        `Expenditure records: ${expenditures?.length || 0}\n`
      )

      const zipBlob = await zip.generateAsync({ type: 'blob' })
      const path = `archives/${academicYear.replace('/', '-')}-${Date.now()}.zip`

      const { error: uploadErr } = await supabase.storage.from('media').upload(path, zipBlob, { contentType: 'application/zip' })
      if (uploadErr) throw uploadErr

      const { data: urlData } = supabase.storage.from('media').getPublicUrl(path)
      setExportUrl(urlData.publicUrl)
    } catch (err) {
      setError(err.message)
    }
    setExporting(false)
  }

  async function handleReset() {
    setResetting(true)
    setError('')
    const { error } = await supabase.rpc('reset_academic_year', {
      p_academic_year: academicYear, p_export_file_url: exportUrl,
    })
    setResetting(false)
    setConfirming(false)
    if (error) setError(error.message)
    else { setDone(true); setExportUrl(null); setAcademicYear('') }
  }

  return (
    <div>
      <p className="text-base mb-6">
        Exports a completed academic year's scores and expenditure records, then clears that year's
        transactional data. Student and staff profiles are never touched. You must export before you can reset.
      </p>

      <div className="plain-card space-y-4 mb-6 max-w-md">
        <label className="block">
          <span className="block font-bold mb-2">Academic Year to Archive</span>
          <input className="input" placeholder="e.g. 2026/2027" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} />
        </label>

        {error && <p className="text-red-700 font-bold">{error}</p>}

        <button onClick={handleExport} disabled={!academicYear || exporting} className="btn-outline w-full">
          {exporting ? 'Exporting…' : '1. Export Data'}
        </button>

        {exportUrl && (
          <p className="text-base text-violet-deep font-bold">
            Export saved. <a href={exportUrl} target="_blank" rel="noreferrer" className="underline">Download it</a> before resetting.
          </p>
        )}

        {!confirming ? (
          <button onClick={() => setConfirming(true)} disabled={!exportUrl || resetting} className="btn-solid w-full">
            2. Reset This Year
          </button>
        ) : (
          <div className="bg-lavender/40 rounded-md p-3">
            <p className="font-bold mb-3">This clears scores, checklist ratings, report cards, invoices, payments, and expenditures for {academicYear}. Cannot be undone. Sure?</p>
            <div className="flex gap-3">
              <button onClick={handleReset} disabled={resetting} className="btn-solid flex-1">
                {resetting ? 'Resetting…' : 'Yes, Reset'}
              </button>
              <button onClick={() => setConfirming(false)} className="btn-outline flex-1">Cancel</button>
            </div>
          </div>
        )}

        {done && <p className="text-violet-deep font-bold">Year reset complete.</p>}
      </div>

      <h2 className="text-xl mb-3">Past Exports</h2>
      {pastExports === null && <p>Loading…</p>}
      <div className="space-y-2">
        {pastExports?.map((e) => (
          <div key={e.id} className="plain-card flex items-center justify-between gap-4">
            <span className="font-bold">{e.academic_year} — {new Date(e.exported_at).toLocaleDateString('en-GB')}</span>
            <a href={e.file_url} target="_blank" rel="noreferrer" className="text-violet-deep underline font-bold text-sm">Download</a>
          </div>
        ))}
        {pastExports?.length === 0 && <p>No exports yet.</p>}
      </div>
    </div>
  )
}
