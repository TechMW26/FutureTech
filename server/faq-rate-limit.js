import { Buffer } from 'node:buffer'
import process from 'node:process'
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { takeQuota } from './site-db.js'
import { rateKey } from './site-http.js'

export async function getFaqRetryAfter(req, res, secret, db) {
  const cookie = req.headers.cookie?.match(/(?:^|;\s*)mwft_faq_session=([a-f\d-]{36})\.([a-f\d]{64})(?:;|$)/)
  const sign = id => createHmac('sha256', secret).update(`faq:${id}`).digest('hex')
  const valid = cookie && timingSafeEqual(Buffer.from(cookie[2], 'hex'), Buffer.from(sign(cookie[1]), 'hex'))
  const id = valid ? cookie[1] : randomUUID()
  if (!valid) res.setHeader('Set-Cookie', `mwft_faq_session=${id}.${sign(id)}; Max-Age=86400; Path=/api/ai-search; HttpOnly; SameSite=Strict${process.env.VERCEL ? '; Secure' : ''}`)
  // Shared, atomic limits. No in-memory fallback on serverless instances.
  for (const [key, seconds, limit] of [
    [`faq:session:${id}`, 86400, 3],
    [rateKey(req, 'faq:ip', secret), 86400, 10],
    ['faq:global:minute', 60, 2],
    [`faq:global:day:${new Date().toISOString().slice(0, 10)}`, 86400, 30],
  ]) {
    const retry = await takeQuota(db, key, seconds, limit)
    if (retry) return retry
  }
  return 0
}
