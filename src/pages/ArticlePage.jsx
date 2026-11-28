import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { siteRequest } from '../lib/siteApi.js'
import { FormSkeleton } from '../components/RouteSkeleton'
import './SitePages.css'

export default function ArticlePage() {
  const { slug } = useParams()
  const [data, setData] = useState({ slug: null })
  useEffect(() => {
    const controller = new AbortController()
    siteRequest(`/api/posts?slug=${encodeURIComponent(slug)}`, undefined, { signal: controller.signal })
      .then(result => setData({ slug, post: result.posts[0] }))
      .catch(() => { if (!controller.signal.aborted) setData({ slug, error: true }) })
    return () => controller.abort()
  }, [slug])
  const post = data.slug === slug ? data.post : null
  useEffect(() => { document.title = `${post?.title ?? 'News & Events'} | MW Futuretech` }, [post])
  return <article className="site-page">
    <Link to="/news-events">Back to News &amp; Events</Link>
    {data.slug !== slug ? <FormSkeleton label="Loading story…" /> : post ? <>
      <p className="site-page__eyebrow">{post.category} · {post.dateLabel}</p>
      <h1>{post.title}</h1><p>{post.summary}</p>
      {post.image && <img className="article-cover" src={post.image} alt={post.imageAlt} />}
      <div className="site-page__prose">{post.paragraphs.map((paragraph, i) => <p key={i} style={{ whiteSpace: 'pre-wrap' }}>{paragraph}</p>)}</div>
    </> : <><h1>{data.error ? 'Story unavailable' : 'Story not found'}</h1><p>{data.error ? 'Please try again shortly.' : 'This story may have moved or is no longer published.'}</p></>}
  </article>
}
