import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import StateMessage from '../components/StateMessage'
import PhotoZoom from '../components/PhotoZoom'

export default function Events() {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase
      .from('events')
      .select('id, title, description, event_date, location, image_url')
      .order('event_date', { ascending: true })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setEvents(data)
      })
  }, [])

  return (
    <div className="container-sk sk-section">
      <h2 className="sk-title !mt-0 mb-8 md:mb-10">Events</h2>

      {error && <StateMessage type="error">Couldn't load events right now: {error}</StateMessage>}
      {!error && events === null && <StateMessage type="loading">Loading events…</StateMessage>}
      {events && events.length === 0 && (
        <StateMessage type="empty">No upcoming events yet — check back soon.</StateMessage>
      )}

      <div className="space-y-5">
        {events?.map((ev) => (
          <div key={ev.id} className="sk-card">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-8">
              <div className="relative sk-sweep sk-gradient-panel rounded-2xl px-4 py-4 text-center min-w-[96px] self-start">
                <div className="font-serif text-[34px] leading-none">
                  {new Date(ev.event_date).getDate()}
                </div>
                <div className="font-manrope font-bold text-[11px] uppercase tracking-[.14em] mt-2">
                  {new Date(ev.event_date).toLocaleDateString('en-GB', { month: 'short' })}
                </div>
              </div>
              <div>
                <h2 className="text-[26px] leading-[1.15] mb-1">{ev.title}</h2>
                {ev.location && <p className="font-manrope font-extrabold text-[10px] uppercase tracking-[.16em] text-sk-mid mb-2 mt-1">{ev.location}</p>}
                {ev.description && <p className="text-[15px] leading-[1.8] text-sk-soft m-0">{ev.description}</p>}
              </div>
            </div>
            {ev.image_url && <PhotoZoom src={ev.image_url} alt={ev.title} className="mt-5" />}
          </div>
        ))}
      </div>
    </div>
  )
}
