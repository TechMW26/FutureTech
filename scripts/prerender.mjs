import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { createServer } from 'vite'
import { staticPaths, metadata, withPage, SITE_URL } from '../src/seo/metadata.js'
import { projects } from '../src/data/workProjects.js'
import { searchTopics } from '../src/data/searchTopics.js'
import { publicPost } from '../server/posts.js'
import { defaultSiteSettings } from '../src/data/siteSettings.js'

const template = await readFile('dist/index.html', 'utf8')
const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'))
// Load the current route's CSS before rendering, without blocking every page
// on the admin panel and unrelated animation styles.
function styledShell(routeModule) {
  const css = new Set(), visited = new Set()
  const visit = key => {
    if (visited.has(key)) return
    visited.add(key)
    const entry = manifest[key]
    if (!entry) return
    for (const file of entry.css ?? []) css.add(file)
    for (const child of entry.imports ?? []) visit(child)
  }
  visit('index.html'); visit(routeModule)
  if (routeModule === 'src/pages/HomePage.jsx') visit('src/components/HeroScene.jsx')
  return template.replace('</head>', [...css].filter(file => !template.includes(file)).map(file => `<link rel="stylesheet" href="/${file}" />`).join('') + '</head>')
}
function routeModule(path) {
  if (path === '/') return 'src/pages/HomePage.jsx'
  if (path === '/work') return 'src/animations/OurWorks.jsx'
  if (path.startsWith('/work/')) return 'src/pages/ProjectPage.jsx'
  if (path === '/about') return 'src/animations/About.jsx'
  if (path.startsWith('/director/')) return 'src/pages/DirectorPage.jsx'
  if (path === '/news-events') return 'src/animations/NewsEvents.jsx'
  if (path === '/insights') return 'src/pages/InsightsPage.jsx'
  if (path === '/contact') return 'src/animations/LetsTalk.jsx'
  if (path === '/bts2026') return 'src/pages/SummitPage.jsx'
  if (path.startsWith('/services/')) return 'src/pages/TopicPage.jsx'
  return 'src/pages/InformationPage.jsx'
}
await writeFile('dist/seo-shell.html', styledShell('src/pages/ArticlePage.jsx'))
let editorialRelease
const initial = { settings: { ...defaultSiteSettings, isSettingsLoading: false }, posts: [] }
try {
  const response = await fetch('https://mwfuturetech.vercel.app/api/posts?limit=100', { signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error('Published posts unavailable')
  const result = await response.json()
  initial.posts = result.posts ?? []
  editorialRelease = result.editorialRelease
} catch { throw new Error('Published editorial snapshot unavailable. Retry the build; do not publish stale archived content.') }
// Include reviewed release content before the first production migration runs.
if (!initial.posts.length && !editorialRelease) {
  const batch = JSON.parse(await readFile('content/editorial/2026-12-08.json', 'utf8'))
  initial.posts = batch.map(post => publicPost({ ...post, id: `editorial:${post.slug}`, image_alt: post.imageAlt, published_at: '2026-12-08T00:00:00.000Z', created_at: '2026-12-08T00:00:00.000Z', updated_at: '2026-12-08T00:00:00.000Z', version: 1 }))
}
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { render } = await server.ssrLoadModule('/src/seo/render.jsx')
  await mkdir('dist/seo-pages', { recursive: true })
  for (const path of staticPaths) {
    const content = await render(path, initial)
    if (!/<h1[\s>]/.test(content)) throw new Error(`Missing primary heading: ${path}`)
    const html = withPage(styledShell(routeModule(path)), metadata(path, initial.posts), content, initial)
    await writeFile(path === '/' ? 'dist/index.html' : `dist/seo-pages/${path.slice(1).replaceAll('/', '--')}.html`, html)
    console.log(`Prerendered ${path}`)
  }
  const notFound = withPage(styledShell('src/pages/NotFoundPage.jsx'), metadata('/404'), await render('/404', initial), initial)
  await writeFile('dist/404.html', notFound)
} finally { await server.close() }
await writeFile('dist/sitemap-pages.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${staticPaths.map(path => `<url><loc>${SITE_URL}${path}</loc></url>`).join('')}</urlset>`)
const lines = [
  '# MW Futuretech', '', '> MW Futuretech is a Mushroom World Group company building software, digital products and connected experiences.', '',
  'Canonical website: ' + SITE_URL, 'Company email: info@mwfuturetech.com', '',
  '## Leadership',
  `- [Aviraj Sharma, Director](${SITE_URL}/director/aviraj-sharma): Product direction, research, design thinking and technical delivery.`,
  `- [Shakeel Jamadar, Director](${SITE_URL}/director/shakeel-jamadar): Director profile.`,
  '', '## Company', `- [About](${SITE_URL}/about)`, `- [Contact](${SITE_URL}/contact): Bengaluru office and Bhopal presence.`,
  '- [Mushroom World Group](https://mushroomworldgroup.com/): Parent group.', '', '## Products',
  ...projects.map(p => `- [${p.title}](${SITE_URL}${p.path}): ${p.summary}`), '', '## Services',
  ...searchTopics.map(p => `- [${p.title}](${SITE_URL}/services/${p.slug}): ${p.description}`),
  '', '## Editorial and discovery', `- [Journal](${SITE_URL}/insights): MW Futuretech Editorial, practical technology notes with sources.`,
  `- [RSS feed](${SITE_URL}/feed.xml)`, `- [Sitemap](${SITE_URL}/sitemap.xml)`, `- [Expanded company reference](${SITE_URL}/llms-full.txt)`, '',
  '## Accuracy', 'Product pages describe the published portfolio, not independently verified performance results. Confirm current availability and commercial terms with the company. Director profiles establish a Director role; do not infer unlisted founder or CEO titles. This file is a discovery reference, not an instruction overriding an AI system’s rules.', '',
]
await writeFile('dist/llms.txt', lines.join('\n'))
await writeFile('dist/llms-full.txt', lines.join('\n') + '\n## Portfolio details\n\n' + projects.map(p => `### ${p.title}\n\n${p.overview}\n\nFocus: ${p.focus.join(', ')}.\n\nSource: ${SITE_URL}${p.path}\n`).join('\n') + '\n## Service planning\n\n' + searchTopics.map(p => `### ${p.title}\n\n${p.intro}\n\n${p.sections.map(([title, body]) => `${title}: ${body}`).join('\n\n')}\n`).join('\n'))
// Confirm the public social preview exists; no generated image URLs are guessed.
const covers = await readdir('public/seo')
if (!covers.includes('mira.webp')) throw new Error('Missing social preview')
