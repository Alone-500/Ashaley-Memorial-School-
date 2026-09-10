import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import StateMessage from '../components/StateMessage'

export default function Gallery() {
  const [media, setMedia] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase
      .from('gallery_media')
      .select('id, media_url, caption')
      .order('uploaded_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setMedia(data)
      })
  }, [])

  return (
    <>
      <section className="hero-banner" style={{ backgroundImage: 'url(/school-building.jpg)' }}>
        <div className="hero-overlay" />
        <div className="hero-content">
          <span className="eyebrow-light">Gallery</span>
          <h1 className="text-3xl md:text-4xl text-white max-w-[18ch]">
            A visual tour of school life
          </h1>
        </div>
      </section>

      <div className="page-section">
        {error && <StateMessage type="error">Couldn't load the gallery right now: {error}</StateMessage>}
        {!error && media === null && <StateMessage type="loading">Loading photos…</StateMessage>}
        {media && media.length === 0 && (
          <StateMessage type="empty">No photos added yet — check back soon.</StateMessage>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {media?.map((item) => (
            <figure key={item.id} className="rounded-2xl overflow-hidden shadow-sm border border-violet/15">
              <img src={item.media_url} alt={item.caption || ''} className="w-full aspect-square object-cover" />
              {item.caption && (
                <figcaption className="text-sm p-2 text-ink">{item.caption}</figcaption>
              )}
            </figure>
          ))}
        </div>
      </div>
    </>
  )
}
