import { createElement as h, useMemo } from 'react'
import { blogCover } from '../lib/blogCover.js'

// The browser route and the public HTML endpoint render the same layout.
export default function ArticleLayout({ post, content, rootRef, Cover, Link }) {
  const cover = blogCover(post)
  // Preserve heading elements while the browser refreshes the same post.
  const bodyMarkup = useMemo(() => ({ __html: content.html }), [content.html])
  const routeLink = (path, label, props) => Link
    ? h(Link, { ...props, to: path }, label)
    : h('a', { ...props, href: path }, label)
  const back = routeLink('/news-events#news-journal', '← News & Events', { className: 'article-back' })

  return h('div', { id: 'article-top', className: 'mw-article', ref: rootRef },
    h('div', { className: 'article-progress', 'aria-hidden': true }),
    h('main', { className: 'article-main' },
      h('article', { 'aria-labelledby': 'article-title' },
        h('header', { className: 'article-hero' + (cover ? '' : ' article-hero--text') },
          h('div', null,
            back,
            h('div', { className: 'article-meta' },
              h('b', null, post.category),
              h('time', { dateTime: post.date }, post.dateLabel),
              h('span', null, `${content.minutes} min read`)),
            h('h1', { id: 'article-title' }, post.title),
            h('p', { className: 'article-deck' }, post.summary),
            h('p', { className: 'article-byline' }, 'By ', h('strong', null, 'MW Futuretech Editorial'))),
          cover && h('div', { className: 'article-art' }, Cover
            ? h(Cover, { post, loading: 'eager' })
            : h('img', { src: cover.image, alt: cover.imageAlt, width: 1200, height: 675 }))),
        h('div', { className: 'article-reading' + (content.sections.length ? '' : ' article-reading--solo') },
          content.sections.length > 0 && h('nav', { className: 'article-guide', 'aria-label': 'In this article' },
            h('small', null, 'In this article'),
            h('a', { href: '#article-overview', 'aria-current': 'location' }, 'Overview'),
            content.sections.map(({ id, label }) => h('a', { key: id, href: `#${id}` }, label))),
          h('div', { id: 'article-overview', className: 'article-body', dangerouslySetInnerHTML: bodyMarkup })))),
    h('footer', { className: 'article-footer' },
      h('strong', null, `© ${new Date().getUTCFullYear()} MW Futuretech`),
      routeLink('/contact', 'Let’s build what’s next ↗'),
      routeLink('/privacy', 'Privacy policy'),
      routeLink('/terms', 'Terms of use'),
      h('a', { href: '#article-top' }, 'Back to top ↑')))
}
