import { seedLongformCatalog } from './seed-longform-catalog.js'
import { seedLongform } from './seed-longform.js'
import { seedBlogCovers } from './seed-blog-covers.js'
import firstBatch from '../content/editorial/2026-12-08.json' with { type: 'json' }
import decemberNine from '../content/editorial/2026-12-09.json' with { type: 'json' }

import decemberTen from '../content/editorial/2026-12-10.json' with { type: 'json' }

import decemberEleven from '../content/editorial/2026-12-11.json' with { type: 'json' }

import decemberFourteen from '../content/editorial/2026-12-14.json' with { type: 'json' }

import decemberFifteen from '../content/editorial/2026-12-15.json' with { type: 'json' }

import decemberSixteen from '../content/editorial/2026-12-16.json' with { type: 'json' }

import decemberEighteen from '../content/editorial/2026-12-18.json' with { type: 'json' }

import decemberNineteen from '../content/editorial/2026-12-19.json' with { type: 'json' }

import decemberTwentyOne from '../content/editorial/2026-12-21.json' with { type: 'json' }

import decemberTwentyTwo from '../content/editorial/2026-12-22.json' with { type: 'json' }

import decemberTwentyFour from '../content/editorial/2026-12-24.json' with { type: 'json' }

const releases = [
  ['editorial-2026-12-08', firstBatch],
  ['editorial-2026-12-09', decemberNine],
  ['editorial-2026-12-10', decemberTen],
  ['editorial-2026-12-11', decemberEleven],
  ['editorial-2026-12-14', decemberFourteen],
  ['editorial-2026-12-15', decemberFifteen],
  ['editorial-2026-12-16', decemberSixteen],
  ['editorial-2026-12-18', decemberEighteen],
  ['editorial-2026-12-19', decemberNineteen],
  ['editorial-2026-12-21', decemberTwentyOne],
  ['editorial-2026-12-22', decemberTwentyTwo],
  ['editorial-2026-12-24', decemberTwentyFour],
]

// Reviewed release content, inserted once. Never overwrite an editor's revision,
// draft or archived record on a later cold start or deployment.
export async function seedEditorial(db) {
  // Read the small release ledger once, so each new editorial batch does not
  // add another sequential database round trip to every function cold start.
  const applied = new Set((await db.execute('SELECT id FROM content_releases')).rows.map(row => row.id))
  for (const [release, batch] of releases) {
    if (applied.has(release)) continue
    const now = new Date().toISOString()
    await db.batch([...batch.map(post => ({
      sql: `INSERT OR IGNORE INTO posts(id,slug,title,summary,body,category,image,image_alt,status,published_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [`editorial:${post.slug}`, post.slug, post.title, post.summary, post.body, post.category, post.image, post.imageAlt, 'published', now, now, now],
    })), { sql: 'INSERT OR IGNORE INTO content_releases(id,applied_at) VALUES (?,?)', args: [release, now] }], 'write')
  }
  await seedBlogCovers(db)
  await seedLongform(db)
  await seedLongformCatalog(db)
}
