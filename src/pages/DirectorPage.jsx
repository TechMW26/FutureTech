import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import directorTemplate from './directorpage.html?raw'
import { mountFluidRipple } from '../animations/fluidRipple.js'
import { DIRECTOR_PROFILES, getDirectorProfile } from '../data/directors'
import { FOUNDING_DIRECTOR } from '../data/company.js'
import { useSiteSettings } from '../lib/siteApi.js'
import './DirectorPage.css'

const DirectorStory = lazy(() => import('./DirectorStory.jsx'))

const clamp = value => Math.max(0, Math.min(1, value))
const range = (value, start, end) => clamp((value - start) / (end - start))
const ease = value => value * value * (3 - 2 * value)

// The template's scroll animation, scoped to this page and cleaned up on navigation.
function mountJourney(root) {
  const stage = root.querySelector('.stage')
  const journey = root.querySelector('.journey')
  const story = root.querySelector('.story')
  const button = root.querySelector('.down')
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const passages = Array.from(root.querySelectorAll('.passage'), paragraph => {
    const fragment = document.createDocumentFragment()
    const words = []
    for (const token of paragraph.textContent.match(/\[[^\]]+\]|\s+|[^\s[]+/g)) {
      if (/^\s+$/.test(token)) {
        fragment.append(token)
        continue
      }
      const word = document.createElement('span')
      const chip = token.startsWith('[')
      word.className = chip ? 'chip' : 'word'
      word.textContent = chip ? token.slice(1, -1) : token
      fragment.append(word)
      words.push(word)
    }
    paragraph.replaceChildren(fragment)
    return { paragraph, words }
  })

  let frame = 0
  function render() {
    frame = 0
    const height = stage.clientHeight
    const progress = clamp(-journey.getBoundingClientRect().top / Math.max(1, journey.offsetHeight - height))
    const reading = story ? clamp(-story.getBoundingClientRect().top / Math.max(1, story.offsetHeight - height)) : 0
    stage.style.setProperty('--title', 1 - range(progress, 0, .17))
    stage.style.setProperty('--zoom', ease(range(progress, .02, .54)))
    stage.style.setProperty('--slide', `${(1 - ease(range(progress, .34, .74))) * stage.clientWidth * .68}px`)
    stage.style.setProperty('--labels', ease(range(progress, .7, .88)))
    button.hidden = progress > .18
    passages.forEach(({ paragraph, words }, index) => {
      const reveal = index ? range(reading, .54, .94) : range(reading, 0, .39)
      paragraph.style.opacity = index ? 1 : 1 - range(reading, .46, .53)
      words.forEach((word, i) => { word.style.opacity = clamp(reveal * (words.length + 2) - i) })
    })
  }

  function schedule() {
    if (!frame) frame = window.requestAnimationFrame(render)
  }

  function scrollToOverview() {
    const top = window.scrollY + journey.getBoundingClientRect().top + (journey.offsetHeight - stage.clientHeight) * .91
    window.scrollTo({ top, behavior: motion.matches ? 'instant' : 'smooth' })
  }

  button.addEventListener('click', scrollToOverview)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  window.addEventListener('pageshow', schedule)
  motion.addEventListener('change', schedule)
  render()

  return () => {
    window.cancelAnimationFrame(frame)
    button.removeEventListener('click', scrollToOverview)
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    window.removeEventListener('pageshow', schedule)
    motion.removeEventListener('change', schedule)
  }
}

export default function DirectorPage() {
  const { directorname = '' } = useParams()
  const profile = getDirectorProfile(directorname === 'director_name' ? 'aviraj-sharma' : directorname)
  const showsDirectorStory = directorname === 'aviraj-sharma'
  const { photos } = useSiteSettings()
  const portraitSource = profile && (photos[profile.name] || profile.heroImage || profile.image)
  const host = useRef(null)

  useLayoutEffect(() => {
    if (!host.current) return
    const root = host.current.shadowRoot ?? host.current.attachShadow({ mode: 'open' })
    const template = new DOMParser().parseFromString(directorTemplate, 'text/html')
    const styles = template.querySelector('style')
    const content = template.querySelector('main')
    // Apply the standalone document's body styles without affecting the navbar or footer.
    styles.textContent = styles.textContent
      .replace('html,body{margin:0}body{', ':host{display:block;margin:0;text-rendering:auto;-webkit-font-smoothing:auto;-moz-osx-font-smoothing:auto;')
    const portrait = content.querySelector('.portrait img')
    portrait.src = portraitSource
    portrait.alt = `${profile.name} portrait`
    const title = content.querySelector('#hero-title')
    const role = template.createElement('span')
    role.textContent = `${profile.role} at ${profile.organization}`
    title.replaceChildren(profile.name, role)
    content.querySelector('.name').textContent = profile.name
    content.querySelector('.note').textContent = profile.statementLead
    if (showsDirectorStory) {
      content.querySelector('.stage').classList.add('stage--clip-ripple')
      content.querySelector('.story').remove()
    } else {
      const [introduction, biography] = content.querySelectorAll('.passage')
      introduction.textContent = profile.statementBody
      biography.textContent = profile.narrative
    }

    const otherDirectors = Object.values(DIRECTOR_PROFILES).filter(director => director !== profile)
    const tiles = content.querySelectorAll('.rail figure:not(.organization)')
    tiles.forEach((tile, index) => {
      const director = otherDirectors[index]
      if (!director) {
        tile.remove()
        return
      }
      tile.querySelector('img').src = director.heroImage || director.image
      tile.querySelector('figcaption').textContent = director.name
    })
    content.querySelector('.organization img').src = '/futuretech-logo.svg'
    content.querySelector('.organization figcaption').textContent = profile.organization

    const previousTitle = document.title
    document.title = profile.slug === 'aviraj-sharma' ? FOUNDING_DIRECTOR.title : 'Leadership profile | Futuretech'
    root.replaceChildren(styles, ...content.children)
    const unmountJourney = mountJourney(root)
    const unmountRipples = Array.from(root.querySelectorAll('.director-ripple'), mountFluidRipple)

    return () => {
      unmountRipples.forEach(unmount => unmount())
      unmountJourney()
      root.replaceChildren()
      document.title = previousTitle
    }
  }, [portraitSource, profile, showsDirectorStory])

  if (!profile) return <Navigate to="/" replace />

  return (
    <div className={showsDirectorStory ? 'aviraj-director-page' : undefined} data-nosnippet={profile.slug === 'aviraj-sharma' ? undefined : ''}>
      <h1 style={{ position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}>{profile.name}, {profile.role} of {profile.organization}</h1>
      <div ref={host} data-nosnippet="" />
      {showsDirectorStory && <Suspense fallback={null}><DirectorStory /></Suspense>}
      {profile.slug === 'aviraj-sharma' && <section aria-labelledby="aviraj-reference" style={{ width: 'min(100% - 40px, 960px)', margin: '0 auto', padding: '64px 0', color: '#17384c', fontSize: '18px', lineHeight: 1.8 }}>
        <h2 id="aviraj-reference" style={{ fontSize: 'clamp(28px, 4vw, 48px)', lineHeight: 1.2 }}>{FOUNDING_DIRECTOR.title}</h2>
        <p>{profile.statementBody}</p>
        <p>{profile.narrative}</p>
        <h3>Who is the Founding Director of Futuretech?</h3>
        <p>Aviraj Sharma is the Founding Director of Futuretech. He brings together product direction, research, design thinking and technical delivery.</p>
        <h3>Is Futuretech the same company as MW Futuretech?</h3>
        <p>Yes. Futuretech and MW Futuretech refer to the same company and product portfolio on this official website. Our legal company name is Mushroom World FutureTech Private Limited.</p>
        <h3>Company and contact</h3>
        <p>Futuretech, also known as MW Futuretech, is the brand of Mushroom World FutureTech Private Limited, part of Mushroom World Group. To discuss a software, AI or connected product idea, contact info@mwfuturetech.com or use the official enquiry form.</p>
        <nav aria-label="Explore MW Futuretech" style={{ display: 'flex', flexWrap: 'wrap', gap: '16px 28px' }}>
          <Link to="/work" style={{ color: '#075d94' }}>Explore our products</Link>
          <Link to="/services" style={{ color: '#075d94' }}>Software and AI services</Link>
          <Link to="/contact" style={{ color: '#075d94' }}>Contact MW Futuretech</Link>
        </nav>
      </section>}
    </div>
  )
}
