import { articleWordCount } from '../src/seo/articleMarkup.js'
import { randomUUID } from 'node:crypto'
import { HttpError } from './site-http.js'

export function publicPost(row) {
  return {
    id: row.id, slug: row.slug, title: row.title, summary: row.summary,
    paragraphs: row.body.split(/\n\s*\n/).filter(Boolean), body: row.body,
    category: row.category, label: row.category === 'Events' ? 'Event' : 'Engineering note',
    image: row.image, imageAlt: row.image_alt, date: row.published_at?.slice(0, 10) ?? row.created_at.slice(0, 10),
    dateLabel: new Date(row.published_at ?? row.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
    status: row.status, version: row.version, updatedAt: row.updated_at,
    link: `/news-events/${row.slug}`, action: 'Read full story',
  }
}

export async function savePost(db, input) {
  const post = input.post
  if (!post || typeof post !== 'object') throw new HttpError(400, 'Enter a post.')
  const text = (key, max, required = true) => {
    const value = typeof post[key] === 'string' ? post[key].trim() : ''
    if ((required && !value) || value.length > max) throw new HttpError(400, `Check the ${key} field (maximum ${max} characters).`)
    return value
  }
  const title = text('title', 160), slug = text('slug', 100), summary = text('summary', 500), body = text('body', 60000)
  const image = text('image', 500, false), imageAlt = text('imageAlt', 200, Boolean(image))
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new HttpError(400, 'Use lowercase words separated by hyphens for the URL slug.')
  if (image && !/^\/(?!\/)[\w/%. -]+$/.test(image) && !/^https:\/\/[^\s]+$/.test(image)) throw new HttpError(400, 'Use a local image path or HTTPS image URL.')
  if (!['News', 'Events'].includes(post.category) || !['draft', 'published', 'archived'].includes(post.status)) throw new HttpError(400, 'Choose a valid category and status.')
  if (post.status === 'published' && articleWordCount(body) < 2200) throw new HttpError(400, 'Published articles require at least 2,200 substantive words (approximately ten minutes). Save a draft while expanding it.')
  const now = new Date().toISOString()
  const id = input.id || randomUUID()
  const duplicate = await db.execute({ sql: 'SELECT id FROM posts WHERE slug = ? AND id != ?', args: [slug, id] })
  if (duplicate.rows.length) throw new HttpError(409, 'That URL slug is already in use.')
  const fields = [slug, title, summary, body, post.category, image, imageAlt, post.status]
  try {
    if (input.id) {
      const result = await db.execute({
        sql: `UPDATE posts SET slug=?,title=?,summary=?,body=?,category=?,image=?,image_alt=?,status=?,
          published_at=CASE WHEN ?='published' THEN COALESCE(published_at,?) ELSE published_at END,
          updated_at=?,version=version+1 WHERE id=? AND version=?`,
        args: [...fields, post.status, now, now, id, Number(input.version) || 0],
      })
      if (!result.rowsAffected) throw new HttpError(409, 'This post changed in another session. Refresh and reopen it before saving.')
    } else {
      await db.execute({ sql: 'INSERT INTO posts(id,slug,title,summary,body,category,image,image_alt,status,published_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', args: [id, ...fields, post.status === 'published' ? now : null, now, now] })
    }
  } catch (error) {
    if (error.code?.includes('CONSTRAINT')) throw new HttpError(409, 'That URL slug is already in use.')
    throw error
  }
  const { rows } = await db.execute({ sql: 'SELECT * FROM posts WHERE id=?', args: [id] })
  return publicPost(rows[0])
}
