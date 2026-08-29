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
    <div className="page-section">
      <h1 className="text-3xl mb-6">Gallery</h1>

      {error && <StateMessage type="error">Couldn't load the gallery right now: {error}</StateMessage>}
      {!error && media === null && <StateMessage type="loading">Loading photos…</StateMessage>}
      {media && media.length === 0 && (
        <StateMessage type="empty">No photos added yet — check back soon.</StateMessage>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {media?.map((item) => (
          <figure key={item.id} className="border-2 border-violet rounded-lg overflow-hidden">
            <img src={item.media_url} alt={item.caption || ''} className="w-full aspect-square object-cover" />
            {item.caption && (
              <figcaption className="text-sm p-2 text-ink">{item.caption}</figcaption>
            )}
          </figure>
        ))}
      </div>
    </div>
  )
}
