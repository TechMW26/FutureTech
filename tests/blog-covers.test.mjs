import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, access } from 'node:fs/promises'
import sharp from 'sharp'
import covers from '../src/data/blogCovers.json' with { type: 'json' }
import { blogCover } from '../src/lib/blogCover.js'
import { metadata } from '../src/seo/metadata.js'
import { seedBlogCovers } from '../server/seed-blog-covers.js'
import { createClient } from '@libsql/client'

test('every current editorial article has a distinct real image, useful alt text and a matching social preview', async () => {
  const posts = [...JSON.parse(await readFile('content/editorial/2026-12-08.json')), ...JSON.parse(await readFile('content/editorial/2026-12-09.json'))]
  assert.equal(Object.keys(covers).length, posts.length)
  assert.equal(new Set(Object.values(covers).map(c => c.image)).size, posts.length)
  for (const post of posts) {
    const cover = covers[post.slug]
    assert.ok(cover.imageAlt.length > 35 && cover.imageAlt.length <= 200)
    assert.equal(post.image, cover.image)
    await access('public' + cover.image)
    const data = await sharp('public' + cover.image).metadata()
    assert.equal(data.width, 1200); assert.equal(data.height, 675); assert.equal(data.format, 'webp')
    const meta = metadata('/news-events/' + post.slug, [post])
    assert.equal(meta.image, 'https://www.mwfuturetech.com' + cover.image)
    assert.deepEqual(meta.schema['@graph'].find(item => item['@type'] === 'BlogPosting').image, meta.image)
  }
})
test('custom CMS covers take priority and unknown posts do not get an unrelated image', () => {
  assert.equal(blogCover({ slug: 'ai-faq-cost-control-rules-before-models', image: '/custom.webp', imageAlt: 'A custom cover', title: 'Title' }).image, '/custom.webp')
  assert.equal(blogCover({ slug: 'new-unknown-post', title: 'New title' }), null)
  assert.equal(blogCover({ slug: 'ai-faq-cost-control-rules-before-models', image: '' }).image, covers['ai-faq-cost-control-rules-before-models'].image)
})
test('image backfill changes only empty published covers once, retaining text, status and staff artwork', async () => {
  const db = createClient({ url: ':memory:' })
  const slugs = Object.keys(covers).slice(0, 3)
  try {
    await db.execute('CREATE TABLE posts(slug TEXT PRIMARY KEY,image TEXT,image_alt TEXT,title TEXT,status TEXT,published_at TEXT,updated_at TEXT,version INTEGER)')
    await db.execute('CREATE TABLE content_releases(id TEXT PRIMARY KEY,applied_at TEXT)')
    for (const [i, slug] of slugs.entries()) await db.execute({ sql: 'INSERT INTO posts VALUES (?,?,?,?,?,?,?,?)', args: [slug, i === 1 ? '/staff.webp' : '', 'Original alt', 'Staff-edited title', i === 2 ? 'archived' : 'published', '2026-12-01', '2026-12-01', 4] })
    await seedBlogCovers(db)
    let row = (await db.execute({ sql: 'SELECT * FROM posts WHERE slug=?', args: [slugs[0]] })).rows[0]
    assert.equal(row.image, covers[slugs[0]].image); assert.equal(row.title, 'Staff-edited title'); assert.equal(row.published_at, '2026-12-01'); assert.equal(row.version, 5)
    assert.equal((await db.execute({ sql: 'SELECT image FROM posts WHERE slug=?', args: [slugs[1]] })).rows[0].image, '/staff.webp')
    assert.equal((await db.execute({ sql: 'SELECT image FROM posts WHERE slug=?', args: [slugs[2]] })).rows[0].image, '')
    await db.execute({ sql: "UPDATE posts SET image='/later.webp' WHERE slug=?", args: [slugs[0]] })
    await seedBlogCovers(db)
    row = (await db.execute({ sql: 'SELECT * FROM posts WHERE slug=?', args: [slugs[0]] })).rows[0]
    assert.equal(row.image, '/later.webp'); assert.equal(row.version, 5)
  } finally { db.close() }
})
