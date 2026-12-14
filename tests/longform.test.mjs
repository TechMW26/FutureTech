import test from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@libsql/client'
import { seedLongform } from '../server/seed-longform.js'
import { articleContent } from '../src/seo/articleMarkup.js'
import revised from '../content/editorial/longform-2026-12-14.json' with { type: 'json' }
import originals from '../content/editorial/2026-12-14.json' with { type: 'json' }

test('reviewed longform is genuinely ten minutes without estimate inflation', () => {
  for (const post of revised) {
    assert.ok(post.body.split(/\s+/).length >= 2200)
    assert.ok(post.body.length <= 60000)
    assert.ok(articleContent(post.body).minutes >= 10)
    assert.ok(post.body.startsWith(originals.find(p => p.slug === post.slug).body))
  }
})
test('longform revision is idempotent and preserves edited, archived and publication fields', async () => {
  for (const state of ['original','edited','archived']) {
    const db = createClient({ url: ':memory:' })
    try {
      await db.execute('CREATE TABLE posts(slug TEXT PRIMARY KEY,body TEXT,status TEXT,updated_at TEXT,version INTEGER,published_at TEXT,title TEXT)')
      await db.execute('CREATE TABLE content_releases(id TEXT PRIMARY KEY,applied_at TEXT)')
      const base = originals[0]
      await db.execute({sql:'INSERT INTO posts VALUES (?,?,?,?,?,?,?)',args:[base.slug,state==='edited'?'Staff changes':base.body,state==='archived'?'archived':'published','old',5,'original-date',base.title]})
      await seedLongform(db)
      await seedLongform(db)
      const row=(await db.execute('SELECT * FROM posts')).rows[0]
      assert.equal(row.published_at,'original-date')
      assert.equal(row.title,base.title)
      assert.equal(Number(row.version),state==='original'?6:5)
      assert.equal(row.body,state==='original'?revised[0].body:state==='edited'?'Staff changes':base.body)
    } finally {db.close()}
  }
})

test('the complete published catalog has reviewed substantive longform without repeated filler', async () => {
  const { default: catalog } = await import('../content/editorial/longform-catalog-2026-12-14.json', { with: { type: 'json' } })
  const { articleWordCount } = await import('../src/seo/articleMarkup.js')
  assert.equal(catalog.length, 24)
  const all = [...revised, ...catalog]
  assert.equal(new Set(all.map(p => p.slug)).size, 25)
  const paragraphs = new Map()
  for (const post of all) {
    assert.ok(post.body.split(/\s+/).length >= 2200, post.slug)
    assert.ok(articleWordCount(post.body) >= 2200, post.slug)
    assert.ok(post.body.length <= 60000, post.slug)
    assert.ok(articleContent(post.body).minutes >= 10, post.slug)
    assert.ok(articleContent(post.body).sections.length >= 10, post.slug)
    if (post.expectedBody) assert.ok(post.body.startsWith(post.expectedBody + '\n\n'), post.slug)
    const extension = post.expectedBody ? post.body.slice(post.expectedBody.length) : post.body
    for (const paragraph of extension.split(/\n\s*\n/).filter(p => p.length > 160)) {
      const key = paragraph.toLowerCase().replace(/[^a-z0-9]/g, '')
      assert.ok(!paragraphs.has(key), `Repeated paragraph in ${post.slug} and ${paragraphs.get(key)}`)
      paragraphs.set(key, post.slug)
    }
  }
})

test('catalog migration is atomic, idempotent and preserves publication metadata', async () => {
  const { default: catalog } = await import('../content/editorial/longform-catalog-2026-12-14.json', { with: { type: 'json' } })
  const { seedLongformCatalog } = await import('../server/seed-longform-catalog.js')
  for (const state of ['original', 'edited', 'archived', 'missing', 'already-revised']) {
    const db = createClient({ url: ':memory:' })
    try {
      await db.execute('CREATE TABLE posts(slug TEXT PRIMARY KEY,body TEXT,status TEXT,updated_at TEXT,version INTEGER,published_at TEXT,title TEXT,image TEXT)')
      await db.execute('CREATE TABLE content_releases(id TEXT PRIMARY KEY,applied_at TEXT)')
      const last = catalog.at(-1)
      for (const post of catalog) {
        if (post === last && state === 'missing') continue
        await db.execute({ sql: 'INSERT INTO posts VALUES (?,?,?,?,?,?,?,?)', args: [post.slug,
          post === last && state === 'edited' ? 'Staff revision' : state === 'already-revised' ? post.body : post.expectedBody,
          post === last && state === 'archived' ? 'archived' : 'published', 'old', 7, 'original-date', post.title, '/original-cover.webp'] })
      }
      if (['edited', 'archived', 'missing'].includes(state)) {
        await assert.rejects(seedLongformCatalog(db), /Longform catalog conflict/)
        assert.equal((await db.execute('SELECT * FROM content_releases')).rows.length, 0)
        // Conflict is at the end: even preceding records must remain unchanged.
        const first = (await db.execute({ sql: 'SELECT * FROM posts WHERE slug=?', args: [catalog[0].slug] })).rows[0]
        assert.equal(first.body, catalog[0].expectedBody)
        assert.equal(Number(first.version), 7)
      } else {
        await seedLongformCatalog(db)
        await seedLongformCatalog(db)
        const rows = (await db.execute('SELECT * FROM posts')).rows
        assert.equal(rows.length, 24)
        for (const row of rows) {
          const post = catalog.find(p => p.slug === row.slug)
          assert.equal(row.body, post.body)
          assert.equal(row.title, post.title)
          assert.equal(row.published_at, 'original-date')
          assert.equal(row.image, '/original-cover.webp')
          assert.equal(Number(row.version), state === 'original' ? 8 : 7)
        }
        assert.equal((await db.execute('SELECT * FROM content_releases')).rows.length, 1)
      }
    } finally { db.close() }
  }
})
