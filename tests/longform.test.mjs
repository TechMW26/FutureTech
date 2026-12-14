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
