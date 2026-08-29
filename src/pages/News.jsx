import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import StateMessage from '../components/StateMessage'

export default function News() {
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase
      .from('news_posts')
      .select('id, title, body, cover_image_url, published_at')
      .order('published_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setPosts(data)
      })
  }, [])

  return (
    <div className="page-section">
      <h1 className="text-3xl mb-6">News</h1>

      {error && <StateMessage type="error">Couldn't load news right now: {error}</StateMessage>}
      {!error && posts === null && <StateMessage type="loading">Loading news…</StateMessage>}
      {posts && posts.length === 0 && (
        <StateMessage type="empty">No news posted yet — check back soon.</StateMessage>
      )}

      <div className="space-y-6">
        {posts?.map((post) => (
          <article key={post.id} className="plain-card">
            {post.cover_image_url && (
              <img src={post.cover_image_url} alt="" className="rounded-md mb-4 w-full aspect-video object-cover" />
            )}
            <h2 className="text-xl mb-1">{post.title}</h2>
            <p className="text-sm text-violet-deep font-bold mb-3">
              {new Date(post.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <p className="text-lg whitespace-pre-line">{post.body}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
