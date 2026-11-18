import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

export default function Announcements() {
  const { profile } = useAuth()
  const [announcements, setAnnouncements] = useState(null)
  const [form, setForm] = useState({ title: '', body: '', audience: 'all' })
  const [error, setError] = useState('')
  const canPost = profile?.role === 'principal' || profile?.role === 'accountant'

  function load() {
    supabase.from('announcements').select('*').order('posted_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setAnnouncements(data)
      })
  }
  useEffect(load, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('announcements').insert({ ...form, posted_by: user.id })
    if (error) { setError(error.message); return }
    setForm({ title: '', body: '', audience: 'all' })
    load()
  }

  return (
    <div>
      <h1 className="text-2xl mb-6">Announcements</h1>

      {canPost && (
        <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8">
          <h2 className="text-xl">Post Announcement</h2>
          <label className="block">
            <span className="block font-bold mb-2">Title</span>
            <input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="block">
            <span className="block font-bold mb-2">Message</span>
            <textarea required rows={4} className="input" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </label>
          <label className="block">
            <span className="block font-bold mb-2">Audience</span>
            <select className="input" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
              <option value="all">Everyone</option>
              <option value="teachers">Teachers Only</option>
              <option value="parents">Parents Only</option>
            </select>
          </label>
          {error && <p className="text-red-700 font-bold">{error}</p>}
          <button type="submit" className="btn-solid">Post</button>
        </form>
      )}

      {announcements === null && <p>Loading…</p>}
      <div className="space-y-4">
        {announcements?.map((a) => (
          <div key={a.id} className="plain-card">
            <div className="flex items-center justify-between gap-4 mb-2">
              <h3 className="text-lg font-bold">{a.title}</h3>
              <span className="text-sm bg-lavender text-violet-deep font-bold py-1 px-3 rounded-full capitalize whitespace-nowrap">
                {a.audience}
              </span>
            </div>
            <p className="text-base mb-2 whitespace-pre-line">{a.body}</p>
            <p className="text-sm text-violet-deep font-bold">
              {new Date(a.posted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
        ))}
        {announcements?.length === 0 && <p>No announcements yet.</p>}
      </div>
    </div>
  )
}
