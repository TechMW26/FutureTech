import { projects } from '../data/workProjects.js'
import { DIRECTOR_PROFILES } from '../data/directors.js'
import { searchTopics } from '../data/searchTopics.js'
import { blogCover } from '../lib/blogCover.js'
import { escapeHtml } from './articleMarkup.js'

export const SITE_URL = 'https://www.mwfuturetech.com'
export const ORGANIZATION_ID = `${SITE_URL}/#organization`
export const staticPaths = ['/', '/work', ...projects.map(p => p.path), '/about', ...Object.keys(DIRECTOR_PROFILES).map(slug => `/director/${slug}`), '/services', ...searchTopics.map(p => `/services/${p.slug}`), '/news-events', '/insights', '/contact', '/privacy', '/terms', '/bts2026']
export const indexablePaths = staticPaths.filter(path => !path.startsWith('/director/') || path === '/director/aviraj-sharma')
const pageInfo = {
  '/': ['MW Futuretech | Software, AI & Connected Products', 'MW Futuretech brings software, product design and emerging technology together. Explore MIRA AI, Algae Tree, Talio and our work across digital experiences.'],
  '/work': ['Products That Make a Difference | MW Futuretech', 'Explore MW Futuretech projects: MIRA AI, Algae Tree, Canact, DTPS, Mayalogy and Talio. See the ideas and work behind each product.'],
  '/about': ['About MW Futuretech | A Mushroom World Group Company', 'Meet MW Futuretech, a Mushroom World Group company connecting research, design and technology. Explore our approach and director profiles.'],
  '/services': ['Software Development, AI & Product Design | MW Futuretech', 'Explore custom software, AI workflow automation, web applications and connected device dashboards from MW Futuretech.'],
  '/news-events': ['News, Events & Technology Insights | MW Futuretech', 'Read MW Futuretech news and practical technology notes on AI, software, product design and connected systems.'],
  '/insights': ['Technology & Product Journal | MW Futuretech', 'Practical engineering notes on AI, software, connected devices and product decisions, with sources and links to MW Futuretech projects.'],
  '/contact': ['Contact MW Futuretech | Bengaluru & Bhopal', 'Discuss a software, AI or product idea with MW Futuretech. Contact info@mwfuturetech.com or connect with our Bengaluru and Bhopal team.'],
  '/privacy': ['Privacy Policy | MW Futuretech', 'How MW Futuretech handles enquiries, website traffic and optional AI FAQ questions.'],
  '/terms': ['Terms of Use | MW Futuretech', 'Terms for using MW Futuretech’s website, enquiries and information.'],
  '/bts2026': ['Bengaluru Tech Summit 2026 | MW Futuretech', 'Explore MW Futuretech products and connect with the team through our Bengaluru Tech Summit page.'],
}
export function metadata(pathname, posts = []) {
  const path = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')
  const canonical = SITE_URL + path
  const director = DIRECTOR_PROFILES[path.split('/director/')[1]]
  const promotedDirector = director?.slug === 'aviraj-sharma'
  const privateProfile = Boolean(director && !promotedDirector)
  const product = projects.find(item => item.path === path)
  const topic = searchTopics.find(item => `/services/${item.slug}` === path)
  const post = posts.find(item => `/news-events/${item.slug}` === path)
  const cover = blogCover(post)
  const known = Boolean(pageInfo[path] || director || product || topic || post)
  const [title, description] = director
    ? privateProfile
      ? [`${director.name}, Director at MW Futuretech`, 'Company leadership profile. Contact MW Futuretech for company information.']
      : [`${director.name}, Director at MW Futuretech`, `${director.statementBody} Explore ${director.name}’s profile and role as Director at MW Futuretech, a Mushroom World Group company.`]
    : product ? [`${product.title} | MW Futuretech Projects`, product.overview]
    : topic ? [`${topic.title} | MW Futuretech`, topic.description]
    : post ? [`${post.title} | MW Futuretech`, post.summary]
    : pageInfo[path] ?? ['Page not found | MW Futuretech', 'Explore MW Futuretech products, services and technology insights.']
  const people = [DIRECTOR_PROFILES['aviraj-sharma']].map(person => ({
    '@type': 'Person', '@id': `${SITE_URL}/director/${person.slug}#person`, name: person.name, jobTitle: person.role,
    url: `${SITE_URL}/director/${person.slug}`, image: SITE_URL + person.image, worksFor: { '@id': ORGANIZATION_ID },
  }))
  const organization = {
    '@type': 'Organization', '@id': ORGANIZATION_ID, name: 'MW Futuretech', legalName: 'Mushroom World FutureTech Private Limited',
    url: SITE_URL, logo: `${SITE_URL}/futuretech-logo.svg`, email: 'info@mwfuturetech.com',
    parentOrganization: { '@type': 'Organization', name: 'Mushroom World Group', url: 'https://mushroomworldgroup.com/' },
    member: people.map(person => ({ '@id': person['@id'] })),
    address: { '@type': 'PostalAddress', streetAddress: 'H210, Hustlehub Tech Park, Sector 2, HSR Layout', addressLocality: 'Bengaluru', addressRegion: 'Karnataka', postalCode: '560102', addressCountry: 'IN' },
  }
  const schemaName = privateProfile ? 'Leadership profile' : title
  const webpage = { '@type': promotedDirector ? 'ProfilePage' : 'WebPage', '@id': `${canonical}#webpage`, url: canonical, name: schemaName, description, isPartOf: { '@id': `${SITE_URL}/#website` }, inLanguage: 'en', ...(promotedDirector ? { mainEntity: { '@id': `${canonical}#person` } } : {}) }
  const graph = [organization, { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: 'MW Futuretech', publisher: { '@id': ORGANIZATION_ID } }, ...people, webpage]
  if (path !== '/' && known) graph.push({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'MW Futuretech', item: SITE_URL + '/' }, { '@type': 'ListItem', position: 2, name: (promotedDirector ? director.name : undefined) ?? product?.title ?? topic?.title ?? post?.title ?? schemaName, item: canonical }] })
  if (topic) graph.push({ '@type': 'Service', name: topic.title, description: topic.description, url: canonical, provider: { '@id': ORGANIZATION_ID } })
  if (post) graph.push({ '@type': 'BlogPosting', '@id': `${canonical}#article`, headline: post.title, description: post.summary, datePublished: post.date, dateModified: post.updatedAt, author: { '@type': 'Organization', name: 'MW Futuretech Editorial', url: `${SITE_URL}/insights` }, publisher: { '@id': ORGANIZATION_ID }, mainEntityOfPage: { '@id': webpage['@id'] }, ...(cover ? { image: new URL(cover.image, SITE_URL).href } : {}) })
  return { title, description, canonical, robots: privateProfile ? 'noindex,follow,nosnippet,noimageindex' : known ? 'index,follow,max-image-preview:large' : 'noindex,follow', type: post ? 'article' : 'website', image: promotedDirector ? SITE_URL + director.image : cover ? new URL(cover.image, SITE_URL).href : SITE_URL + '/seo/mira.webp', schema: { '@context': 'https://schema.org', '@graph': graph }, known }
}
export const jsonForHtml = data => JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
export function headMarkup(meta) {
  return `<title>${escapeHtml(meta.title)}</title>\n<meta name="description" content="${escapeHtml(meta.description)}" />\n<meta name="robots" content="${meta.robots}" />\n<link rel="canonical" href="${escapeHtml(meta.canonical)}" />\n<meta property="og:title" content="${escapeHtml(meta.title)}" /><meta property="og:description" content="${escapeHtml(meta.description)}" /><meta property="og:url" content="${escapeHtml(meta.canonical)}" /><meta property="og:type" content="${meta.type}" /><meta property="og:site_name" content="MW Futuretech" /><meta property="og:image" content="${meta.image}" /><meta name="twitter:card" content="summary_large_image" />\n<link rel="alternate" type="application/rss+xml" title="MW Futuretech Journal" href="${SITE_URL}/feed.xml" />\n<script id="site-schema" type="application/ld+json">${jsonForHtml(meta.schema)}</script>`
}
export function withPage(template, meta, html, initialData = {}) {
  return template.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, `<!--seo:start-->${headMarkup(meta)}<!--seo:end-->`)
    .replace(/<!--app:start-->[\s\S]*?<!--app:end-->/, `<!--app:start--><div id="root">${html}</div><script id="site-initial-data" type="application/json">${jsonForHtml(initialData)}</script><!--app:end-->`)
}
