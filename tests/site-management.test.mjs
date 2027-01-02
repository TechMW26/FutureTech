import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'

const folder = await mkdtemp(`${tmpdir()}/mwft-api-`)
process.env.TURSO_DATABASE_URL = `file:${folder}/site.db`
process.env.MWFT_ADMIN_PASSWORD = randomUUID()
process.env.GEMINI_API_KEY = 'test-provider-secret'
process.env.FAQ_AI_ENABLED = 'true'
delete process.env.VERCEL
const { siteDb } = await import('../server/site-db.js')
const { default: admin } = await import('../api/publishing-admin.js')
const { default: posts } = await import('../api/posts.js')
const { default: traffic } = await import('../api/publishing-traffic.js')
const { default: enquiries } = await import('../api/publishing-enquiries.js')
const { default: faq } = await import('../api/ai-search.js')
const { FAQ_PROMPTS } = await import('../src/data/faq.js')
const db = await siteDb()

async function call(handler, { method = 'POST', url = '/', body = {}, cookie = '', ip = '127.0.0.1', headers = {} } = {}) {
  const req = { method, url, body, headers: { host: 'localhost', origin: 'http://localhost', 'content-type': 'application/json', cookie, ...headers }, socket: { remoteAddress: ip } }
  const output = { headers: {} }
  const res = { setHeader(k, v) { output.headers[k.toLowerCase()] = v }, end(value) { output.status = this.statusCode; output.body = JSON.parse(value) } }
  await handler(req, res)
  return output
}
let cookie, post
const originalFetch = global.fetch
try {
  await test('admin authentication protects data, publishing and traffic', async () => {
    assert.equal((await call(admin, { method: 'GET' })).status, 401)
    assert.equal((await call(admin, { body: { action: 'save-post', post: {} } })).status, 401)
    assert.equal((await call(admin, { method: 'GET', url: '/?section=traffic' })).status, 401)
    assert.equal((await call(admin, { body: { action: 'login', password: 'incorrect' } })).status, 401)
    const login = await call(admin, { body: { action: 'login', password: process.env.MWFT_ADMIN_PASSWORD } })
    assert.equal(login.status, 200)
    cookie = login.headers['set-cookie'].split(';')[0]
    assert.match(login.headers['set-cookie'], /HttpOnly; SameSite=Strict/)
    assert.equal((await call(admin, { cookie, headers: { origin: 'https://evil.example' }, body: { action: 'logout' } })).status, 403)
  })
  await test('contact and summit submissions persist, deduplicate, filter and update status', async () => {
    const id = randomUUID()
    const body = { requestId: id, source: 'contact', name: 'QA Contact', email: 'qa@example.com', message: 'Test message' }
    assert.equal((await call(enquiries, { body })).status, 201)
    await call(enquiries, { body })
    assert.equal((await call(enquiries, { body: { requestId: randomUUID(), source: 'summit', name: 'QA Summit', company: 'Test company', phone: '+91 9876543210', interest: 'Algae Tree' } })).status, 201)
    const inbox = await call(admin, { cookie, method: 'GET' })
    assert.equal(inbox.body.leads.length, 2)
    assert.equal((await call(admin, { cookie, method: 'GET', url: '/?source=summit' })).body.leads.length, 1)
    assert.equal((await call(admin, { cookie, method: 'GET', url: '/?search=QA%20Contact' })).body.leads.length, 1)
    assert.equal((await call(admin, { cookie, body: { action: 'status', id, status: 'closed' } })).status, 200)
    assert.equal((await call(admin, { cookie, method: 'GET', url: '/?status=closed' })).body.leads.length, 1)
  })
  await test('drafts stay private, publish reaches public feed, conflicts reject and archive restores', async () => {
    const input = { title: 'A real update', slug: 'a-real-update', summary: 'Test summary', body: 'Paragraph one.\n\nParagraph two.', category: 'News', status: 'draft', image: '', imageAlt: '' }
    const saved = await call(admin, { cookie, body: { action: 'save-post', post: input } })
    assert.equal(saved.status, 200); post = saved.body.post
    assert.equal((await call(posts, { method: 'GET' })).body.posts.length, 0)
    const shortPublish = await call(admin, { cookie, body: { action: 'save-post', id: post.id, version: post.version, post: { ...post, status: 'published' } } })
    assert.equal(shortPublish.status, 400)
    post.body += ' ' + 'fixture '.repeat(2200)
    const publish = await call(admin, { cookie, body: { action: 'save-post', id: post.id, version: post.version, post: { ...post, status: 'published' } } })
    assert.equal(publish.status, 200)
    const stale = await call(admin, { cookie, body: { action: 'save-post', id: post.id, version: post.version, post } })
    assert.equal(stale.status, 409)
    post = publish.body.post
    const publicResult = await call(posts, { method: 'GET', url: '/?slug=a-real-update' })
    assert.equal(publicResult.body.posts[0].paragraphs.length, 2)
    assert.equal((await call(admin, { cookie, body: { action: 'save-post', post: input } })).status, 409)
    assert.equal((await call(admin, { cookie, body: { action: 'save-post', post: { ...input, slug: 'unsafe', image: 'javascript:alert(1)', imageAlt: 'unsafe' } } })).status, 400)
    const archived = await call(admin, { cookie, body: { action: 'save-post', id: post.id, version: post.version, post: { ...post, status: 'archived' } } })
    assert.equal(archived.status, 200)
    assert.equal((await call(posts, { method: 'GET' })).body.posts.length, 0)
    const restored = await call(admin, { cookie, body: { action: 'save-post', id: post.id, version: archived.body.post.version, post: { ...post, status: 'published' } } })
    assert.equal(restored.status, 200)
  })
  await test('analytics deduplicates visits, groups data and excludes opt-outs/admin/bots', async () => {
    const body = { id: randomUUID(), session: randomUUID(), path: '/work', referrer: 'https://example.com/?private=value' }
    await call(traffic, { body }); await call(traffic, { body })
    await call(traffic, { body: { ...body, id: randomUUID(), path: '/contact' } })
    await call(traffic, { body: { ...body, id: randomUUID() }, headers: { dnt: '1' } })
    await call(traffic, { body: { ...body, id: randomUUID() }, headers: { 'sec-gpc': '1' } })
    await call(traffic, { body: { ...body, id: randomUUID() }, headers: { 'user-agent': 'Googlebot' } })
    assert.equal((await call(traffic, { body: { ...body, id: randomUUID(), path: '/admin' } })).status, 400)
    const report = await call(admin, { cookie, method: 'GET', url: '/?section=traffic&days=7' })
    assert.equal(report.body.totals.views, 2); assert.equal(report.body.totals.sessions, 1)
    assert.equal(report.body.referrers[0].referrer, 'example.com')
    assert.equal(report.body.geography[0].country, 'Unknown')
  })
  await test('all presets, off-topic and non-manual questions make zero AI calls', async () => {
    global.fetch = () => { throw Error('Unexpected provider call') }
    for (const query of FAQ_PROMPTS) assert.equal((await call(faq, { body: { query, manual: true } })).body.source, 'site')
    assert.equal((await call(faq, { body: { query: 'What is the weather?', manual: true } })).body.source, 'site')
    assert.equal((await call(faq, { body: { query: 'Is MW Futuretech SOC2 certified?' } })).body.source, 'site')
    assert.equal((await call(faq, { headers: { origin: 'https://evil.example' }, body: { query: 'Hello' } })).status, 403)
  })
  await test('custom Gemini answers cache and shared session limits enforce a hard stop', async () => {
    let calls = 0, sessionCookie = ''
    global.fetch = async (url, options) => {
      assert.match(url, /^https:\/\/generativelanguage.googleapis.com\/v1beta\/models\/gemini-3.5-flash-lite:generateContent$/)
      assert.equal(options.headers['x-goog-api-key'], process.env.GEMINI_API_KEY)
      assert.equal(JSON.parse(options.body).generationConfig.maxOutputTokens, 220)
      assert.equal(JSON.parse(options.body).generationConfig.thinkingConfig.thinkingLevel, 'minimal')
      calls++; return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Please contact the team for certification details. [Contact](/contact)' }] } }] }) }
    }
    for (let i = 0; i < 3; i++) {
      await db.execute("DELETE FROM limits WHERE id='faq:global:minute'")
      const response = await call(faq, { cookie: sessionCookie, body: { query: `Is MW Futuretech SOC${i} certified?`, manual: true } })
      assert.equal(response.body.source, 'ai')
      sessionCookie ||= response.headers['set-cookie'].split(';')[0]
    }
    const cached = await call(faq, { body: { query: 'Is MW Futuretech SOC0 certified?', manual: true } })
    assert.equal(cached.body.source, 'cached'); assert.equal(calls, 3)
    const limited = await call(faq, { cookie: sessionCookie, body: { query: 'Is MW Futuretech SOC4 certified?', manual: true } })
    assert.equal(limited.status, 429); assert.equal(calls, 3)
    await db.execute("UPDATE limits SET attempts=30 WHERE id LIKE 'faq:global:day:%'")
    const globalLimit = await call(faq, { ip: '127.0.0.2', body: { query: 'Is MW Futuretech SOC5 certified?', manual: true } })
    assert.equal(globalLimit.status, 429); assert.equal(calls, 3)
  })
  await test('provider failure never retries and opens a shared cooldown', async () => {
    await db.execute('DELETE FROM limits')
    let calls = 0
    global.fetch = async () => { calls++; return { ok: false, status: 429 } }
    assert.equal((await call(faq, { body: { query: 'Is MW Futuretech SOC6 certified?', manual: true } })).body.source, 'site')
    assert.equal((await call(faq, { body: { query: 'Is MW Futuretech SOC7 certified?', manual: true } })).body.source, 'site')
    assert.equal(calls, 1)
    process.env.FAQ_AI_ENABLED = 'false'
    assert.equal((await call(faq, { body: { query: 'Is MW Futuretech SOC8 certified?', manual: true } })).body.source, 'site')
  })
  await test('admin can pause custom AI and inspect costs without exposing secrets', async () => {
    const { defaultSiteSettings } = await import('../src/data/siteSettings.js')
    const settings = { ...defaultSiteSettings, faqAiEnabled: false }
    assert.equal((await call(admin, { cookie, body: { action: 'settings', settings } })).status, 200)
    process.env.FAQ_AI_ENABLED = 'true'
    global.fetch = () => { throw Error('Paused AI must not be called') }
    assert.equal((await call(faq, { body: { query: 'Is MW Futuretech SOC9 certified?', manual: true } })).body.source, 'site')
    const usage = await call(admin, { cookie, method: 'GET', url: '/?section=faq' })
    assert.equal(usage.body.enabled, false)
    assert(!JSON.stringify(usage.body).includes(process.env.GEMINI_API_KEY))
    assert.equal((await call(admin, { cookie, body: { action: 'faq-reset' } })).status, 200)
  })
  await test('admin post continuation reaches tied-date drafts and archives beyond the first hundred without exposing them publicly', async () => {
    const now = '2027-01-02T00:00:00Z'
    await db.batch(Array.from({ length: 105 }, (_, index) => ({
      sql: 'INSERT INTO posts(id,slug,title,summary,body,category,image,image_alt,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      args: ['page-' + index, 'page-' + index, 'Private fixture ' + index, 'Summary', 'Draft body', 'News', '', '', index % 2 ? 'draft' : 'archived', now, now],
    })), 'write')
    const first = await call(admin, { cookie, method: 'GET', url: '/?section=posts' })
    const second = await call(admin, { cookie, method: 'GET', url: '/?section=posts&offset=' + first.body.nextOffset })
    assert.equal(first.body.posts.length, 100); assert.equal(first.body.more, true)
    assert.equal(second.body.posts.length, 6); assert.equal(second.body.more, false)
    assert.equal(new Set([...first.body.posts, ...second.body.posts].map(p => p.id)).size, 106)
    assert.match(second.headers['cache-control'], /no-store/)
    assert.equal((await call(admin, { method: 'GET', url: '/?section=posts&offset=100' })).status, 401)
    assert.equal((await call(admin, { cookie, method: 'GET', url: '/?section=posts&offset=NaN' })).status, 400)
    assert.equal((await call(posts, { method: 'GET', url: '/?limit=100' })).body.posts.length, 1)
  })
  await test('logout revokes the server-side admin session', async () => {
    assert.equal((await call(admin, { cookie, body: { action: 'logout' } })).status, 200)
    assert.equal((await call(admin, { cookie, method: 'GET' })).status, 401)
  })
} finally { global.fetch = originalFetch; db.close(); await rm(folder, { recursive: true, force: true }) }
