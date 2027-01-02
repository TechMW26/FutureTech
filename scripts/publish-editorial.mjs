import { articleWordCount } from '../src/seo/articleMarkup.js'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
const file = process.argv.find(arg => arg.endsWith('.json'))
if (!file) throw new Error('Supply a reviewed editorial JSON file. Add --publish to write to the CMS.')
const posts = JSON.parse(await readFile(resolve(file), 'utf8'))
const seen = new Set()
for (const post of posts) {
  if (!post.title || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug) || seen.has(post.slug)) throw new Error('Check editorial titles and unique slugs.')
  if (articleWordCount(post.body) < 2200 || post.body.length > 60000 || !/\]\((https:\/\/|\/(?!\/))/.test(post.body)) throw new Error(`Review article quality: ${post.slug}`)
  if (!['News', 'Events'].includes(post.category)) throw new Error('Invalid category')
  seen.add(post.slug)
}
if (!process.argv.includes('--publish')) { console.log(`Validated ${posts.length} reviewed articles; no changes made.`); process.exit(0) }
const base = 'https://mwfuturetech.vercel.app'
const privateText = await readFile(resolve(homedir(), '.codex/private/futuretech-admin.txt'), 'utf8')
const password = privateText.match(/^Password:\s*(.+)$/m)?.[1]
if (!password || /^(?:\[|[*•])/.test(password)) throw new Error('Private admin credential is unavailable.')
const login = await fetch(base + '/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base }, body: JSON.stringify({ action: 'login', password }) })
if (!login.ok) throw new Error(`Admin login failed (${login.status})`)
const cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
const existing = []
for (let offset = 0; ;) {
  const response = await fetch(base + '/api/admin?section=posts&offset=' + offset, { headers: { Cookie: cookie } })
  if (!response.ok) throw new Error('Unable to check existing CMS posts')
  const page = await response.json()
  existing.push(...(page.posts ?? []))
  if (!page.more) break
  if (!Number.isSafeInteger(page.nextOffset) || page.nextOffset <= offset || page.nextOffset > 100000) throw new Error('Invalid CMS continuation')
  offset = page.nextOffset
}
for (const post of posts) {
  if (existing.some(p => p.slug === post.slug)) { console.log(`Skipped existing ${post.slug}`); continue }
  const response = await fetch(base + '/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base, Cookie: cookie }, body: JSON.stringify({ action: 'save-post', post: { ...post, status: 'published' } }) })
  if (!response.ok) throw new Error(`Publish failed (${response.status}): ${post.slug}`)
  console.log(`Published ${post.slug}`)
}
