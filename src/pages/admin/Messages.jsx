import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

export default function Messages() {
  const [tab, setTab] = useState('inbox')
  const [inbox, setInbox] = useState(null)
  const [sent, setSent] = useState(null)
  const [staff, setStaff] = useState([])
  const [form, setForm] = useState({ recipient_id: '', body: '' })
  const [error, setError] = useState('')
  const [currentUserId, setCurrentUserId] = useState(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id))
    supabase.from('profiles').select('id, full_name').order('full_name').then(({ data }) => setStaff(data || []))
  }, [])

  function loadInbox() {
    if (!currentUserId) return
    supabase.from('messages').select('*, sender:sender_id(full_name)')
      .eq('recipient_id', currentUserId).order('sent_at', { ascending: false })
      .then(({ data }) => setInbox(data || []))
  }
  function loadSent() {
    if (!currentUserId) return
    supabase.from('messages').select('*, recipient:recipient_id(full_name)')
      .eq('sender_id', currentUserId).order('sent_at', { ascending: false })
      .then(({ data }) => setSent(data || []))
  }
  useEffect(() => { loadInbox(); loadSent() }, [currentUserId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function markRead(id) {
    await supabase.from('messages').update({ read: true }).eq('id', id)
    loadInbox()
  }

  async function handleSend(e) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.from('messages').insert({
      sender_id: currentUserId, recipient_id: form.recipient_id, body: form.body,
    })
    if (error) { setError(error.message); return }
    setForm({ recipient_id: '', body: '' })
    loadSent()
  }

  const unreadCount = inbox?.filter((m) => !m.read).length || 0

  return (
    <div>
      <h1 className="text-2xl mb-6">Messages</h1>

      <div className="flex gap-2 mb-6">
        <button onClick={() => setTab('inbox')} className={`px-4 py-2 rounded-md font-bold ${tab === 'inbox' ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'}`}>
          Inbox {unreadCount > 0 && `(${unreadCount})`}
        </button>
        <button onClick={() => setTab('sent')} className={`px-4 py-2 rounded-md font-bold ${tab === 'sent' ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'}`}>
          Sent
        </button>
        <button onClick={() => setTab('compose')} className={`px-4 py-2 rounded-md font-bold ${tab === 'compose' ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'}`}>
          Compose
        </button>
      </div>

      {tab === 'inbox' && (
        <div className="space-y-3">
          {inbox === null && <p>Loading…</p>}
          {inbox?.length === 0 && <p>No messages yet.</p>}
          {inbox?.map((m) => (
            <div key={m.id} className={`plain-card ${!m.read ? 'bg-lavender/30' : ''}`}>
              <div className="flex items-center justify-between gap-4 mb-2">
                <span className="font-bold">{m.sender?.full_name}</span>
                <span className="text-sm text-violet-deep font-bold">
                  {new Date(m.sent_at).toLocaleDateString('en-GB')}
                </span>
              </div>
              <p className="text-base mb-2 whitespace-pre-line">{m.body}</p>
              {!m.read && (
                <button onClick={() => markRead(m.id)} className="text-sm text-violet-deep underline font-bold">
                  Mark as read
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'sent' && (
        <div className="space-y-3">
          {sent === null && <p>Loading…</p>}
          {sent?.length === 0 && <p>No sent messages yet.</p>}
          {sent?.map((m) => (
            <div key={m.id} className="plain-card">
              <div className="flex items-center justify-between gap-4 mb-2">
                <span className="font-bold">To: {m.recipient?.full_name}</span>
                <span className="text-sm text-violet-deep font-bold">{new Date(m.sent_at).toLocaleDateString('en-GB')}</span>
              </div>
              <p className="text-base whitespace-pre-line">{m.body}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'compose' && (
        <form onSubmit={handleSend} className="plain-card space-y-4 max-w-md">
          <label className="block">
            <span className="block font-bold mb-2">To</span>
            <select required className="input" value={form.recipient_id} onChange={(e) => setForm({ ...form, recipient_id: e.target.value })}>
              <option value="">Select recipient…</option>
              {staff.filter((s) => s.id !== currentUserId).map((s) => (
                <option key={s.id} value={s.id}>{s.full_name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block font-bold mb-2">Message</span>
            <textarea required rows={5} className="input" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </label>
          {error && <p className="text-red-700 font-bold">{error}</p>}
          <button type="submit" className="btn-solid w-full">Send</button>
        </form>
      )}
    </div>
  )
}
