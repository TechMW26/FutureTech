import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useInitialPosts } from '../seo/PostContext.js'
import { siteRequest } from '../lib/siteApi.js'
import './SitePages.css'
import BlogCover from '../components/BlogCover.jsx'
export default function InsightsPage() {
  const initial = useInitialPosts()
  const [posts, setPosts] = useState(initial)
  const [hasMore, setHasMore] = useState(initial.length >= 100)
  const [loadingMore, setLoadingMore] = useState(false)
  const [state, setState] = useState(initial.length ? 'ready' : 'loading')
  useEffect(() => {
    const controller = new AbortController()
    siteRequest('/api/posts?view=summary', undefined, { signal: controller.signal }).then(data => { setPosts(data.posts); setHasMore(Boolean(data.hasMore)); setState('ready') }).catch(() => { if (!controller.signal.aborted) setState('error') })
    return () => controller.abort()
  }, [])
  const loadMore = async () => {
    setLoadingMore(true)
    try { const data = await siteRequest(`/api/posts?view=summary&offset=${posts.length}`); setPosts(current => [...current, ...data.posts]); setHasMore(Boolean(data.hasMore)) }
    catch { setState('error') }
    finally { setLoadingMore(false) }
  }
  return <section className="site-page"><p className="site-page__eyebrow">MW Futuretech Editorial</p><h1>Ideas worth building on.</h1><p>Practical notes on software, AI and connected products. Read the reasoning, check the sources and explore the work behind the ideas.</p>
    <p><a href="/feed.xml">Subscribe through RSS</a> · <Link to="/services">Explore our services</Link></p>
    {state === 'loading' && <p role="status">Loading the latest articles…</p>}{state === 'error' && <p role="alert">The journal is temporarily unavailable. Please try again shortly.</p>}
    <ul className="site-page__cards site-page__section">{posts.map(post => <li key={post.slug}><Link to={post.link} aria-label={`Read ${post.title}`} tabIndex={-1}><BlogCover post={post} className="journal-card-cover" /></Link><p className="site-page__eyebrow">{post.dateLabel}</p><h2><Link to={post.link}>{post.title}</Link></h2><p>{post.summary}</p></li>)}</ul>
    {hasMore && <button className="site-button" disabled={loadingMore} onClick={loadMore}>{loadingMore ? 'Loading…' : 'Read older articles'}</button>}
    {state === 'ready' && !posts.length && <p>New editorial notes will appear here when they are published.</p>}
  </section>
}
