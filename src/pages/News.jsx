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
    <div className="container-sk sk-section">
      <h2 className="sk-title !mt-0 mb-8 md:mb-10">News</h2>

      {error && <StateMessage type="error">Couldn't load news right now: {error}</StateMessage>}
      {!error && posts === null && <StateMessage type="loading">Loading news…</StateMessage>}
      {posts && posts.length === 0 && (
        <StateMessage type="empty">No news posted yet — check back soon.</StateMessage>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {posts?.map((post) => (
          <article key={post.id} className="sk-card !p-4 sm:!p-5 overflow-hidden">
            {post.cover_image_url && (
              <img src={post.cover_image_url} alt="" className="mb-5 w-full aspect-video object-cover rounded-2xl" />
            )}
            <p className="font-manrope font-extrabold text-[10px] uppercase tracking-[.16em] text-sk-mid mb-2 mt-0">
              {new Date(post.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <h2 className="text-[26px] leading-[1.15] mb-3">{post.title}</h2>
            <p className="text-[15px] leading-[1.8] text-sk-soft whitespace-pre-line m-0">{post.body}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
