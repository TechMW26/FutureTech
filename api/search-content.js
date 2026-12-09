import { readFile } from 'node:fs/promises'
import { publishedPosts } from '../server/public-posts.js'
import { SITE_URL, metadata, withPage } from '../src/seo/metadata.js'
import { blogCover } from '../src/lib/blogCover.js'
import { articleMarkup, escapeHtml } from '../src/seo/articleMarkup.js'

const xml = escapeHtml
export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; res.setHeader('Allow', 'GET, HEAD'); return res.end() }
  try {
    const params = new URL(req.url, 'https://localhost').searchParams
    const format = params.get('format')
    const slug = params.get('slug')
    const { posts } = await publishedPosts({ slug, limit: format === 'sitemap' ? 1000 : 100, offset: params.get('offset') })
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300')
    if (format === 'sitemap') {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8')
      return res.end(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${posts.map(p => `<url><loc>${SITE_URL}${p.link}</loc><lastmod>${xml(p.updatedAt)}</lastmod></url>`).join('')}</urlset>`)
    }
    if (format === 'feed') {
      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
      return res.end(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>MW Futuretech Journal</title><link>${SITE_URL}/insights</link><description>Practical notes on software, AI and connected products.</description>${posts.map(p => `<item><title>${xml(p.title)}</title><link>${SITE_URL}${p.link}</link><guid isPermaLink="true">${SITE_URL}${p.link}</guid><description>${xml(p.summary)}</description><pubDate>${new Date(p.date).toUTCString()}</pubDate></item>`).join('')}</channel></rss>`)
    }
    if (format === 'sitemap-index') {
      const all = await publishedPosts({ limit: 1, offset: 1000 })
      // A bounded paged index grows with the actual archive, without omitting old posts.
      const pages = [0]
      if (all.posts.length) {
        let offset = 1000
        while (offset < 50000) { pages.push(offset); const batch = await publishedPosts({ limit: 1000, offset }); if (!batch.hasMore) break; offset += 1000 }
      }
      res.setHeader('Content-Type', 'application/xml; charset=utf-8')
      return res.end(`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${SITE_URL}/sitemap-pages.xml</loc></sitemap>${pages.map(offset => `<sitemap><loc>${SITE_URL}/sitemap-posts.xml${offset ? `?offset=${offset}` : ''}</loc></sitemap>`).join('')}</sitemapindex>`)
    }
    const post = posts.find(p => p.slug === slug)
    const cover = blogCover(post)
    const path = `/news-events/${slug || 'not-found'}`
    const template = await readFile(new URL('../dist/seo-shell.html', import.meta.url), 'utf8')
    const html = post ? `<article class="site-page"><a href="/insights">Back to the journal</a><p class="site-page__eyebrow">${xml(post.category)} · ${xml(post.dateLabel)}</p><h1>${xml(post.title)}</h1><p>${xml(post.summary)}</p><p class="site-page__eyebrow">By MW Futuretech Editorial</p>${cover ? `<img class="article-cover" src="${xml(cover.image)}" alt="${xml(cover.imageAlt)}" width="1200" height="675" />` : ''}<div class="site-page__prose">${articleMarkup(post.body)}</div><a href="/contact">Discuss your next project</a></article>` : '<section class="site-page"><h1>Story not found</h1><p>This story may have moved or is no longer published.</p><a href="/insights">Explore the journal</a></section>'
    res.statusCode = post ? 200 : 404
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end(withPage(template, metadata(path, posts), html, { posts: post ? [post] : [] }))
  } catch {
    // A failed database read must not produce an indexable empty story.
    res.statusCode = 503
    res.setHeader('Retry-After', '60')
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.end('The journal is temporarily unavailable. Please try again shortly.')
  }
}
