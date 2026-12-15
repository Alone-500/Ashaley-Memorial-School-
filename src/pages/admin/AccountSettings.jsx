import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'
import { resizeImageToBlob } from '../../lib/resizeImage'

export default function AccountSettings() {
  const { session, profile } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [status, setStatus] = useState('idle') // idle | saving | success | error
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()

    if (password.length < 8) {
      setStatus('error')
      setErrorMsg('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setStatus('error')
      setErrorMsg('Passwords do not match.')
      return
    }

    setStatus('saving')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setStatus('error')
      setErrorMsg(error.message)
    } else {
      setStatus('success')
      setPassword('')
      setConfirm('')
    }
  }

  return (
    <div className="max-w-md">
      <h1 className="text-2xl mb-6">Account Settings</h1>

      <form onSubmit={handleSubmit} className="space-y-5">
        <h2 className="text-xl">Change Password</h2>

        <label className="block">
          <span className="block font-bold mb-2">New Password</span>
          <input
            type="password" required minLength={8} className="input"
            value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </label>

        <label className="block">
          <span className="block font-bold mb-2">Confirm New Password</span>
          <input
            type="password" required minLength={8} className="input"
            value={confirm} onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
          />
        </label>

        {status === 'error' && <p className="text-red-700 font-bold">{errorMsg}</p>}
        {status === 'success' && (
          <p className="text-violet-deep font-bold">Password updated successfully.</p>
        )}

        <button type="submit" disabled={status === 'saving'} className="btn-solid">
          {status === 'saving' ? 'Saving…' : 'Update Password'}
        </button>
      </form>

      <SignatureUpload session={session} />

      <MyContactInfo session={session} />

      {(profile?.role === 'principal' || profile?.role === 'accountant') && (
        <StampUpload />
      )}
    </div>
  )
}

// ---------- My Contact Info (own staff record only — deliberately excludes
// employment date and the health note field, which stay principal-only) ----------
function MyContactInfo({ session }) {
  const [staffRow, setStaffRow] = useState(null)
  const [contact, setContact] = useState('')
  const [address, setAddress] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!session) return
    supabase.from('staff').select('*').eq('profile_id', session.user.id).maybeSingle()
      .then(({ data }) => {
        setStaffRow(data)
        if (data) { setContact(data.contact || ''); setAddress(data.address || '') }
      })
  }, [session])

  async function handleSave(e) {
    e.preventDefault()
    setStatus('saving')
    setError('')
    const { error } = await supabase.from('staff').update({ contact, address }).eq('id', staffRow.id)
    if (error) { setStatus('error'); setError(error.message); return }
    setStatus('success')
    setTimeout(() => setStatus('idle'), 2000)
  }

  // No staff record linked to this login yet — nothing to show
  if (!staffRow) return null

  return (
    <form onSubmit={handleSave} className="plain-card mt-8 max-w-md space-y-4">
      <h2 className="text-xl">My Contact Info</h2>
      <label className="block">
        <span className="block font-bold mb-2">Phone</span>
        <input className="input" value={contact} onChange={(e) => setContact(e.target.value)} />
      </label>
      <label className="block">
        <span className="block font-bold mb-2">Address</span>
        <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
      </label>
      {status === 'error' && <p className="text-red-700 font-bold">{error}</p>}
      {status === 'success' && <p className="text-violet-deep font-bold">Saved ✓</p>}
      <button type="submit" disabled={status === 'saving'} className="btn-solid">
        {status === 'saving' ? 'Saving…' : 'Save Contact Info'}
      </button>
    </form>
  )
}

// ---------- My Signature (any role) ----------
function SignatureUpload({ session }) {
  const [currentUrl, setCurrentUrl] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!session) return
    supabase.from('signatures').select('image_url').eq('profile_id', session.user.id).single()
      .then(({ data }) => setCurrentUrl(data?.image_url ?? null))
  }, [session])

  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      // Fixed 300×120px — keeps every signature small and consistent on
      // printed documents regardless of the original photo's size
      const blob = await resizeImageToBlob(file, 300, 120)
      const path = `${session.user.id}/signature.png`
      const { error: uploadErr } = await supabase.storage
        .from('signatures')
        .upload(path, blob, { upsert: true, contentType: 'image/png' })
      if (uploadErr) throw uploadErr

      const { data } = supabase.storage.from('signatures').getPublicUrl(path)
      const url = `${data.publicUrl}?t=${Date.now()}` // cache-bust so the new image shows immediately

      const { error: dbErr } = await supabase
        .from('signatures')
        .upsert({ profile_id: session.user.id, image_url: url }, { onConflict: 'profile_id' })
      if (dbErr) throw dbErr

      setCurrentUrl(url)
    } catch (err) {
      setError(err.message)
    }
    setUploading(false)
    e.target.value = ''
  }

  return (
    <div className="plain-card mt-8 max-w-md">
      <h2 className="text-xl mb-3">My Signature</h2>
      <p className="text-base mb-4">
        Used on report cards, receipts, and invoices that require your signature.
      </p>
      {currentUrl && (
        <img src={currentUrl} alt="Your signature" className="border-2 border-violet rounded-md mb-4 bg-white" style={{ width: 200, height: 80, objectFit: 'contain' }} />
      )}
      <input type="file" accept="image/*" onChange={handleFile} disabled={uploading} className="block w-full max-w-full min-w-0 text-base" />
      {uploading && <p className="text-violet-deep font-bold mt-2">Uploading…</p>}
      {error && <p className="text-red-700 font-bold mt-2">{error}</p>}
    </div>
  )
}

// ---------- School Stamp (principal/accountant only) ----------
function StampUpload() {
  const [currentUrl, setCurrentUrl] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('school_stamp').select('image_url').eq('id', 1).single()
      .then(({ data }) => setCurrentUrl(data?.image_url ?? null))
  }, [])

  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      // Fixed 200×200px square, matching a typical round/square school stamp
      const blob = await resizeImageToBlob(file, 200, 200)
      const path = `stamp/school-stamp.png`
      const { error: uploadErr } = await supabase.storage
        .from('signatures')
        .upload(path, blob, { upsert: true, contentType: 'image/png' })
      if (uploadErr) throw uploadErr

      const { data: { user } } = await supabase.auth.getUser()
      const { data } = supabase.storage.from('signatures').getPublicUrl(path)
      const url = `${data.publicUrl}?t=${Date.now()}`

      const { error: dbErr } = await supabase
        .from('school_stamp')
        .upsert({ id: 1, image_url: url, uploaded_by: user.id }, { onConflict: 'id' })
      if (dbErr) throw dbErr

      setCurrentUrl(url)
    } catch (err) {
      setError(err.message)
    }
    setUploading(false)
    e.target.value = ''
  }

  return (
    <div className="plain-card mt-8 max-w-md">
      <h2 className="text-xl mb-3">School Stamp</h2>
      <p className="text-base mb-4">
        Shared across the whole school — appears on official documents alongside signatures.
      </p>
      {currentUrl && (
        <img src={currentUrl} alt="School stamp" className="border-2 border-violet rounded-md mb-4 bg-white" style={{ width: 120, height: 120, objectFit: 'contain' }} />
      )}
      <input type="file" accept="image/*" onChange={handleFile} disabled={uploading} className="block w-full max-w-full min-w-0 text-base" />
      {uploading && <p className="text-violet-deep font-bold mt-2">Uploading…</p>}
      {error && <p className="text-red-700 font-bold mt-2">{error}</p>}
    </div>
  )
}
