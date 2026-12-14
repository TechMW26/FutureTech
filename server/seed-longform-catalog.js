import revised from '../content/editorial/longform-catalog-2026-12-14.json' with { type: 'json' }

// One reviewed catalog revision. Refuse conflicts as a whole, never overwrite
// staff edits or silently mark an incomplete batch as applied.
export async function seedLongformCatalog(db) {
  const release = 'longform-catalog-2026-12-14-v2'
  const applied = await db.execute({ sql: 'SELECT id FROM content_releases WHERE id=?', args: [release] })
  if (applied.rows.length) return
  const tx = await db.transaction('write')
  try {
    if ((await tx.execute({ sql: 'SELECT id FROM content_releases WHERE id=?', args: [release] })).rows.length) {
      await tx.commit()
      return
    }
    const current = (await tx.execute({
      sql: `SELECT slug,body,status FROM posts WHERE slug IN (${revised.map(() => '?').join(',')})`,
      args: revised.map(post => post.slug),
    })).rows
    for (const post of revised) {
      const row = current.find(row => row.slug === post.slug)
      if (!row || row.status !== 'published' || ![post.expectedBody, post.body].includes(row.body)) {
        throw new Error(`Longform catalog conflict: ${post.slug}`)
      }
    }
    const now = new Date().toISOString()
    await tx.batch([...revised.map(post => ({
        sql: "UPDATE posts SET body=?,updated_at=?,version=version+1 WHERE slug=? AND status='published' AND body=?",
        args: [post.body, now, post.slug, post.expectedBody],
      })), { sql: 'INSERT INTO content_releases(id,applied_at) VALUES (?,?)', args: [release, now] }])
    await tx.commit()
  } catch (error) {
    await tx.rollback()
    throw error
  } finally { tx.close() }
}
