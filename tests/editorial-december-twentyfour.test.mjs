import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createClient } from '@libsql/client'
import sharp from 'sharp'
import batch from '../content/editorial/2026-12-24.json' with { type: 'json' }
import { articleWordCount, articleContent } from '../src/seo/articleMarkup.js'
import { staticPaths } from '../src/seo/metadata.js'
import { seedEditorial } from '../server/seed-editorial.js'

test('December 24 guides are distinct substantive longform with valid artwork and targets', async()=>{
 const prior=(await Promise.all(['08','09','10','11','14','15','16','18','19','21','22'].map(day=>readFile(`content/editorial/2026-12-${day}.json`,'utf8').then(JSON.parse)))).flat()
 assert.equal(batch.length,8)
 assert.equal(new Set([...prior,...batch].map(p=>p.slug)).size,73)
 const paragraphs=new Set(prior.flatMap(p=>p.body.split(/\n\s*\n/)).filter(p=>p.length>160))
 for(const p of batch){
  assert.ok(articleWordCount(p.body)>=2200,p.slug)
  assert.ok(p.body.split(/\s+/).length>=2200,p.slug)
  assert.ok(p.body.length<=60000)
  assert.ok(articleContent(p.body).minutes>=10)
  assert.ok(articleContent(p.body).sections.length>=10)
  assert.match(p.body,/\]\(https:\/\//)
  for(const[,target]of p.body.matchAll(/\]\((\/[^)]+)\)/g))assert.ok(staticPaths.includes(target),target)
  for(const paragraph of p.body.split(/\n\s*\n/).filter(p=>p.length>160)){assert.ok(!paragraphs.has(paragraph),'Repeated paragraph');paragraphs.add(paragraph)}
  const image=await sharp('public'+p.image).metadata();assert.equal(image.width,1200);assert.equal(image.height,675);assert.equal(image.format,'webp')
 }
})
test('complete seeded catalog meets reading minimum and later staff edits survive reruns',async()=>{
 const db=createClient({url:':memory:'})
 try{
  await db.execute('CREATE TABLE posts(id TEXT PRIMARY KEY,slug TEXT UNIQUE,title TEXT,summary TEXT,body TEXT,category TEXT,image TEXT,image_alt TEXT,status TEXT,published_at TEXT,created_at TEXT,updated_at TEXT,version INTEGER NOT NULL DEFAULT 1)')
  await db.execute('CREATE TABLE content_releases(id TEXT PRIMARY KEY,applied_at TEXT)')
  await seedEditorial(db)
  const rows=(await db.execute('SELECT * FROM posts')).rows;assert.equal(rows.length,73)
  assert.ok(rows.every(p=>articleWordCount(p.body)>=2200))
  await db.execute({sql:"UPDATE posts SET body='Staff revision',status='archived' WHERE slug=?",args:[batch[0].slug]})
  await seedEditorial(db)
  const row=(await db.execute({sql:'SELECT * FROM posts WHERE slug=?',args:[batch[0].slug]})).rows[0]
  assert.equal(row.body,'Staff revision');assert.equal(row.status,'archived')
 }finally{db.close()}
})

test('completed editorial startup has a fixed database read budget and never rewrites records', async()=>{
 const real=createClient({url:':memory:'})
 try{
  await real.execute('CREATE TABLE posts(id TEXT PRIMARY KEY,slug TEXT UNIQUE,title TEXT,summary TEXT,body TEXT,category TEXT,image TEXT,image_alt TEXT,status TEXT,published_at TEXT,created_at TEXT,updated_at TEXT,version INTEGER NOT NULL DEFAULT 1)')
  await real.execute('CREATE TABLE content_releases(id TEXT PRIMARY KEY,applied_at TEXT)')
  await seedEditorial(real)
  await real.execute({sql:"UPDATE posts SET body='Staff-owned archive',status='archived' WHERE slug=?",args:[batch[0].slug]})
  const before=(await real.execute('SELECT * FROM posts ORDER BY id')).rows
  let reads=0,writes=0
  const db={execute:async statement=>{reads++;return real.execute(statement)},batch:async(...args)=>{writes++;return real.batch(...args)},transaction:real.transaction.bind(real)}
  await seedEditorial(db)
  assert.ok(reads<=4,`Startup used ${reads} reads with a completed ledger`)
  assert.equal(writes,0)
  assert.deepEqual((await real.execute('SELECT * FROM posts ORDER BY id')).rows,before)
 }finally{real.close()}
})
