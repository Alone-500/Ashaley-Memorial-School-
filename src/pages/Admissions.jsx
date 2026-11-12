import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function Admissions() {
  const [mode, setMode] = useState(null) // null | 'student' | 'staff'
  const [classLevels, setClassLevels] = useState([])
  const [status, setStatus] = useState('idle') // idle | submitting | success | error
  const [errorMsg, setErrorMsg] = useState('')

  const [studentForm, setStudentForm] = useState({
    child_name: '', dob: '', guardian_name: '', guardian_contact: '',
    address: '', class_applying_for: '',
  })
  const [staffForm, setStaffForm] = useState({
    full_name: '', contact: '', position: '', experience: '',
  })

  useEffect(() => {
    if (mode === 'student') {
      supabase
        .from('class_levels')
        .select('id, name')
        .order('sort_order')
        .then(({ data, error }) => {
          if (!error && data) setClassLevels(data)
        })
    }
  }, [mode])

  // Ghana phone formats: 0XXXXXXXXX, +233XXXXXXXXX, or 233XXXXXXXXX — spaces
  // and dashes stripped before checking. Catches the most common ways a
  // typo makes an applicant unreachable, without being overly strict about
  // exact formatting.
  function isValidGhanaPhone(raw) {
    const cleaned = raw.replace(/[\s-]/g, '')
    return /^(0\d{9}|(\+?233)\d{9})$/.test(cleaned)
  }

  async function submitApplication(applicantType, formData) {
    setErrorMsg('')
    const phone = applicantType === 'student' ? formData.guardian_contact : formData.contact
    if (!isValidGhanaPhone(phone)) {
      setStatus('error')
      setErrorMsg('Please enter a valid Ghana phone number (e.g. 0546960899).')
      return
    }

    setStatus('submitting')
    const { error } = await supabase.from('applications').insert({
      applicant_type: applicantType,
      form_data: formData,
    })
    if (error) {
      setStatus('error')
      setErrorMsg(error.message)
    } else {
      setStatus('success')
    }
  }

  if (status === 'success') {
    return (
      <div className="container-sk sk-section text-center">
        <h1 className="sk-title !mt-0 mb-5">Application Received</h1>
        <p className="sk-lead max-w-[50ch] mx-auto">
          Thank you — the school office has received your application and will contact you soon.
        </p>
      </div>
    )
  }

  return (
    <div className="container-sk sk-section">
      <h1 className="sk-title !mt-0 mb-8 md:mb-10">Admissions</h1>

      {!mode && (
        <>
          <p className="sk-lead mb-8 max-w-[60ch]">
            Choose whether you're applying for a child to join the school, or applying to join our staff.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <button className="sk-btn flex-1 min-h-[64px]" onClick={() => setMode('student')}>
              Apply for a Student
            </button>
            <button className="sk-btn sk-btn-outline flex-1 min-h-[64px]" onClick={() => setMode('staff')}>
              Apply for Staff Position
            </button>
          </div>
        </>
      )}

      {mode === 'student' && (
        <form
          className="space-y-5 max-w-xl"
          onSubmit={(e) => { e.preventDefault(); submitApplication('student', studentForm) }}
        >
          <button type="button" className="sk-textlink" onClick={() => setMode(null)}>
            ← Back
          </button>
          <h2 className="text-[clamp(28px,3vw,40px)]">Student Admission Form</h2>

          <Field label="Child's Full Name" required>
            <input required className="sk-input" value={studentForm.child_name}
              onChange={(e) => setStudentForm({ ...studentForm, child_name: e.target.value })} />
          </Field>

          <Field label="Date of Birth" required>
            <input type="date" required className="sk-input" value={studentForm.dob}
              onChange={(e) => setStudentForm({ ...studentForm, dob: e.target.value })} />
          </Field>

          <Field label="Class Applying For" required>
            <select required className="sk-input" value={studentForm.class_applying_for}
              onChange={(e) => setStudentForm({ ...studentForm, class_applying_for: e.target.value })}>
              <option value="">Select a class</option>
              {classLevels.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </Field>

          <Field label="Guardian's Full Name" required>
            <input required className="sk-input" value={studentForm.guardian_name}
              onChange={(e) => setStudentForm({ ...studentForm, guardian_name: e.target.value })} />
          </Field>

          <Field label="Guardian's Phone Number" required>
            <input required type="tel" className="sk-input" value={studentForm.guardian_contact}
              onChange={(e) => setStudentForm({ ...studentForm, guardian_contact: e.target.value })} />
          </Field>

          <Field label="Home Address">
            <input className="sk-input" value={studentForm.address}
              onChange={(e) => setStudentForm({ ...studentForm, address: e.target.value })} />
          </Field>

          {status === 'error' && <p className="text-red-800 font-bold">{errorMsg}</p>}

          <button type="submit" disabled={status === 'submitting'} className="sk-btn w-full">
            {status === 'submitting' ? 'Submitting…' : 'Submit Application'}
          </button>
        </form>
      )}

      {mode === 'staff' && (
        <form
          className="space-y-5 max-w-xl"
          onSubmit={(e) => { e.preventDefault(); submitApplication('staff', staffForm) }}
        >
          <button type="button" className="sk-textlink" onClick={() => setMode(null)}>
            ← Back
          </button>
          <h2 className="text-[clamp(28px,3vw,40px)]">Staff Application Form</h2>

          <Field label="Full Name" required>
            <input required className="sk-input" value={staffForm.full_name}
              onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })} />
          </Field>

          <Field label="Phone Number" required>
            <input required type="tel" className="sk-input" value={staffForm.contact}
              onChange={(e) => setStaffForm({ ...staffForm, contact: e.target.value })} />
          </Field>

          <Field label="Position Applying For" required>
            <input required className="sk-input" placeholder="e.g. Class Teacher, Accountant"
              value={staffForm.position}
              onChange={(e) => setStaffForm({ ...staffForm, position: e.target.value })} />
          </Field>

          <Field label="Relevant Experience / Qualifications">
            <textarea rows={4} className="sk-input" value={staffForm.experience}
              onChange={(e) => setStaffForm({ ...staffForm, experience: e.target.value })} />
          </Field>

          {status === 'error' && <p className="text-red-800 font-bold">{errorMsg}</p>}

          <button type="submit" disabled={status === 'submitting'} className="sk-btn w-full">
            {status === 'submitting' ? 'Submitting…' : 'Submit Application'}
          </button>
        </form>
      )}
    </div>
  )
}

function Field({ label, required, children }) {
  return (
    <label className="block">
      <span className="sk-label">
        {label}{required && <span className="text-sk-purple"> *</span>}
      </span>
      {children}
    </label>
  )
}
