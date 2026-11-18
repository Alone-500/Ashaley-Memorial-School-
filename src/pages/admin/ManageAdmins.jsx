import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

export default function ManageAdmins() {
  const [admins, setAdmins] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [inviteForm, setInviteForm] = useState({ full_name: '', email: '', role: 'teacher', password: 'password123' })
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')
  const [resettingId, setResettingId] = useState(null)
  const [togglingId, setTogglingId] = useState(null)
  const [resetPasswordValue, setResetPasswordValue] = useState('password123')

  async function loadAdmins() {
    setLoadError('')
    const { data, error } = await supabase.functions.invoke('admin-users', {
      body: { action: 'list' },
    })
    if (error) {
      setLoadError(error.message)
    } else if (data?.error) {
      setLoadError(data.error)
    } else {
      setAdmins(data.admins)
    }
  }

  useEffect(() => { loadAdmins() }, [])

  async function handleInvite(e) {
    e.preventDefault()
    setStatus('inviting')
    setMessage('')

    const { data, error } = await supabase.functions.invoke('admin-users', {
      body: { action: 'invite', ...inviteForm },
    })

    if (error) {
      setStatus('error')
      setMessage(error.message)
    } else if (data?.error) {
      setStatus('error')
      setMessage(data.error)
    } else {
      setStatus('success')
      setMessage(data.message)
      setInviteForm({ full_name: '', email: '', role: 'teacher', password: 'password123' })
      loadAdmins()
    }
  }

  async function handleReset(admin) {
    const newPassword = window.prompt(`New password for ${admin.full_name} (min 8 characters):`, resetPasswordValue)
    if (!newPassword) return
    setResetPasswordValue(newPassword)
    setResettingId(admin.id)
    setStatus('resetting')
    setMessage('')
    const { data, error } = await supabase.functions.invoke('admin-users', {
      body: { action: 'reset', email: admin.email, password: newPassword },
    })
    setResettingId(null)
    if (error) {
      setStatus('error')
      setMessage(error.message)
    } else if (data?.error) {
      setStatus('error')
      setMessage(data.error)
    } else {
      setStatus('success')
      setMessage(data.message)
    }
  }

  async function toggleActive(admin) {
    const action = admin.active ? 'deactivate' : 'reactivate'
    if (action === 'deactivate' && !window.confirm(`Deactivate ${admin.full_name}'s login? They won't be able to sign in until reactivated. Their historical records stay intact.`)) {
      return
    }
    setTogglingId(admin.id)
    setMessage('')
    const { data, error } = await supabase.functions.invoke('admin-users', {
      body: { action, user_id: admin.id },
    })
    setTogglingId(null)
    if (error) {
      setStatus('error')
      setMessage(error.message)
    } else if (data?.error) {
      setStatus('error')
      setMessage(data.error)
    } else {
      setStatus('success')
      setMessage(data.message)
      loadAdmins()
    }
  }

  return (
    <div>
      <h1 className="text-2xl mb-6">Manage Admins</h1>

      <form onSubmit={handleInvite} className="plain-card space-y-4 mb-8">
        <h2 className="text-xl">Add New Admin</h2>

        <label className="block">
          <span className="block font-bold mb-2">Full Name</span>
          <input required className="input" value={inviteForm.full_name}
            onChange={(e) => setInviteForm({ ...inviteForm, full_name: e.target.value })} />
        </label>

        <label className="block">
          <span className="block font-bold mb-2">Email</span>
          <input required type="email" className="input" value={inviteForm.email}
            onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} />
        </label>

        <label className="block">
          <span className="block font-bold mb-2">Role</span>
          <select className="input" value={inviteForm.role}
            onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}>
            <option value="teacher">Teacher</option>
            <option value="accountant">Accountant / Secretary</option>
            <option value="principal">Principal</option>
          </select>
        </label>

        <label className="block">
          <span className="block font-bold mb-2">Default Password</span>
          <input required minLength={8} className="input" value={inviteForm.password}
            onChange={(e) => setInviteForm({ ...inviteForm, password: e.target.value })} />
          <span className="block text-sm text-ink mt-1">
            Tell the new admin this password — they should change it themselves in Account Settings after logging in.
          </span>
        </label>

        <button type="submit" disabled={status === 'inviting'} className="btn-solid">
          {status === 'inviting' ? 'Creating…' : 'Create Account'}
        </button>
      </form>

      {message && (
        <p className={`font-bold mb-6 ${status === 'error' ? 'text-red-700' : 'text-violet-deep'}`}>
          {message}
        </p>
      )}

      <h2 className="text-xl mb-4">Current Admins</h2>
      {loadError && <p className="text-red-700 font-bold mb-4">Couldn't load admins: {loadError}</p>}
      {admins === null && !loadError && <p>Loading…</p>}

      <div className="space-y-3">
        {admins?.map((admin) => (
          <div key={admin.id} className="plain-card flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="font-bold">{admin.full_name}</div>
              <div className="text-sm text-ink">{admin.email}</div>
              <div className="flex items-center gap-2">
                <span className="text-sm capitalize text-violet-deep font-bold">{admin.role}</span>
                <span className={`text-xs font-bold py-0.5 px-2 rounded-full ${admin.active ? 'bg-lavender text-violet-deep' : 'bg-red-700 text-white'}`}>
                  {admin.active ? 'Active' : 'Deactivated'}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleReset(admin)}
                disabled={resettingId === admin.id}
                className="btn-outline whitespace-nowrap"
              >
                {resettingId === admin.id ? 'Working…' : 'Reset Password'}
              </button>
              <button
                onClick={() => toggleActive(admin)}
                disabled={togglingId === admin.id}
                className={admin.active ? 'btn-outline whitespace-nowrap' : 'btn-solid whitespace-nowrap'}
              >
                {togglingId === admin.id ? 'Working…' : admin.active ? 'Deactivate' : 'Reactivate'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
