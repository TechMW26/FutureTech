import { siteDb, siteDbConfigured } from '../server/site-db.js'
import { publicPost } from '../server/posts.js'
import { handleError, HttpError, sendJson } from '../server/site-http.js'

export default async function handler(req, res) {
  try {
    if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); throw new HttpError(405, 'Method not allowed.') }
    if (!siteDbConfigured()) return sendJson(res, 200, { posts: [] })
    const db = await siteDb()
    const slug = new URL(req.url, 'http://localhost').searchParams.get('slug')
    const { rows } = await db.execute({
      sql: `SELECT * FROM posts WHERE status='published' ${slug ? 'AND slug=?' : ''} ORDER BY published_at DESC, id DESC LIMIT 100`,
      args: slug ? [slug.slice(0, 100)] : [],
    })
    sendJson(res, 200, { posts: rows.map(publicPost) })
  } catch (error) { handleError(res, error) }
}
