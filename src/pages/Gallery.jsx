import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import StateMessage from '../components/StateMessage'
import PhotoZoom from '../components/PhotoZoom'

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
    <div className="container-sk sk-section">
      <h2 className="sk-title !mt-0 mb-8 md:mb-10">Gallery</h2>

      {error && <StateMessage type="error">Couldn't load the gallery right now: {error}</StateMessage>}
      {!error && media === null && <StateMessage type="loading">Loading photos…</StateMessage>}
      {media && media.length === 0 && (
        <StateMessage type="empty">No photos added yet — check back soon.</StateMessage>
      )}

      {/* Columns (not a fixed grid) so every photo keeps its own proportions and is shown whole */}
      <div className="columns-2 md:columns-3 gap-3 md:gap-5">
        {media?.map((item) => (
          <figure key={item.id} className="m-0 mb-3 md:mb-5 break-inside-avoid overflow-hidden bg-white border border-[rgba(81,40,152,.1)] rounded-2xl md:rounded-3xl shadow-[0_10px_36px_rgba(81,40,152,.1)]">
            <PhotoZoom src={item.media_url} alt={item.caption || ''} hint={false} />
            {item.caption && (
              <figcaption className="text-[13px] p-3 text-sk-soft">{item.caption}</figcaption>
            )}
          </figure>
        ))}
      </div>
    </div>
  )
}
