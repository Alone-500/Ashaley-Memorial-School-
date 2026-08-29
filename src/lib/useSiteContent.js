import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

/**
 * Fetches a set of key/value pairs from `site_content` (the table the
 * principal edits through the admin panel). Pass an array of keys you need
 * on this page, e.g. useSiteContent(['hero_title', 'hero_subtitle']).
 *
 * Returns { content, loading }. `content` is an object keyed by name, e.g.
 * content.hero_title. Falls back to an empty string per key if not yet set
 * in the database, so pages never crash on missing content — they just show
 * blank until the principal fills it in.
 */
export function useSiteContent(keys) {
  const [content, setContent] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function fetchContent() {
      setLoading(true)
      const { data, error } = await supabase
        .from('site_content')
        .select('key, value')
        .in('key', keys)

      if (cancelled) return

      if (error) {
        console.error('Failed to load site content:', error.message)
        setLoading(false)
        return
      }

      const map = {}
      keys.forEach((k) => { map[k] = '' }) // default blank
      data.forEach((row) => { map[row.key] = row.value })
      setContent(map)
      setLoading(false)
    }

    fetchContent()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys.join(',')])

  return { content, loading }
}
