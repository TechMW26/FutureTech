import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { siteRequest } from '../lib/siteApi.js'
import { FormSkeleton } from '../components/RouteSkeleton'
import BlogCover from '../components/BlogCover.jsx'
import { useInitialPosts } from '../seo/PostContext.js'
import { articleContent } from '../seo/articleMarkup.js'
import ArticleLayout from './ArticleLayout.js'
import './ArticlePage.css'

export default function ArticlePage() {
  const { slug } = useParams()
  const initial = useInitialPosts().find(post => post.slug === slug && typeof post.body === 'string')
  const [data, setData] = useState(initial ? { slug, post: initial } : { slug: null })
  useEffect(() => {
    const controller = new AbortController()
    siteRequest(`/api/posts?slug=${encodeURIComponent(slug)}`, undefined, { signal: controller.signal })
      .then(result => setData({ slug, post: result.posts[0] }))
      .catch(() => { if (!controller.signal.aborted && !initial) setData({ slug, error: true }) })
    return () => controller.abort()
  }, [slug, initial])
  const post = data.slug === slug ? data.post : null
  const body = post ? post.body ?? '' : null
  const content = useMemo(() => body === null ? null : articleContent(body), [body])
  const rootRef = useRef(null)

  useEffect(() => {
    if (post) document.title = `${post.title} | MW Futuretech`
  }, [post])

  useEffect(() => {
    const page = rootRef.current
    if (!page) return
    const progress = page.querySelector('.article-progress')
    const targets = Array.from(page.querySelectorAll('.article-guide a'), link => ({
      link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1))),
    }))
    const initialTarget = targets.find(({ link }) => link.hash === window.location.hash)
    initialTarget?.heading.scrollIntoView()

    let active = targets.find(({ link }) => link.hasAttribute('aria-current'))
    function update() {
      const end = page.offsetHeight - window.innerHeight
      const y = -page.getBoundingClientRect().top
      const fraction = end > 0 ? Math.min(1, Math.max(0, y / end)) : 1
      progress.style.transform = `scaleX(${fraction})`

      let current = targets[0]
      for (const target of targets) {
        if (target.heading.getBoundingClientRect().top > 121) break
        current = target
      }
      if (end > 0 && y >= end - 2) current = targets.at(-1)
      if (current === active) return
      active?.link.removeAttribute('aria-current')
      current?.link.setAttribute('aria-current', 'location')
      active = current
    }

    const observer = new ResizeObserver(update)
    observer.observe(page)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    update()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [content])

  if (post) return <ArticleLayout post={post} content={content} rootRef={rootRef} Cover={BlogCover} Link={Link} />

  return <main className="mw-article">
    <div className="article-main article-status">
      <Link className="article-back" to="/news-events#news-journal">← News &amp; Events</Link>
      {data.slug !== slug ? <FormSkeleton label="Loading story…" /> : <>
        <h1>{data.error ? 'Story unavailable' : 'Story not found'}</h1>
        <p>{data.error ? 'Please try again shortly.' : 'This story may have moved or is no longer published.'}</p>
      </>}
    </div>
  </main>
}
