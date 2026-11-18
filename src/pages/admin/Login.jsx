import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../admin/AuthContext'

export default function Login() {
  const { session } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (session) {
    return <Navigate to={location.state?.from || '/admin'} replace />
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setSubmitting(false)
    if (error) setError('Incorrect email or password. Please try again.')
  }

  return (
    <div className="admin-skin min-h-screen flex items-center justify-center px-5 py-8">
      <div className="w-full max-w-sm">
        <Link
          to="/"
          className="inline-block mb-4 rounded-full border border-[#cdbfe8] bg-white px-5 py-2 text-sm font-bold text-violet-deep no-underline hover:bg-lavender transition-colors"
        >
          Back to website
        </Link>

        <form onSubmit={handleSubmit} className="plain-card space-y-5 !p-7">
          <div className="text-center mb-6">
            <img src="/crest.png" alt="" className="h-20 w-auto mx-auto mb-3" />
            <h1 className="text-2xl">Admin Login</h1>
            <p className="text-base text-ink">Ashaley Memorial School Complex</p>
          </div>

          <label className="block">
            <span className="block font-bold mb-2">Email</span>
            <input
              type="email" required className="input"
              value={email} onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
            />
          </label>

          <label className="block">
            <span className="block font-bold mb-2">Password</span>
            <input
              type="password" required className="input"
              value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>

          {error && <p className="text-red-700 font-bold">{error}</p>}

          <button type="submit" disabled={submitting} className="btn-solid w-full text-lg">
            {submitting ? 'Logging in…' : 'Log In'}
          </button>
        </form>
      </div>
    </div>
  )
}
