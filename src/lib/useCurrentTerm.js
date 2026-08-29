import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

/**
 * Returns { academicYear, term, loading } — the school's current term setting,
 * used to pre-fill term/year pickers across screens so people don't have to
 * retype it everywhere (and risk a typo splitting data into two buckets).
 * Screens should still let the user override this for a specific case.
 */
export function useCurrentTerm() {
  const [academicYear, setAcademicYear] = useState('')
  const [term, setTerm] = useState('Term 1')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('current_term_setting').select('academic_year, term').eq('id', 1).maybeSingle()
      .then(({ data }) => {
        if (data) {
          setAcademicYear(data.academic_year)
          setTerm(data.term)
        }
        setLoading(false)
      })
  }, [])

  return { academicYear, term, loading }
}
