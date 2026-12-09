import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { siteRequest } from '../lib/siteApi.js'
import { FormSkeleton } from '../components/RouteSkeleton'
import './SitePages.css'
import BlogCover from '../components/BlogCover.jsx'
import { useInitialPosts } from '../seo/PostContext.js'
import { articleMarkup } from '../seo/articleMarkup.js'

export default function ArticlePage() {
  const { slug } = useParams()
  const initial = useInitialPosts().find(post => post.slug === slug)
  const [data, setData] = useState(initial ? { slug, post: initial } : { slug: null })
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
      <h1>{post.title}</h1><p>{post.summary}</p><p className="site-page__eyebrow">By MW Futuretech Editorial</p>
      <BlogCover post={post} className="article-cover" loading="eager" />
      <div className="site-page__prose" dangerouslySetInnerHTML={{ __html: articleMarkup(post.body) }} />
    </> : <><h1>{data.error ? 'Story unavailable' : 'Story not found'}</h1><p>{data.error ? 'Please try again shortly.' : 'This story may have moved or is no longer published.'}</p></>}
  </article>
}
