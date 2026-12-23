import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { siteRequest } from '../lib/siteApi.js'
import './NewsJournal.css'
import BlogCover from '../components/BlogCover.jsx'
import { articleMarkup } from '../seo/articleMarkup.js'
import { useInitialPosts } from '../seo/PostContext.js'
import { Link, useLocation, useNavigationType } from 'react-router-dom'
import useNewsDeck from './useNewsDeck'
import { groupNews } from './NewsDeckMotion'

const FILTERS = ['All', 'News', 'Events']
let cachedJournalStories

export default function NewsJournal() {
  const { hash } = useLocation()
  const navigationType = useNavigationType()
  const [returnPosition] = useState(() => {
    if (navigationType !== 'POP' || typeof window === 'undefined') return null
    return window.history.state?.newsJournalPosition
  })
  const initialPosts = useInitialPosts()
  const initial = cachedJournalStories ?? initialPosts
  const [journalStories, setStories] = useState(initial)
  const [loadState, setLoadState] = useState(cachedJournalStories || initialPosts.length ? 'ready' : 'loading')
  useEffect(() => {
    const controller = new AbortController()
    siteRequest('/api/posts?view=summary', undefined, { signal: controller.signal }).then(data => {
      if (controller.signal.aborted) return
      cachedJournalStories = data.posts
      setStories(data.posts)
      setLoadState('ready')
    }).catch(() => { if (!controller.signal.aborted && !cachedJournalStories) setLoadState('error') })
    return () => controller.abort()
  }, [])
  const filterJournal = category => journalStories.filter(story => category === 'All' || story.category === category)
  const [filter, setFilter] = useState(returnPosition?.filter ?? 'All')
  const [selected, setSelected] = useState(null)
  const root = useRef(null)
  const restoredPosition = useRef(false)
  const dialog = useRef(null)
  const opener = useRef(null)
  const stories = filterJournal(filter)
  const newsDeck = useNewsDeck(stories.length, filter)
  const { stage, setBatch, pageSize } = newsDeck
  const storyGroups = groupNews(stories, pageSize)

  useEffect(() => {
    const journal = root.current
    if (restoredPosition.current || (!returnPosition && hash !== '#news-journal')) return
    if (returnPosition && loadState === 'loading') return
    const frame = requestAnimationFrame(() => {
      restoredPosition.current = true
      if (returnPosition && stories.length) {
        window.scrollBy({ top: journal.getBoundingClientRect().top + returnPosition.offset, behavior: 'instant' })
      } else {
        journal.scrollIntoView({ behavior: 'instant' })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [hash, loadState, returnPosition, stories.length])

  const rememberPosition = event => {
    if (event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return
    // Save the position on the listing entry before the article link pushes a new entry.
    window.history.replaceState({
      ...window.history.state,
      newsJournalPosition: { filter, offset: -root.current.getBoundingClientRect().top },
    }, '')
  }

  useLayoutEffect(() => {
    const host = root.current
    if (!host || !('IntersectionObserver' in window)) return
    const elements = host.querySelectorAll('[data-news-reveal]')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) { elements.forEach(element => element.classList.add('is-visible')); return }
    host.classList.add('has-reveal')
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target) }
    }), { threshold: .1 })
    elements.forEach(element => observer.observe(element))
    const reduce = () => { if (motion.matches) { elements.forEach(element => element.classList.add('is-visible')); observer.disconnect() } }
    motion.addEventListener('change', reduce)
    return () => { observer.disconnect(); motion.removeEventListener('change', reduce) }
  }, [filter, pageSize, journalStories])

  useEffect(() => {
    const modal = dialog.current
    if (!modal) return
    if (selected && !modal.open) modal.showModal()
    else if (!selected && modal.open) modal.close()
    if (selected) modal.scrollTop = 0
  }, [selected])

  const moveGlass = (event) => {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const card = event.currentTarget
    const rect = card.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    card.style.setProperty('--card-rx', ((.5 - y) * 4).toFixed(2) + 'deg')
    card.style.setProperty('--card-ry', ((x - .5) * 5).toFixed(2) + 'deg')
    card.style.setProperty('--glass-x', (x * 100).toFixed(1) + '%')
    card.style.setProperty('--glass-y', (y * 100).toFixed(1) + '%')
  }
  const resetGlass = (event) => {
    event.currentTarget.style.setProperty('--card-rx', '0deg')
    event.currentTarget.style.setProperty('--card-ry', '0deg')
    event.currentTarget.style.setProperty('--glass-x', '50%')
    event.currentTarget.style.setProperty('--glass-y', '0%')
  }

  const close = () => { dialog.current?.close(); setSelected(null); opener.current?.focus() }

  return (
    <section ref={root} className="organisation-news" id="news-journal" aria-labelledby="organisation-news-title">
      <div className="organisation-news-inner">
        <header className="organisation-news-heading" data-news-reveal>
          <Link className="organisation-journal-link" to="/insights">Browse all technology articles</Link>
          <p className="organisation-eyebrow">MW FUTURETECH</p>
          <h2 id="organisation-news-title">
            <span className="organisation-heading-word"><span>News</span></span>{' '}
            <span className="organisation-heading-word"><span>&amp;</span></span>{' '}
            <span className="organisation-heading-word"><span>Events</span></span>
          </h2>
          <p className="organisation-news-intro">The latest updates, milestones and upcoming events<br className="organisation-desktop-break" /> from our organisation.</p>
        </header>
        <div className="organisation-news-filters" role="group" aria-label="Filter organisation news and events" data-news-reveal>
          {FILTERS.map(category => (
            <button key={category} type="button" aria-pressed={filter === category} onClick={() => setFilter(category)}>
              {category === 'All' ? 'All updates' : category}
              <span>{category === 'All' ? journalStories.length : filterJournal(category).length}</span>
            </button>
          ))}
        </div>
        <p className="organisation-result-count" role="status">{loadState === 'loading' ? 'Loading updates…' : loadState === 'error' ? 'Updates are temporarily unavailable. Please try again shortly.' : !stories.length ? 'New stories are on their way. Check back soon.' : `${stories.length} updates`}</p>
        <div className="organisation-news-deck">
          <div ref={stage} className="organisation-deck-stage">
            {storyGroups.map((group, groupIndex) => (
              <div
                key={filter + '-' + groupIndex}
                ref={setBatch(groupIndex)}
                className="organisation-news-grid organisation-news-batch"
                role="group"
                aria-label={`Updates ${groupIndex * pageSize + 1} to ${Math.min((groupIndex + 1) * pageSize, stories.length)}`}
              >
                {group.map((story, index) => (
                  <article
                    key={story.id}
                    className="organisation-news-card"
                    data-news-reveal
                    onPointerMove={moveGlass}
                    onPointerLeave={resetGlass}
                    style={{ '--news-delay': `${index * 160}ms`, '--news-entry-turn': `${(index - 1) * 4}deg` }}
                  >
                    <div className="organisation-card-surface">
                      <div className="organisation-news-cover">
                        <BlogCover post={story} className="organisation-cover-image" />
                        <span className={`organisation-news-badge${story.category === 'Events' ? ' is-event' : ''}`}>{story.label}</span>
                      </div>
                      <div className="organisation-news-copy">
                        <time dateTime={story.date}>{story.dateLabel}</time>
                        <h3 id={`organisation-${story.id}`}>{story.title}</h3>
                        <p>{story.summary}</p>
                        <span className="organisation-read-label" aria-hidden="true">
                          {story.category === 'Events' ? 'View event' : 'Read update'}<ArrowUpRight size={16} aria-hidden="true" />
                        </span>
                      </div>
                      {story.category === 'Events' ? <button
                        type="button"
                        className="organisation-card-link"
                        aria-labelledby={`organisation-${story.id}`}
                        aria-haspopup="dialog"
                        onClick={event => { opener.current = event.currentTarget; setSelected(story) }}
                      /> : <Link
                        className="organisation-card-link"
                        aria-labelledby={`organisation-${story.id}`}
                        to={story.link}
                        onClick={rememberPosition}
                      />}
                    </div>
                  </article>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <dialog
        ref={dialog}
        className="organisation-news-dialog"
        aria-labelledby="organisation-story-title"
        onClose={() => { setSelected(null); opener.current?.focus() }}
        onClick={event => { if (event.target === event.currentTarget) close() }}
      >
        <button className="organisation-dialog-close" onClick={close} aria-label="Close article">×</button>
        {selected && (
          <>
            <div className="organisation-dialog-cover"><BlogCover post={selected} className="organisation-cover-image" loading="eager" /></div>
            <div className="organisation-dialog-copy">
              <p className="organisation-dialog-category">{selected.label} · <time dateTime={selected.date}>{selected.dateLabel}</time></p>
              <h2 id="organisation-story-title">{selected.title}</h2>
              <div dangerouslySetInnerHTML={{ __html: articleMarkup(selected.body) }} />
              <a href={selected.link}>{selected.action}<ArrowUpRight size={16} aria-hidden="true" /></a>
            </div>
          </>
        )}
      </dialog>
    </section>
  )
}
