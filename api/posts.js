import { siteDbConfigured } from '../server/site-db.js'
import { publishedPosts } from '../server/public-posts.js'
import { handleError, HttpError, sendJson } from '../server/site-http.js'
export default async function handler(req, res) {
  try {
    if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); throw new HttpError(405, 'Method not allowed.') }
    // Prevent a fallback loop if the publishing backend itself loses its DB.
    if (!siteDbConfigured() && req.headers['x-mwft-public-content']) throw new HttpError(503, 'Published content is temporarily unavailable.')
    const params = new URL(req.url, 'http://localhost').searchParams
    const data = await publishedPosts({ slug: params.get('slug'), limit: params.get('limit'), offset: params.get('offset'), summaryOnly: params.get('view') === 'summary' })
    sendJson(res, 200, data, 'public, max-age=30, s-maxage=60, stale-while-revalidate=60')
  } catch (error) { handleError(res, error) }
}
