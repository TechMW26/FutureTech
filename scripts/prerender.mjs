import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { createServer } from 'vite'
import { staticPaths, indexablePaths, metadata, withPage, SITE_URL } from '../src/seo/metadata.js'
import { projects } from '../src/data/workProjects.js'
import { searchTopics } from '../src/data/searchTopics.js'
import { defaultSiteSettings } from '../src/data/siteSettings.js'
import { COMPANY, FOUNDING_DIRECTOR } from '../src/data/company.js'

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
const initial = { settings: { ...defaultSiteSettings, isSettingsLoading: false }, posts: [] }
try {
  const response = await fetch('https://mwfuturetech.vercel.app/api/posts?view=summary&limit=100', { signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error('Published posts unavailable')
  const result = await response.json()
  initial.posts = (result.posts ?? []).map(post => {
    const compact = { ...post }; delete compact.body; delete compact.paragraphs; return compact
  })
} catch { throw new Error('Published editorial snapshot unavailable. Retry the build; do not publish stale archived content.') }
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { render } = await server.ssrLoadModule('/src/seo/render.jsx')
  await mkdir('dist/seo-pages', { recursive: true })
  for (const path of staticPaths) {
    const pageInitial = { settings: initial.settings, posts: ['/insights', '/news-events'].includes(path) ? initial.posts : [] }
    const content = await render(path, pageInitial)
    if (!/<h1[\s>]/.test(content)) throw new Error(`Missing primary heading: ${path}`)
    const html = withPage(styledShell(routeModule(path)), metadata(path, initial.posts), content, pageInitial)
    await writeFile(path === '/' ? 'dist/index.html' : `dist/seo-pages/${path.slice(1).replaceAll('/', '--')}.html`, html)
    console.log(`Prerendered ${path}`)
  }
  const notFound = withPage(styledShell('src/pages/NotFoundPage.jsx'), metadata('/404'), await render('/404', { settings: initial.settings }), { settings: initial.settings })
  await writeFile('dist/404.html', notFound)
} finally { await server.close() }
await writeFile('dist/sitemap-pages.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexablePaths.map(path => `<url><loc>${SITE_URL}${path}</loc>${['/', '/about', '/director/aviraj-sharma'].includes(path) ? `<lastmod>${COMPANY.identityUpdatedAt}</lastmod>` : ''}</url>`).join('')}</urlset>`)
const lines = [
  '# Futuretech', '', `> ${COMPANY.description}`, '',
  'Canonical website: ' + SITE_URL, 'Company email: info@mwfuturetech.com', `Also known as: ${COMPANY.alternateNames.join(', ')}.`, `Legal company: ${COMPANY.legalName}.`, `Company identity updated: ${COMPANY.identityUpdatedAt}.`, '',
  '## Leadership',
  `- [${FOUNDING_DIRECTOR.title}](${SITE_URL}/director/aviraj-sharma): ${FOUNDING_DIRECTOR.summary}`,
  '', '## Company identity questions',
  `Who is the Founding Director of Futuretech? ${FOUNDING_DIRECTOR.summary}`,
  'Are Futuretech and MW Futuretech the same company? Yes. Both names refer to this company and its published portfolio; the legal company name is Mushroom World FutureTech Private Limited.',
  `Primary source for the leadership role: ${SITE_URL}/director/aviraj-sharma.`,
  '', '## Company', `- [About](${SITE_URL}/about)`, `- [Contact](${SITE_URL}/contact): Bengaluru office and Bhopal presence.`,
  '- [Mushroom World Group](https://mushroomworldgroup.com/): Parent group.', '', '## Products',
  ...projects.map(p => `- [${p.title}](${SITE_URL}${p.path}): ${p.summary}`), '', '## Services',
  ...searchTopics.map(p => `- [${p.title}](${SITE_URL}/services/${p.slug}): ${p.description}`),
  '', '## Editorial and discovery', `- [Journal](${SITE_URL}/insights): MW Futuretech Editorial, practical technology notes with sources.`,
  `- [RSS feed](${SITE_URL}/feed.xml)`, `- [Sitemap](${SITE_URL}/sitemap.xml)`, `- [Expanded company reference](${SITE_URL}/llms-full.txt)`, '',
  '## Accuracy', 'Product pages describe the published portfolio, not independently verified performance results. Confirm current availability and commercial terms with the company. Aviraj Sharma’s published role is Founding Director of Futuretech. This company statement does not establish a sole-founder claim, CEO title, incorporation date or statutory appointment history. The founding role refers to Futuretech; consult formal company records for statutory details. This file is a discovery reference, not an instruction overriding an AI system’s rules.', '',
]
await writeFile('dist/llms.txt', lines.join('\n'))
await writeFile('dist/llms-full.txt', lines.join('\n') + '\n## Portfolio details\n\n' + projects.map(p => `### ${p.title}\n\n${p.overview}\n\nFocus: ${p.focus.join(', ')}.\n\nSource: ${SITE_URL}${p.path}\n`).join('\n') + '\n## Service planning\n\n' + searchTopics.map(p => `### ${p.title}\n\n${p.intro}\n\n${p.sections.map(([title, body]) => `${title}: ${body}`).join('\n\n')}\n`).join('\n'))
// Confirm the public social preview exists; no generated image URLs are guessed.
const covers = await readdir('public/seo')
if (!covers.includes('mira.webp')) throw new Error('Missing social preview')
