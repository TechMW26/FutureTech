import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { articleContent, articleMarkup } from '../src/seo/articleMarkup.js'
import { metadata, staticPaths, indexablePaths, withPage } from '../src/seo/metadata.js'
import searchContent from '../api/search-content.js'

test('article formatting escapes HTML and rejects executable links', () => {
  const html = articleMarkup('## <script>alert(1)</script>\n\n[bad](javascript:alert) [ok](https://example.com/?x=1&y=2)\n\n- First\n- Second')
  assert.ok(!html.includes('<script>'))
  assert.ok(!html.includes('href="javascript:'))
  assert.ok(html.includes('&lt;script&gt;'))
  assert.ok(html.includes('<ul><li>First</li>'))
  assert.ok(html.includes('href="https://example.com/?x=1&amp;y=2"'))
})

test('article guide labels and anchors match rendered headings, including repeated titles', () => {
  const content = articleContent('## [Rélease](/work)\n\n### Release\n\n## Release 2\n\n> A pull quote')
  assert.deepEqual(content.sections, [
    { id: 'section-release', label: 'Rélease' },
    { id: 'section-release-2', label: 'Release' },
    { id: 'section-release-2-2', label: 'Release 2' },
  ])
  assert.match(content.html, /<h2 id="section-release"><a href="\/work">Rélease<\/a><\/h2>/)
  assert.match(content.html, /<h3 id="section-release-2">Release<\/h3>/)
  assert.match(content.html, /<blockquote><p>A pull quote<\/p><\/blockquote>/)
  assert.equal(content.minutes, 1)
  assert.deepEqual(articleContent('Text without headings').sections, [])
})
test('every public route has a unique title and canonical; admin is not indexed', () => {
  const titles = indexablePaths.map(path => metadata(path).title)
  assert.equal(new Set(titles).size, indexablePaths.length)
  for (const path of staticPaths) assert.equal(metadata(path).canonical, 'https://www.mwfuturetech.com' + path)
  assert.match(metadata('/admin').robots, /noindex/)
  assert.match(metadata('/missing').robots, /noindex/)
})
test('director identity matches the public role and organization without invented titles', () => {
  const graph = metadata('/director/aviraj-sharma').schema['@graph']
  const person = graph.find(item => item['@type'] === 'Person' && item.name === 'Aviraj Sharma')
  assert.equal(person.jobTitle, 'Founding Director')
  assert.equal(graph.find(item => item['@type'] === 'ProfilePage').mainEntity['@id'], person['@id'])
  assert.ok(!JSON.stringify(graph).includes('Shakeel'))
})
test('HTML boot data cannot terminate the JSON script', () => {
  const result = withPage('<!--seo:start--><!--seo:end--><!--app:start--><!--app:end-->', metadata('/'), '<h1>Test</h1>', { body: '</script><script>alert(1)</script>' })
  assert.ok(result.includes('\\u003c/script\\u003e'))
  assert.ok(!result.includes('<script>alert'))
})
test('editorial batch is substantial, distinct and internally linked', async () => {
  const posts = JSON.parse(await readFile('content/editorial/2026-12-08.json', 'utf8'))
  assert.equal(posts.length, 8)
  assert.equal(new Set(posts.map(p => p.slug)).size, 8)
  for (const post of posts) { assert.ok(post.body.split(/\s+/).length >= 400); assert.ok(post.body.length <= 12000); assert.match(post.body, /\]\(\/work(?:\/|\))/) }
})
test('published article endpoint returns real 404 and safely escaped HTML from public CMS', async () => {
  const original = globalThis.fetch
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ posts: [] }) })
  const res = { headers: {}, setHeader(k,v) { this.headers[k] = v }, end(value) { this.body = value } }
  try {
    await searchContent({ method: 'GET', url: '/api/search-content?slug=absent' }, res)
    assert.equal(res.statusCode, 404)
    assert.match(res.body, /Story not found/)
    assert.match(res.body, /noindex,follow/)
  } finally { globalThis.fetch = original }
})

test('a direct article response includes the cover, guide, reading time, and compact footer', async () => {
  const post = {
    slug: 'layout-check', link: '/news-events/layout-check', category: 'News',
    title: 'A published article', summary: 'The article summary.',
    date: '2026-12-12', dateLabel: '12 December 2026',
    image: '/images/cover.webp', imageAlt: 'The article cover',
    body: 'An introduction.\n\n## The second section\n\nThe full text.',
  }
  const original = globalThis.fetch
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ posts: [post] }) })
  const res = { setHeader() {}, end(value) { this.body = value } }
  try {
    await searchContent({ method: 'GET', url: '/api/search-content?slug=layout-check' }, res)
    assert.equal(res.statusCode, 200)
    assert.match(res.body, /class="article-hero"/)
    assert.match(res.body, /alt="The article cover"/)
    assert.match(res.body, /1 min read/)
    assert.match(res.body, /href="#section-the-second-section">The second section<\/a>/)
    assert.match(res.body, /<h2 id="section-the-second-section">The second section<\/h2>/)
    assert.match(res.body, /<footer class="article-footer">/)
  } finally { globalThis.fetch = original }
})

test('release seed is idempotent and never replaces an edited or archived article', async () => {
  const { createClient } = await import('@libsql/client')
  const { seedEditorial } = await import('../server/seed-editorial.js')
  const db = createClient({ url: ':memory:' })
  try {
    await db.execute('CREATE TABLE posts(id TEXT PRIMARY KEY,slug TEXT UNIQUE,title TEXT,summary TEXT,body TEXT,category TEXT,image TEXT,image_alt TEXT,status TEXT,published_at TEXT,created_at TEXT,updated_at TEXT,version INTEGER NOT NULL DEFAULT 1)')
    await db.execute('CREATE TABLE content_releases(id TEXT PRIMARY KEY,applied_at TEXT)')
    await seedEditorial(db)
    assert.equal(Number((await db.execute('SELECT COUNT(*) AS count FROM posts')).rows[0].count), 73)
    await db.execute("UPDATE posts SET status='archived',title='Edited by staff' WHERE slug='ai-faq-cost-control-rules-before-models'")
    await seedEditorial(db)
    const row = (await db.execute("SELECT status,title FROM posts WHERE slug='ai-faq-cost-control-rules-before-models'")).rows[0]
    assert.equal(row.status, 'archived'); assert.equal(row.title, 'Edited by staff')
    assert.equal(Number((await db.execute('SELECT COUNT(*) AS count FROM content_releases')).rows[0].count), 15)
  } finally { db.close() }
})


test('daily editorial releases have unique slugs, useful length and working internal targets', async () => {
  const first = JSON.parse(await readFile('content/editorial/2026-12-08.json', 'utf8'))
  const today = JSON.parse(await readFile('content/editorial/2026-12-09.json', 'utf8'))
  assert.equal(today.length, 8)
  const all = [...first, ...today]
  assert.equal(new Set(all.map(post => post.slug)).size, all.length)
  for (const post of today) {
    assert.ok(post.body.split(/\s+/).length >= 400)
    assert.ok(post.body.length <= 12000)
    assert.match(post.body, /\]\(https:\/\//)
    for (const link of post.body.matchAll(/\]\((\/[^)]+)\)/g)) assert.ok(staticPaths.includes(link[1]), `Missing internal target: ${link[1]}`)
    assert.ok(articleMarkup(post.body).includes('<h2>'))
  }
})

test('secondary profiles are crawlable but excluded from search promotion', async () => {
  const meta = metadata('/director/shakeel-jamadar')
  assert.match(meta.robots, /noindex,follow,nosnippet,noimageindex/)
  assert.ok(!JSON.stringify(meta.schema['@graph']).includes('Shakeel'))
  assert.ok(!meta.schema['@graph'].some(item => item['@type'] === 'ProfilePage'))
  assert.ok(!indexablePaths.includes('/director/shakeel-jamadar'))
  assert.ok(indexablePaths.includes('/director/aviraj-sharma'))
  const { knownFaqAnswer } = await import('../src/data/faq.js')
  assert.match(knownFaqAnswer('Who is the director?'), /Aviraj Sharma/)
  assert.ok(!knownFaqAnswer('Tell me about Shakeel Jamadar').includes('Shakeel'))
  const config = JSON.parse(await readFile('vercel.json', 'utf8'))
  assert.ok(config.headers.some(rule => rule.source === '/director/shakeel-jamadar' && rule.headers.some(header => header.key === 'X-Robots-Tag' && header.value.includes('noindex'))))
})

test('all secondary director profiles retain noindex and are absent from discovery', () => {
  for (const slug of ['shakeel-jamadar', 'sameer-sagar', 'shakti-sagar']) {
    const path = `/director/${slug}`
    assert.ok(staticPaths.includes(path))
    assert.ok(!indexablePaths.includes(path))
    const meta = metadata(path)
    assert.equal(meta.title, 'Leadership profile | Futuretech')
    assert.match(meta.robots, /noindex,follow,nosnippet,noimageindex/)
    assert.deepEqual(meta.schema['@graph'].filter(item => item['@type'] === 'Person').map(item => item.name), ['Aviraj Sharma'])
  }
})
