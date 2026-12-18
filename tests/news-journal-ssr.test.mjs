import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { defaultSiteSettings } from '../src/data/siteSettings.js'

test('News & Events can server-render without browser history and retains crawlable story links', async () => {
  assert.equal(typeof window, 'undefined')
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
  try {
    const { render } = await server.ssrLoadModule('/src/seo/render.jsx')
    const html = await render('/news-events', { settings: defaultSiteSettings, posts: [{ slug: 'ssr-story', title: 'A readable journal story', summary: 'Readable without browser history.', category: 'News', link: '/news-events/ssr-story', dateLabel: '18 December 2026', image: '/images/test.webp', imageAlt: 'Test illustration' }] })
    assert.match(html, /id="news-journal"/)
    assert.match(html, /A readable journal story/)
    assert.match(html, /href="\/news-events\/ssr-story"/)
  } finally { await server.close() }
})
