import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { scaleDownToBlob } from '../../lib/resizeImage'

const TEXT_FIELDS = [
  { key: 'hero_title', label: 'Homepage Headline' },
  { key: 'hero_subtitle', label: 'Homepage Subtext' },
  { key: 'about_history', label: 'About Page — History', multiline: true },
  { key: 'academics_overview', label: 'Academics Page — Overview', multiline: true },
  { key: 'contact_address', label: 'Contact — Address' },
  { key: 'contact_phone', label: 'Contact — Phone' },
  { key: 'contact_hours', label: 'Contact — Hours' },
]

export default function ContentEditor() {
  const [tab, setTab] = useState('text') // text | news | events | gallery

  return (
    <div>
      <h1 className="text-2xl mb-6">Website Content</h1>

      <div className="flex gap-2 mb-6 overflow-x-auto">
        {['text', 'news', 'events', 'gallery'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-md font-bold capitalize whitespace-nowrap ${
              tab === t ? 'bg-violet text-white' : 'bg-lavender text-violet-deep'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'text' && <TextFieldsEditor />}
      {tab === 'news' && <NewsEditor />}
      {tab === 'events' && <EventsEditor />}
      {tab === 'gallery' && <GalleryEditor />}
    </div>
  )
}

// ---------- Text fields (hero, about, contact, etc.) ----------
function TextFieldsEditor() {
  const [values, setValues] = useState({})
  const [savingKey, setSavingKey] = useState(null)
  const [savedKey, setSavedKey] = useState(null)

  useEffect(() => {
    supabase.from('site_content').select('key, value').then(({ data }) => {
      const map = {}
      data?.forEach((row) => { map[row.key] = row.value })
      setValues(map)
    })
  }, [])

  async function save(key) {
    setSavingKey(key)
    setSavedKey(null)
    const { error } = await supabase
      .from('site_content')
      .upsert({ key, value: values[key] || '' }, { onConflict: 'key' })
    setSavingKey(null)
    if (!error) {
      setSavedKey(key)
      setTimeout(() => setSavedKey(null), 2000)
    }
  }

  return (
    <div className="space-y-6">
      {TEXT_FIELDS.map((field) => (
        <div key={field.key} className="plain-card">
          <label className="block font-bold mb-2">{field.label}</label>
          {field.multiline ? (
            <textarea
              rows={6}
              className="input"
              value={values[field.key] || ''}
              onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
            />
          ) : (
            <input
              className="input"
              value={values[field.key] || ''}
              onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
            />
          )}
          <div className="flex items-center gap-3 mt-3">
            <button onClick={() => save(field.key)} disabled={savingKey === field.key} className="btn-solid">
              {savingKey === field.key ? 'Saving…' : 'Save'}
            </button>
            {savedKey === field.key && <span className="text-violet-deep font-bold">Saved ✓</span>}
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------- Shared photo upload helper ----------
// Scales down (preserving aspect ratio, no cropping) before upload — a phone
// photo can be 3-8MB raw; this keeps the free-tier 1GB storage quota from
// filling up fast as the gallery/news grow term over term. 1200px max edge
// is plenty sharp for web display, and JPEG compression shrinks it further.
async function uploadPhoto(file) {
  const blob = await scaleDownToBlob(file, 1200, 1200)
  const path = `${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' })
  if (error) throw error
  const { data } = supabase.storage.from('media').getPublicUrl(path)
  return data.publicUrl
}

// ---------- News ----------
function NewsEditor() {
  const [posts, setPosts] = useState(null)
  const [form, setForm] = useState({ title: '', body: '', cover_image_url: '' })
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  function load() {
    supabase.from('news_posts').select('*').order('published_at', { ascending: false })
      .then(({ data }) => setPosts(data || []))
  }
  useEffect(load, [])

  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const url = await uploadPhoto(file)
      setForm((f) => ({ ...f, cover_image_url: url }))
    } catch (err) {
      setError(`Upload failed: ${err.message}`)
    }
    setUploading(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.from('news_posts').insert(form)
    if (error) { setError(`Couldn't post: ${error.message}`); return }
    setForm({ title: '', body: '', cover_image_url: '' })
    load()
  }

  async function remove(id) {
    if (!window.confirm('Delete this news post? This cannot be undone.')) return
    await supabase.from('news_posts').delete().eq('id', id)
    load()
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8">
        <h2 className="text-xl">Add News Post</h2>
        <label className="block">
          <span className="block font-bold mb-2">Title</span>
          <input required className="input" value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        <label className="block">
          <span className="block font-bold mb-2">Body</span>
          <textarea required rows={5} className="input" value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })} />
        </label>
        <label className="block">
          <span className="block font-bold mb-2">Cover Photo (optional)</span>
          <input type="file" accept="image/*" onChange={handleFile} disabled={uploading} />
          {uploading && <p className="text-violet-deep font-bold mt-1">Uploading…</p>}
          {form.cover_image_url && (
            <img src={form.cover_image_url} alt="" className="mt-2 w-32 aspect-video object-cover rounded-md border-2 border-violet" />
          )}
        </label>
        {error && <p className="text-red-700 font-bold">{error}</p>}
        <button type="submit" className="btn-solid">Publish</button>
      </form>

      <h2 className="text-xl mb-4">Published Posts</h2>
      {posts === null && <p>Loading…</p>}
      <div className="space-y-3">
        {posts?.map((p) => (
          <div key={p.id} className="plain-card flex items-center justify-between gap-4">
            <div className="font-bold">{p.title}</div>
            <button onClick={() => remove(p.id)} className="btn-outline">Delete</button>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------- Events ----------
function EventsEditor() {
  const [events, setEvents] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', event_date: '', location: '' })
  const [error, setError] = useState('')

  function load() {
    supabase.from('events').select('*').order('event_date').then(({ data }) => setEvents(data || []))
  }
  useEffect(load, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.from('events').insert(form)
    if (error) { setError(`Couldn't add event: ${error.message}`); return }
    setForm({ title: '', description: '', event_date: '', location: '' })
    load()
  }

  async function remove(id) {
    if (!window.confirm('Delete this event? This cannot be undone.')) return
    await supabase.from('events').delete().eq('id', id)
    load()
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="plain-card space-y-4 mb-8">
        <h2 className="text-xl">Add Event</h2>
        <label className="block">
          <span className="block font-bold mb-2">Title</span>
          <input required className="input" value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        <label className="block">
          <span className="block font-bold mb-2">Date</span>
          <input required type="date" className="input" value={form.event_date}
            onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
        </label>
        <label className="block">
          <span className="block font-bold mb-2">Location</span>
          <input className="input" value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })} />
        </label>
        <label className="block">
          <span className="block font-bold mb-2">Description</span>
          <textarea rows={3} className="input" value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        {error && <p className="text-red-700 font-bold">{error}</p>}
        <button type="submit" className="btn-solid">Add Event</button>
      </form>

      <h2 className="text-xl mb-4">Upcoming Events</h2>
      {events === null && <p>Loading…</p>}
      <div className="space-y-3">
        {events?.map((ev) => (
          <div key={ev.id} className="plain-card flex items-center justify-between gap-4">
            <div>
              <div className="font-bold">{ev.title}</div>
              <div className="text-sm text-violet-deep">{ev.event_date}</div>
            </div>
            <button onClick={() => remove(ev.id)} className="btn-outline">Delete</button>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------- Gallery ----------
function GalleryEditor() {
  const [media, setMedia] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  function load() {
    supabase.from('gallery_media').select('*').order('uploaded_at', { ascending: false })
      .then(({ data }) => setMedia(data || []))
  }
  useEffect(load, [])

  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const url = await uploadPhoto(file)
      const { error } = await supabase.from('gallery_media').insert({ media_url: url })
      if (error) throw error
      load()
    } catch (err) {
      setError(`Upload failed: ${err.message}`)
    }
    setUploading(false)
    e.target.value = ''
  }

  async function remove(id) {
    if (!window.confirm('Delete this photo? This cannot be undone.')) return
    await supabase.from('gallery_media').delete().eq('id', id)
    load()
  }

  return (
    <div>
      <div className="plain-card mb-8">
        <label className="block font-bold mb-2">Upload Photo</label>
        <input type="file" accept="image/*" onChange={handleFile} disabled={uploading} />
        {uploading && <p className="text-violet-deep font-bold mt-2">Uploading…</p>}
        {error && <p className="text-red-700 font-bold mt-2">{error}</p>}
      </div>

      {media === null && <p>Loading…</p>}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {media?.map((item) => (
          <div key={item.id} className="border-2 border-violet rounded-lg overflow-hidden">
            <img src={item.media_url} alt="" className="w-full aspect-square object-cover" />
            <button onClick={() => remove(item.id)} className="w-full py-2 bg-lavender text-violet-deep font-bold">
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
