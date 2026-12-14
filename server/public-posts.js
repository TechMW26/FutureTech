import process from 'node:process'
import { siteDb, siteDbConfigured } from './site-db.js'
import { publicPost } from './posts.js'

// Public, published content only. The legacy custom-domain project has no DB;
// its fixed, company-owned public endpoint supplies the same editorial content.
const PUBLIC_BACKEND = 'https://mwfuturetech.vercel.app'
export async function publishedPosts({ slug, limit = 100, offset = 0, summaryOnly = false } = {}) {
  limit = Math.min(1000, Math.max(1, Number(limit) || 100))
  offset = Math.max(0, Math.min(1000000, Number(offset) || 0))
  if (!siteDbConfigured()) {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
    if (slug) params.set('slug', slug)
    if (summaryOnly && !slug) params.set('view', 'summary')
    const response = await fetch(`${PUBLIC_BACKEND}/api/posts?${params}`, { signal: AbortSignal.timeout(6000), headers: { 'x-mwft-public-content': '1' } })
    if (!response.ok) throw new Error('Published content unavailable')
    const data = await response.json()
    return { posts: Array.isArray(data.posts) ? data.posts : [], hasMore: Boolean(data.hasMore), editorialRelease: data.editorialRelease ?? null }
  }
  const db = await siteDb()
  const compact = summaryOnly && !slug
  const columns = compact ? "id,slug,title,summary,category,image,image_alt,status,published_at,created_at,updated_at,version,'' AS body" : '*'
  const { rows } = await db.execute({ sql: `SELECT ${columns} FROM posts WHERE status='published' ${slug ? 'AND slug=?' : ''} ORDER BY published_at DESC,id DESC LIMIT ? OFFSET ?`, args: [...(slug ? [String(slug).slice(0, 100)] : []), limit + 1, offset] })
  return { posts: rows.slice(0, limit).map(row => {
    const post = publicPost(row)
    if (compact) { delete post.body; delete post.paragraphs }
    return post
  }), hasMore: rows.length > limit, editorialRelease: process.env.VERCEL ? 'editorial-2026-12-08' : null }
}
