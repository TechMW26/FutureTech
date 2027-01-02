import { Buffer } from 'node:buffer'
import process from 'node:process'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { siteDb, siteDbConfigured, takeQuota } from '../server/site-db.js'
import { getSiteSettings, updateSiteSettings } from '../server/site-settings.js'
import { handleError, HttpError, rateKey, readJson, requireSameOrigin, sendJson } from '../server/site-http.js'

import { publicPost, savePost } from '../server/posts.js'
import { trafficReport } from '../server/analytics.js'

const COOKIE = 'mwft_admin'
const SESSION_AGE = 8 * 60 * 60
const PAGE_SIZE = 30
const statuses = ['new', 'in-progress', 'closed']
const hash = value => createHash('sha256').update(value).digest('hex')

function cookie(res, token, age) {
  const secure = process.env.VERCEL ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Max-Age=${age}; Path=/api/admin; HttpOnly; SameSite=Strict${secure}`)
}

// Lead summary for the dashboard. Days follow India time (UTC+05:30).
const IST_OFFSET = 330 * 60 * 1000
const DAY = 24 * 60 * 60 * 1000

async function leadStats(db) {
  const shifted = Date.now() + IST_OFFSET
  const todayStart = Math.floor(shifted / DAY) * DAY - IST_OFFSET
  const weekStart = new Date(todayStart - 6 * DAY).toISOString()
  const chartStart = new Date(todayStart - 13 * DAY).toISOString()
  const [summary, daily] = await Promise.all([
    db.execute({
      sql: `SELECT COUNT(*) AS total,
        SUM(status = 'new') AS waiting, SUM(status = 'in-progress') AS working, SUM(status = 'closed') AS closed,
        SUM(source = 'contact') AS contact, SUM(source = 'summit') AS summit,
        SUM(created_at >= ?) AS today, SUM(created_at >= ?) AS week,
        MIN(CASE WHEN status = 'new' THEN created_at END) AS oldest_waiting
        FROM leads`,
      args: [new Date(todayStart).toISOString(), weekStart],
    }),
    db.execute({
      sql: `SELECT substr(datetime(created_at, '+330 minutes'), 1, 10) AS day, COUNT(*) AS leads
        FROM leads WHERE created_at >= ? GROUP BY day ORDER BY day`,
      args: [chartStart],
    }),
  ])
  const row = summary.rows[0] ?? {}
  const count = key => Number(row[key] ?? 0)
  const perDay = new Map(daily.rows.map(item => [item.day, Number(item.leads)]))
  const days = Array.from({ length: 14 }, (_, index) => {
    const day = new Date(todayStart + IST_OFFSET - (13 - index) * DAY).toISOString().slice(0, 10)
    return { day, leads: perDay.get(day) ?? 0 }
  })
  return {
    total: count('total'), waiting: count('waiting'), working: count('working'), closed: count('closed'),
    contact: count('contact'), summit: count('summit'), today: count('today'), week: count('week'),
    oldestWaiting: row.oldest_waiting ?? null, days,
  }
}

async function requireSession(req, db) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)mwft_admin=([a-f\d]{64})(?:;|$)/)?.[1]
  if (!token) throw new HttpError(401, 'Sign in to continue.')
  const id = hash(token)
  const { rows } = await db.execute({
    sql: 'SELECT id FROM admin_sessions WHERE id = ? AND expires > ?',
    args: [id, Math.floor(Date.now() / 1000)],
  })
  if (!rows.length) throw new HttpError(401, 'Sign in to continue.')
  return id
}

export default async function handler(req, res) {
  try {
    const method = req.method
    if (method !== 'GET' && method !== 'POST') {
      res.setHeader('Allow', 'GET, POST')
      throw new HttpError(405, 'Method not allowed.')
    }

    const password = process.env.MWFT_ADMIN_PASSWORD
    if (!siteDbConfigured() || !password || password.length < 16) {
      throw new HttpError(503, 'Admin access has not been configured.')
    }
    if (method === 'POST') requireSameOrigin(req)
    const input = method === 'POST' ? await readJson(req, 96000) : {}
    const db = await siteDb()
    const now = Math.floor(Date.now() / 1000)
    if (input.action === 'login') {
      const retry = await takeQuota(db, rateKey(req, 'admin-login', password), 900, 8)
      if (retry) {
        res.setHeader('Retry-After', String(retry))
        throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.')
      }
      if (typeof input.password !== 'string' ||
          !timingSafeEqual(Buffer.from(hash(password), 'hex'), Buffer.from(hash(input.password), 'hex'))) {
        throw new HttpError(401, 'Incorrect password.')
      }
      const token = randomBytes(32).toString('hex')
      await db.batch([
        { sql: 'DELETE FROM admin_sessions WHERE expires <= ?', args: [now] },
        { sql: 'INSERT INTO admin_sessions (id,expires) VALUES (?,?)', args: [hash(token), now + SESSION_AGE] },
      ], 'write')
      cookie(res, token, SESSION_AGE)
      return sendJson(res, 200, { ok: true })
    }

    const session = await requireSession(req, db)
    if (method === 'GET') {
      const { searchParams } = new URL(req.url, 'http://localhost')
      if (searchParams.get('section') === 'faq') {
        const rows = await db.execute({ sql: "SELECT id,attempts,expires FROM limits WHERE id IN (?,?)", args: ['faq:provider:cooldown', `faq:global:day:${new Date().toISOString().slice(0, 10)}`] })
        const cooldown = rows.rows.find(row => row.id === 'faq:provider:cooldown' && row.expires > now)
        const settings = await getSiteSettings()
        return sendJson(res, 200, { enabled: process.env.FAQ_AI_ENABLED?.trim() === 'true' && settings.faqAiEnabled !== false, keyConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()), dailyRequests: rows.rows.find(row => row.id.startsWith('faq:global:day:'))?.attempts ?? 0, dailyLimit: 30, cooldownUntil: cooldown?.expires ?? null, providerStatus: cooldown?.attempts ?? null })
      }
      if (searchParams.get('section') === 'posts') {
        const offset = Number(searchParams.get('offset') ?? 0)
        if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000) throw new HttpError(400, 'Invalid post offset.')
        const result = await db.execute({ sql: 'SELECT * FROM posts ORDER BY updated_at DESC, id DESC LIMIT 101 OFFSET ?', args: [offset] })
        const rows = result.rows.slice(0, 100)
        return sendJson(res, 200, { posts: rows.map(publicPost), more: result.rows.length > 100, nextOffset: offset + rows.length })
      }
      if (searchParams.get('section') === 'traffic') {
        const days = [7, 30, 90].includes(Number(searchParams.get('days'))) ? Number(searchParams.get('days')) : 30
        return sendJson(res, 200, await trafficReport(db, days))
      }
      if (searchParams.get('section') === 'lead-stats') return sendJson(res, 200, await leadStats(db))
      const source = searchParams.get('source')
      const status = searchParams.get('status')
      const args = []
      const conditions = []
      if (source === 'contact' || source === 'summit') { conditions.push('source = ?'); args.push(source) }
      if (statuses.includes(status)) { conditions.push('status = ?'); args.push(status) }
      const search = (searchParams.get('search') ?? '').trim().slice(0, 120)
      if (search) {
        conditions.push('(name LIKE ? OR email LIKE ? OR company LIKE ? OR message LIKE ?)')
        args.push(...Array(4).fill('%' + search + '%'))
      }
      const page = Math.min(100000, Math.max(0, Math.floor(Number(searchParams.get('page')) || 0)))
      const [leads, settings] = await Promise.all([
        db.execute({
          sql: `SELECT * FROM leads ${conditions.length ? 'WHERE ' + conditions.join(' AND ') : ''}
            ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
          args: [...args, PAGE_SIZE + 1, page * PAGE_SIZE],
        }),
        getSiteSettings(),
      ])
      return sendJson(res, 200, { leads: leads.rows.slice(0, PAGE_SIZE), more: leads.rows.length > PAGE_SIZE, settings })
    }
    if (input.action === 'faq-reset') {
      await db.execute("DELETE FROM limits WHERE id='faq:provider:cooldown'")
      return sendJson(res, 200, { ok: true })
    }
    if (input.action === 'save-post') return sendJson(res, 200, { post: await savePost(db, input) })
    if (input.action === 'logout') {
      await db.execute({ sql: 'DELETE FROM admin_sessions WHERE id = ?', args: [session] })
      cookie(res, '', 0)
      return sendJson(res, 200, { ok: true })
    }
    if (input.action === 'status' && typeof input.id === 'string' && statuses.includes(input.status)) {
      const result = await db.execute({ sql: 'UPDATE leads SET status = ? WHERE id = ?', args: [input.status, input.id] })
      if (!result.rowsAffected) throw new HttpError(404, 'Submission not found.')
      return sendJson(res, 200, { ok: true })
    }
    if (input.action === 'settings' && input.settings && typeof input.settings === 'object') {
      return sendJson(res, 200, { settings: await updateSiteSettings(db, input.settings) })
    }
    throw new HttpError(400, 'Invalid admin action.')
  } catch (error) {
    return handleError(res, error)
  }
}
