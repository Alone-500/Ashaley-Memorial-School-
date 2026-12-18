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

// Best-effort cleanup: removes a photo from the media bucket given its public URL, so replaced or
// deleted event photos don't quietly fill the 1GB storage quota. Failure is ignored on purpose.
async function removeStoredPhoto(url) {
  if (!url) return
  const marker = '/media/'
  const i = url.indexOf(marker)
  if (i === -1) return
  try {
    await supabase.storage.from('media').remove([decodeURIComponent(url.slice(i + marker.length).split('?')[0])])
  } catch { /* ignore */ }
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
            <img src={form.cover_image_url} alt="" className="block mt-2 max-w-full max-h-40 w-auto h-auto rounded-md border-2 border-violet" />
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
const EMPTY_EVENT = { title: '', description: '', event_date: '', location: '', image_url: '' }

function EventsEditor() {
  const [events, setEvents] = useState(null)
  const [form, setForm] = useState(EMPTY_EVENT)
  const [uploading, setUploading] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')

  function load() {
    supabase.from('events').select('*').order('event_date').then(({ data }) => setEvents(data || []))
  }
  useEffect(load, [])

  async function handleFormFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const url = await uploadPhoto(file)
      if (form.image_url) removeStoredPhoto(form.image_url)
      setForm((f) => ({ ...f, image_url: url }))
    } catch (err) {
      setError(`Photo upload failed: ${err.message}`)
    }
    setUploading(false)
    e.target.value = ''
  }

  function clearFormPhoto() {
    removeStoredPhoto(form.image_url)
    setForm((f) => ({ ...f, image_url: '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    // No photo = NULL, so the public site shows no image area at all
    const { error } = await supabase.from('events').insert({ ...form, image_url: form.image_url || null })
    if (error) { setError(`Couldn't add event: ${error.message}`); return }
    setForm(EMPTY_EVENT)
    load()
  }

  async function changePhoto(ev, file) {
    if (!file) return
    setBusyId(ev.id)
    setListError('')
    try {
      const url = await uploadPhoto(file)
      const { error } = await supabase.from('events').update({ image_url: url }).eq('id', ev.id)
      if (error) { removeStoredPhoto(url); throw error }
      removeStoredPhoto(ev.image_url)
      load()
    } catch (err) {
      setListError(`Couldn't update the photo: ${err.message}`)
    }
    setBusyId(null)
  }

  async function removePhoto(ev) {
    if (!window.confirm('Remove this photo from the event? The event itself stays.')) return
    setBusyId(ev.id)
    setListError('')
    const { error } = await supabase.from('events').update({ image_url: null }).eq('id', ev.id)
    if (error) setListError(`Couldn't remove the photo: ${error.message}`)
    else { removeStoredPhoto(ev.image_url); load() }
    setBusyId(null)
  }

  async function remove(ev) {
    if (!window.confirm('Delete this event? This cannot be undone.')) return
    const { error } = await supabase.from('events').delete().eq('id', ev.id)
    if (error) { setListError(`Couldn't delete the event: ${error.message}`); return }
    removeStoredPhoto(ev.image_url)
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
        <div>
          <span className="block font-bold mb-2">Photo (optional)</span>
          <p className="text-sm mb-2">
            Leave this empty and the event shows without a photo. A photo is shown whole, never cropped.
          </p>
          <input type="file" accept="image/*" onChange={handleFormFile} disabled={uploading} className="max-w-full" />
          {uploading && <p className="text-violet-deep font-bold mt-2">Uploading…</p>}
          {form.image_url && (
            <div className="mt-3">
              <img src={form.image_url} alt="Photo preview" className="block max-w-full max-h-64 w-auto h-auto rounded-xl border-2 border-violet" />
              <button type="button" onClick={clearFormPhoto} className="btn-outline mt-3 !py-2">Remove photo</button>
            </div>
          )}
        </div>
        {error && <p className="text-red-700 font-bold">{error}</p>}
        <button type="submit" disabled={uploading} className="btn-solid">Add Event</button>
      </form>

      <h2 className="text-xl mb-4">Upcoming Events</h2>
      {listError && <p className="text-red-700 font-bold mb-3">{listError}</p>}
      {events === null && <p>Loading…</p>}
      <div className="space-y-3">
        {events?.map((ev) => (
          <div key={ev.id} className="plain-card">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-bold">{ev.title}</div>
                <div className="text-sm text-violet-deep">{ev.event_date}</div>
              </div>
              <button onClick={() => remove(ev)} className="btn-outline shrink-0">Delete</button>
            </div>

            {ev.image_url && (
              <img src={ev.image_url} alt="" className="block mt-3 max-w-full max-h-40 w-auto h-auto rounded-xl border border-lavender" />
            )}

            <div className="flex flex-wrap gap-2 mt-3">
              <label className={`btn-outline !py-2 cursor-pointer ${busyId === ev.id ? 'opacity-60 pointer-events-none' : ''}`}>
                {busyId === ev.id ? 'Working…' : ev.image_url ? 'Change photo' : 'Add photo'}
                <input
                  type="file" accept="image/*" className="hidden"
                  disabled={busyId === ev.id}
                  onChange={(e) => { changePhoto(ev, e.target.files[0]); e.target.value = '' }}
                />
              </label>
              {ev.image_url && (
                <button onClick={() => removePhoto(ev)} disabled={busyId === ev.id} className="btn-outline !py-2">
                  Remove photo
                </button>
              )}
            </div>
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
            <img src={item.media_url} alt="" className="block w-full h-auto" />
            <button onClick={() => remove(item.id)} className="w-full py-2 bg-lavender text-violet-deep font-bold">
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
