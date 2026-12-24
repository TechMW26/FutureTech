import process from 'node:process'
import { createHmac } from 'node:crypto'
import { siteDb, siteDbConfigured, takeQuota } from '../server/site-db.js'
import { handleError, HttpError, rateKey, readJson, requireSameOrigin, sendJson } from '../server/site-http.js'

const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i
export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); throw new HttpError(405, 'Method not allowed.') }
    requireSameOrigin(req)
    if (!siteDbConfigured() || req.headers.dnt === '1' || req.headers['sec-gpc'] === '1' || /bot|spider|crawler|headless/i.test(req.headers['user-agent'] ?? '')) return sendJson(res, 202, { accepted: true })
    const body = await readJson(req)
    if (!uuid.test(body.id) || !uuid.test(body.session) || typeof body.path !== 'string' || !/^\/[a-z\d/_-]*$/i.test(body.path) || body.path.length > 200 || body.path.startsWith('/admin')) throw new HttpError(400, 'Invalid page visit.')
    const db = await siteDb(), secret = process.env.TURSO_AUTH_TOKEN ?? 'local-analytics'
    const retry = await takeQuota(db, rateKey(req, 'traffic', secret), 60, 30)
    if (retry) return sendJson(res, 202, { accepted: true })
    const geo = key => {
      if (!process.env.VERCEL) return ''
      try { return decodeURIComponent(String(req.headers[`x-vercel-ip-${key}`] ?? '')).slice(0, 100) } catch { return '' }
    }
    const number = (key, max) => {
      const value = geo(key)
      return value && Number.isFinite(Number(value)) && Math.abs(Number(value)) <= max ? Math.round(Number(value) * 10) / 10 : null
    }
    const country = geo('country')
    const ua = req.headers['user-agent'] ?? ''
    let referrer = ''
    try { referrer = new URL(body.referrer).hostname.slice(0, 200) } catch { /* Direct navigation */ }
    await db.execute({
      sql: `INSERT INTO traffic_events(id,day,visitor,path,country,region,city,latitude,longitude,referrer,device)
        VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`,
      args: [body.id, new Date().toISOString().slice(0, 10), createHmac('sha256', secret).update(body.session).digest('hex'), body.path,
        /^[A-Z]{2}$/.test(country) ? country : 'Unknown', geo('country-region'), geo('city'), number('latitude', 90), number('longitude', 180), referrer,
        /tablet|ipad/i.test(ua) ? 'Tablet' : /mobile|android|iphone/i.test(ua) ? 'Mobile' : 'Desktop'],
    })
    // Keep a rolling 90 days. No raw IP, query strings or precise browser location stored.
    await db.execute({ sql: 'DELETE FROM traffic_events WHERE day < ?', args: [new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10)] })
    sendJson(res, 202, { accepted: true })
  } catch (error) { handleError(res, error) }
}
