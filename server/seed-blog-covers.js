import covers from '../src/data/blogCovers.json' with { type: 'json' }

// One-time artwork backfill. Preserve staff-selected artwork, draft/archive
// state, publication dates and article text. Stale admin editors must refresh.
export async function seedBlogCovers(db) {
  const release = 'featured-covers-2026-12-09-v1'
  const applied = await db.execute({ sql: 'SELECT id FROM content_releases WHERE id=?', args: [release] })
  if (applied.rows.length) return
  const now = new Date().toISOString()
  await db.batch([
    ...Object.entries(covers).map(([slug, cover]) => ({
      sql: `UPDATE posts SET image=?,image_alt=?,updated_at=?,version=version+1
        WHERE slug=? AND status='published' AND (image='' OR image IS NULL)`,
      args: [cover.image, cover.imageAlt, now, slug],
    })),
    { sql: 'INSERT OR IGNORE INTO content_releases(id,applied_at) VALUES (?,?)', args: [release, now] },
  ], 'write')
}
