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
    <div className="container-sk sk-section">
      <h1 className="sk-title !mt-0 mb-8 md:mb-10">Gallery</h1>

      {error && <StateMessage type="error">Couldn't load the gallery right now: {error}</StateMessage>}
      {!error && media === null && <StateMessage type="loading">Loading photos…</StateMessage>}
      {media && media.length === 0 && (
        <StateMessage type="empty">No photos added yet — check back soon.</StateMessage>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-5">
        {media?.map((item) => (
          <figure key={item.id} className="group m-0 overflow-hidden bg-white border border-[rgba(74,37,105,.1)] rounded-2xl md:rounded-3xl shadow-[0_10px_36px_rgba(74,37,105,.1)]">
            <img src={item.media_url} alt={item.caption || ''} className="w-full aspect-square object-cover transition-transform duration-700 group-hover:scale-105" />
            {item.caption && (
              <figcaption className="text-[13px] p-3 text-sk-soft">{item.caption}</figcaption>
            )}
          </figure>
        ))}
      </div>
    </div>
  )
}
