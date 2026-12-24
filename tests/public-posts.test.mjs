import test from 'node:test'
import assert from 'node:assert/strict'
import process from 'node:process'
import { siteDb } from '../server/site-db.js'
import { seedEditorial } from '../server/seed-editorial.js'
import { publishedPosts } from '../server/public-posts.js'

test('summary lists omit long bodies while article and legacy API reads remain complete', async () => {
  process.env.TURSO_DATABASE_URL = ':memory:'
  delete process.env.VERCEL
  const db = await siteDb()
  try {
    await seedEditorial(db)
    const full = await publishedPosts({ limit: 100 })
    const summary = await publishedPosts({ limit: 100, summaryOnly: true })
    assert.equal(full.posts.length, 73)
    assert.deepEqual(summary.posts.map(p => p.slug), full.posts.map(p => p.slug))
    for (const post of summary.posts) {
      assert.equal(post.body, undefined)
      assert.equal(post.paragraphs, undefined)
      const original = full.posts.find(p => p.slug === post.slug)
      for (const key of ['title', 'summary', 'image', 'imageAlt', 'date', 'dateLabel', 'link', 'version']) assert.equal(post[key], original[key])
    }
    assert.ok(JSON.stringify(summary).length < JSON.stringify(full).length / 10)
    const article = await publishedPosts({ slug: full.posts[0].slug, summaryOnly: true })
    assert.equal(article.posts[0].body, full.posts[0].body)
    assert.ok(article.posts[0].paragraphs.length > 20)
  } finally { db.close() }
})
