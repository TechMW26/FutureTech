import { useSiteSettings } from '../lib/siteApi.js'
import { ArrowUpRight } from 'lucide-react'
import { GROUP_URL } from '../data/siteSettings.js'
import { DIRECTOR_PROFILES } from '../data/directors.js'
import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import './About.css'
import DirectorExperience from './DirectorExperience'
import MetalRibbon from './MetalRibbon'
import AboutTeam from './AboutTeam'
import Antigravity from './antigravity'

const clamp = (n) => Math.max(0, Math.min(1, n))

function DirectorPortrait({ shakeel = false }) {
  const track = useRef(null)
  useEffect(() => {
    const element = track.current
    if (!element) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function draw() {
      frame = 0
      const rect = element.getBoundingClientRect()
      const progress = media.matches ? 0 : clamp(-rect.top / Math.max(1, element.offsetHeight - innerHeight))
      const eased = progress * progress * (3 - 2 * progress)
      element.style.setProperty('--portrait-scale', String(1 + eased * (innerWidth < 700 ? .42 : .85)))
      element.style.setProperty('--side-shift', `${eased * (innerWidth < 700 ? 30 : 140)}px`)
      element.style.setProperty('--side-opacity', String(1 - eased * .8))
      element.style.setProperty('--portrait-radius', `${180 - eased * 155}px`)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw) }
    draw()
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    media.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
      media.removeEventListener('change', schedule)
    }
  }, [])
  return (
    <section ref={track} className={`director-story ${shakeel ? 'director-story--card' : ''}`} id={shakeel ? 'shakeel-jamadar' : 'aviraj-sharma'} aria-labelledby="director-name">
      <div className="director-sticky">
        <div className="director-side director-side--left">
          <span className="about-kicker">THE PEOPLE BEHIND THE VISION</span>
          <h2>People.<br />Purpose.<br /><em>Possibility.</em></h2>
        </div>
        <div className="director-portrait">
          <img
            src={shakeel ? '/images/about/shakeel-card.png' : '/images/about/aviraj-sharma.jpeg'}
            alt={shakeel ? 'Shakeel Jamadar, Director' : 'Aviraj Sharma, Founding Director of Futuretech'}
            width={shakeel ? 884 : 1081}
            height={shakeel ? 1316 : 1455}
            loading="lazy"
          />
        </div>
        <div className="director-side director-side--right">
          <span className="about-kicker">{shakeel ? 'DIRECTOR / MW FUTURETECH' : 'FOUNDING DIRECTOR / FUTURETECH'}</span>
          <h3 id="director-name">{shakeel ? <>Shakeel<br />Jamadar</> : <>Aviraj<br />Sharma</>}</h3>
          <p>People, ideas, technology and impact. Building a brighter tomorrow, together.</p>
          <Link className="about-text-link" to="/contact">Start a conversation <ArrowUpRight size={20} aria-hidden="true" /></Link>
        </div>
        <div className="director-signature" aria-hidden="true">
          {shakeel ? 'SHAKEEL JAMADAR' : 'AVIRAJ SHARMA'}
          <span>VISIONARY DIRECTOR</span>
        </div>
      </div>
    </section>
  )
}

export default function About() {
  const root = useRef(null)
  const { photos } = useSiteSettings()
  const { pathname } = useLocation()
  const path = pathname.replace(/\/$/, '')
  const profile = path === '/about/aviraj-sharma' || path === '/about/shakeel-jamadar'
  const shakeel = path.endsWith('shakeel-jamadar')

  useEffect(() => {
    document.title = `${profile ? (shakeel ? 'Shakeel Jamadar' : 'Aviraj Sharma') : 'About us'} — MW Futuretech`
  }, [profile, shakeel])

  useEffect(() => {
    const elements = root.current?.querySelectorAll('[data-about-reveal]')
    if (!elements || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target) }
    }), { threshold: .12 })
    elements.forEach(element => { element.classList.add('will-reveal'); observer.observe(element) })
    return () => observer.disconnect()
  }, [profile, shakeel])

  useEffect(() => {
    const host = root.current?.querySelector('.about-opening-track')
    const backdrop = root.current?.querySelector('.about-continuous')
    const page = root.current
    if (!host || !backdrop || !page) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let currentTurn = 0
    let targetTurn = 0

    const readScroll = () => {
      const p = reduced.matches ? 0 : clamp(-host.getBoundingClientRect().top / Math.max(1, host.offsetHeight - innerHeight))
      // The ring is only on screen while `.about-continuous` scrolls by, so rotate across exactly that span.
      const visibleSpan = Math.max(1, page.querySelector('.about-continuous')?.offsetHeight - innerHeight || 1)
      const pageProgress = reduced.matches ? 0 : clamp(scrollY / visibleSpan)
      return { p, turn: p * 12 + pageProgress * 200 }
    }

    const tick = () => {
      // Ease towards the scroll-derived angle so pointer-wheel steps don't snap the ring.
      const next = currentTurn + (targetTurn - currentTurn) * 0.07
      currentTurn = Math.abs(targetTurn - next) < 0.05 ? targetTurn : next
      backdrop.style.setProperty('--orbit-turn', `${currentTurn.toFixed(3)}deg`)
      frame = currentTurn === targetTurn ? 0 : requestAnimationFrame(tick)
    }

    const schedule = () => {
      targetTurn = readScroll().turn
      if (!frame) frame = requestAnimationFrame(tick)
    }

    const measure = () => {
      const { p, turn } = readScroll()
      targetTurn = currentTurn = turn
      backdrop.style.setProperty('--spread', `${p * 95}px`)
      backdrop.style.setProperty('--orbit-turn', `${currentTurn}deg`)
      backdrop.style.setProperty('--orbit-grow', String(1 + p * .16))
      host.style.setProperty('--copy-lift', `${p * -35}px`)
    }

    addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', measure); reduced.addEventListener('change', measure)
    measure()
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', schedule); removeEventListener('resize', measure); reduced.removeEventListener('change', measure)
    }
  }, [profile])

  return (
    <div className="about-page" ref={root}>
      {profile ? (
        !shakeel ? <DirectorExperience /> : (
          <>
            <div className="director-back">
              <Link to="/about#directors">← All directors</Link>
              <h1>Shakeel Jamadar</h1>
            </div>
            <DirectorPortrait shakeel={shakeel} />
          </>
        )
      ) : (
        <div className="about-continuous">
          <div className="about-shared-backdrop" aria-hidden="true">
            <div className="about-orbit-scene">
              <div className="about-orbit"><i /><i /><i /></div>
              <MetalRibbon />
              <div className="about-orbit-hairline" />
              <div className="about-silk about-silk--one" />
              <div className="about-silk about-silk--two" />
            </div>
          </div>
          <section className="about-opening-track">
            <div className="about-opening" aria-labelledby="about-title">
              <div className="about-opening-copy">
                <p className="about-kicker">MW FUTURETECH / WHO WE ARE</p>
                <h1 id="about-title"><span>Human at heart.</span><span>Future in mind.</span></h1>
                <p className="about-intro">We bring people, design and technology together<br className="desktop-break" /> to turn what’s next into something real.</p>
                <p className="about-group-link"><a href={GROUP_URL}>A Mushroom World Group company</a></p>
                <a className="about-round-link" href="#directors" aria-label="Meet the people behind MW Futuretech">↓</a>
              </div>
            </div>
          </section>

          <section className="about-directors" id="directors" aria-label="Our directors">
            <div className="about-director-cards">
              {Object.values(DIRECTOR_PROFILES).map(director => (
                <Link key={director.slug} to={`/director/${director.slug}`} data-about-reveal aria-label={`Visit ${director.name}’s director profile`}>
                  <div className="director-card-art" data-nosnippet={director.slug === 'aviraj-sharma' ? undefined : ''}>
                    <img
                      src={photos[director.name] || director.heroImage || director.image}
                      alt={`${director.name}, ${director.role} at ${director.organization}`}
                      width="884"
                      height="1316"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <span className="director-card-caption" data-nosnippet={director.slug === 'aviraj-sharma' ? undefined : ''}>
                    <strong>{director.name}</strong>
                    {director.slug === 'aviraj-sharma' && <span>Founding Director of Futuretech</span>}
                    <span>View profile <ArrowUpRight size={12} aria-hidden="true" /></span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
          <AboutTeam />
        </div>
      )}
      <section className="about-outro" data-about-reveal>
        <div className="about-outro-particles" aria-hidden="true">
          <Antigravity
            colors={['#5227FF', '#FF9FFC', '#B497CF']}
            count={1800}
            maxScaleHeight={400}
            magnetRadius={9}
            ringRadius={7}
            particleSize={0.9}
            autoAnimate
            colorMode="conic"
            colorSpeed={0.05}
            particleShape="capsule"
            particleVariance={1}
            fieldStrength={10}
            waveAmplitude={1}
            waveCount={3}
            waveSpeed={0.4}
            rotationSpeed={0}
            pulseSpeed={3}
            depthFactor={1}
            ambient={0.25}
            ambientOpacity={0.48}
            glow={0.18}
            lerpSpeed={0.05}
            interactive
            clickBurst
            intro
            lightMode={false}
          />
        </div>
        <div className="about-outro-copy">
          <span className="about-kicker">THE NEXT CHAPTER</span>
          <h2>Let’s shape it.<br /><span>Together.</span></h2>
          <Link className="about-text-link" to="/contact">Let’s talk <ArrowUpRight size={20} aria-hidden="true" /></Link>
        </div>
      </section>
    </div>
  )
}
