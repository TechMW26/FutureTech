import revised from '../content/editorial/longform-2026-12-14.json' with { type: 'json' }
import originals from '../content/editorial/2026-12-14.json' with { type: 'json' }

// Explicit editorial revision, not a blanket rewrite of staff-owned CMS content.
export async function seedLongform(db) {
  const release = 'longform-2026-12-14-v1'
  if ((await db.execute({ sql: 'SELECT id FROM content_releases WHERE id=?', args: [release] })).rows.length) return
  const now = new Date().toISOString()
  await db.batch([...revised.map(post => ({
    sql: "UPDATE posts SET body=?,updated_at=?,version=version+1 WHERE slug=? AND status='published' AND body=?",
    args: [post.body, now, post.slug, originals.find(original => original.slug === post.slug).body],
  })), { sql: 'INSERT OR IGNORE INTO content_releases(id,applied_at) VALUES (?,?)', args: [release, now] }], 'write')
}
