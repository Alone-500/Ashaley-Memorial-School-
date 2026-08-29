import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import StateMessage from '../components/StateMessage'

export default function Events() {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase
      .from('events')
      .select('id, title, description, event_date, location')
      .order('event_date', { ascending: true })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setEvents(data)
      })
  }, [])

  return (
    <div className="page-section">
      <h1 className="text-3xl mb-6">Events</h1>

      {error && <StateMessage type="error">Couldn't load events right now: {error}</StateMessage>}
      {!error && events === null && <StateMessage type="loading">Loading events…</StateMessage>}
      {events && events.length === 0 && (
        <StateMessage type="empty">No upcoming events yet — check back soon.</StateMessage>
      )}

      <div className="space-y-4">
        {events?.map((ev) => (
          <div key={ev.id} className="plain-card flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="bg-violet text-white font-bold rounded-md px-4 py-3 text-center min-w-[90px]">
              <div className="text-2xl leading-none">
                {new Date(ev.event_date).getDate()}
              </div>
              <div className="text-sm uppercase">
                {new Date(ev.event_date).toLocaleDateString('en-GB', { month: 'short' })}
              </div>
            </div>
            <div>
              <h2 className="text-xl mb-1">{ev.title}</h2>
              {ev.location && <p className="text-base text-violet-deep font-bold mb-1">{ev.location}</p>}
              {ev.description && <p className="text-lg">{ev.description}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
