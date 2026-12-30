import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { metadata } from './metadata.js'
import { COMPANY } from '../data/company.js'
import { useInitialPosts } from './PostContext.js'
export default function Seo() {
  const { pathname } = useLocation()
  const posts = useInitialPosts()
  useEffect(() => {
    let active = true
    async function update() {
      let available = posts
      if (pathname.startsWith('/news-events/') && !posts.some(p => p.link === pathname)) {
        try { const result = await fetch(`/api/posts?slug=${encodeURIComponent(pathname.split('/').pop())}`); available = (await result.json()).posts ?? [] } catch { /* Keep safe missing-page metadata until content loads. */ }
      }
      if (!active) return
      const meta = metadata(pathname, available)
      document.title = meta.title
      const set = (selector, attribute, value, tag, attributes) => {
        let element = document.head.querySelector(selector)
        if (!element) { element = document.createElement(tag); for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value); document.head.appendChild(element) }
        element.setAttribute(attribute, value)
      }
      for (const [name, value] of Object.entries({ description: meta.description, robots: meta.robots, 'twitter:card': 'summary_large_image' })) set(`meta[name="${name}"]`, 'content', value, 'meta', { name })
      for (const [property, value] of Object.entries({ 'og:site_name': COMPANY.name, 'og:title': meta.title, 'og:description': meta.description, 'og:url': meta.canonical, 'og:type': meta.type, 'og:image': meta.image })) set(`meta[property="${property}"]`, 'content', value, 'meta', { property })
      set('link[rel="canonical"]', 'href', meta.canonical, 'link', { rel: 'canonical' })
      let schema = document.getElementById('site-schema')
      if (!schema) { schema = document.createElement('script'); schema.id = 'site-schema'; schema.type = 'application/ld+json'; document.head.appendChild(schema) }
      schema.textContent = JSON.stringify(meta.schema)
    }
    update()
    return () => { active = false }
  }, [pathname, posts])
  return null
}
