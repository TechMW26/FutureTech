import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createClient } from '@libsql/client'
import sharp from 'sharp'
import batch from '../content/editorial/2026-12-15.json' with { type: 'json' }
import { articleWordCount, articleContent } from '../src/seo/articleMarkup.js'
import { staticPaths, metadata } from '../src/seo/metadata.js'
import { seedEditorial } from '../server/seed-editorial.js'

test('eight new distinct longform articles have valid targets and topic-specific artwork', async () => {
  assert.equal(batch.length, 8)
  const prior = (await Promise.all(['08','09','10','11','14'].map(day=>readFile(`content/editorial/2026-12-${day}.json`,'utf8').then(JSON.parse)))).flat()
  assert.equal(new Set([...prior,...batch].map(p=>p.slug)).size,33)
  const paragraphs = new Set()
  for (const post of batch) {
    assert.ok(articleWordCount(post.body)>=2200,post.slug)
    assert.ok(post.body.split(/\s+/).length>=2200,post.slug)
    assert.ok(post.body.length<=60000)
    assert.ok(articleContent(post.body).minutes>=10)
    assert.ok(articleContent(post.body).sections.length>=10)
    assert.match(post.body,/\]\(https:\/\//)
    for (const [,target] of post.body.matchAll(/\]\((\/[^)]+)\)/g)) assert.ok(staticPaths.includes(target),target)
    for(const paragraph of post.body.split(/\n\s*\n/).filter(p=>p.length>160)) {
      assert.ok(!paragraphs.has(paragraph),'Repeated filler');paragraphs.add(paragraph)
    }
    const image=await sharp('public'+post.image).metadata()
    assert.equal(image.width,1200);assert.equal(image.height,675);assert.equal(image.format,'webp')
    assert.equal(metadata('/news-events/'+post.slug,[post]).image,'https://www.mwfuturetech.com'+post.image)
  }
})
test('new release never replaces staff edits or resurrects an archived article', async()=>{
 const db=createClient({url:':memory:'})
 try{
  await db.execute('CREATE TABLE posts(id TEXT PRIMARY KEY,slug TEXT UNIQUE,title TEXT,summary TEXT,body TEXT,category TEXT,image TEXT,image_alt TEXT,status TEXT,published_at TEXT,created_at TEXT,updated_at TEXT,version INTEGER NOT NULL DEFAULT 1)')
  await db.execute('CREATE TABLE content_releases(id TEXT PRIMARY KEY,applied_at TEXT)')
  await seedEditorial(db)
  await db.execute({sql:"UPDATE posts SET body='Staff text',title='Staff title',status='archived' WHERE slug=?",args:[batch[0].slug]})
  await seedEditorial(db)
  const p=(await db.execute({sql:'SELECT * FROM posts WHERE slug=?',args:[batch[0].slug]})).rows[0]
  assert.equal(p.body,'Staff text');assert.equal(p.title,'Staff title');assert.equal(p.status,'archived')
 }finally{db.close()}
})
