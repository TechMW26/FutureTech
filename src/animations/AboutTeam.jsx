import { useSiteSettings } from '../lib/siteApi.js'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { TEAM } from '../data/team'
import './AboutTeam.css'

const AUTO_ADVANCE_MS = 4200

function getVisibleCount() {
  if (typeof window === 'undefined') return 5
  if (window.innerWidth >= 1200) return 5
  if (window.innerWidth >= 761) return 3
  if (window.innerWidth >= 580) return 2
  return 1
}

export default function AboutTeam() {
  const rail = useRef(null)
  const inView = useInView(rail, { amount: 0.25 })
  const reducedMotion = useReducedMotion()
  const [firstPosition, setFirstPosition] = useState(0)
  const [visibleCount, setVisibleCount] = useState(getVisibleCount)
  const [active, setActive] = useState(null)
  const [hovering, setHovering] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)
  const [paused, setPaused] = useState(false)
  const { photos } = useSiteSettings()
  const canRotate = TEAM.length > 1
  const visible = Math.min(visibleCount, TEAM.length)

  useEffect(() => {
    const update = () => setVisibleCount(getVisibleCount())
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    if (!canRotate || !inView || reducedMotion || paused || hovering || focusWithin || active !== null) return

    const timer = window.setInterval(() => {
      if (!document.hidden) setFirstPosition(position => position + 1)
    }, AUTO_ADVANCE_MS)
    return () => window.clearInterval(timer)
  }, [active, canRotate, focusWithin, hovering, inView, paused, reducedMotion])

  function moveBy(step) {
    setActive(null)
    setFirstPosition(position => position + step)
  }

  function tilt(event) {
    if (event.pointerType !== 'mouse' || reducedMotion) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    event.currentTarget.style.setProperty('--team-x', `${(x - .5) * 3}deg`)
    event.currentTarget.style.setProperty('--team-y', `${(.5 - y) * 2}deg`)
    event.currentTarget.style.setProperty('--team-light', `${x * 100}%`)
  }

  if (!TEAM.length) return null

  // Keep one card outside each edge so either direction can slide in, including at the wrap.
  const buffer = canRotate ? 1 : 0
  const positions = Array.from({ length: visible + buffer * 2 }, (_, index) => firstPosition + index - buffer)
  const expandedSlot = active === null ? -1 : active - firstPosition
  const extraWidth = visible > 1 && expandedSlot >= 0 && expandedSlot < visible ? 0.65 : 0

  return (
    <section className="people-gallery" aria-labelledby="people-gallery-title">
      <header className="people-gallery-heading" data-about-reveal>
        <span className="about-kicker">THE MINDS BEHIND THE MOMENTUM</span>
        <h2 id="people-gallery-title">Good people.<br /><span>Extraordinary possibilities.</span></h2>
        <p>Different perspectives. A shared curiosity.</p>
      </header>
      <div role="group" aria-roledescription="carousel" aria-label="Team members">
        <div
          ref={rail}
          className="people-gallery-rail"
          style={{ '--card-width-units': visible + extraWidth }}
          onFocus={() => setFocusWithin(true)}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocusWithin(false)
          }}
          onPointerEnter={event => {
            if (event.pointerType === 'mouse') setHovering(true)
          }}
          onPointerLeave={event => {
            if (event.pointerType === 'mouse') setHovering(false)
          }}
        >
          {positions.map(position => {
            const slot = position - firstPosition
            const index = ((position % TEAM.length) + TEAM.length) % TEAM.length
            const member = TEAM[index]
            const portraitOverride = photos[member.name]
            const portraitFraming = portraitOverride ? undefined : member.portraitFraming
            const expanded = active === position
            const slotStyle = {
              '--slot': slot > expandedSlot ? slot + extraWidth : slot,
              '--span': expanded ? 1 + extraWidth : 1,
            }

            return (
              <div className="people-gallery-slot" key={position} style={slotStyle} inert={slot < 0 || slot >= visible}>
                <button
                  className={`people-gallery-card${expanded ? ' is-active' : ''}`}
                  type="button"
                  aria-label={`${member.name}, ${member.role}`}
                  aria-expanded={expanded}
                  aria-controls={`team-detail-${position}`}
                  aria-describedby={expanded ? `team-detail-${position}` : undefined}
                  onPointerEnter={event => {
                    if (event.pointerType === 'mouse') setActive(position)
                  }}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(expanded ? null : position)}
                  onPointerMove={tilt}
                  onPointerLeave={event => {
                    event.currentTarget.style.setProperty('--team-x', '0deg')
                    event.currentTarget.style.setProperty('--team-y', '0deg')
                    if (event.pointerType === 'mouse' && event.currentTarget !== document.activeElement) setActive(null)
                  }}
                >
                  <span
                    className={`team-card-photo${portraitFraming ? ' team-card-photo--reframed' : ''}`}
                    style={portraitFraming && {
                      '--portrait-height': portraitFraming.height,
                      '--portrait-eye-line': portraitFraming.eyeLine,
                      '--portrait-aspect-ratio': portraitFraming.aspectRatio,
                    }}
                    aria-hidden="true"
                  >
                    <img src={portraitOverride || member.img} alt="" width="420" height="630" loading="lazy" decoding="async" />
                  </span>
                  <span className="team-card-gloss" aria-hidden="true" />
                  <span className="team-card-top">
                    <span>MW / {String(index + 1).padStart(2, '0')}</span>
                    <span className="team-card-symbol" aria-hidden="true">
                      <svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="18" /><ellipse cx="24" cy="24" rx="9" ry="18" /><path d="M6 24h36M10 13c8 6 20 6 28 0M10 35c8-6 20-6 28 0" /></svg>
                    </span>
                  </span>
                  <span className="team-card-bottom">
                    <span className="team-card-role">{member.role}</span>
                    <span className="team-card-name">{member.name}</span>
                    <span className="team-card-rule" />
                    <span className="team-card-detail" id={`team-detail-${position}`} aria-hidden={!expanded}>
                      <span className="team-card-phrase">{member.quote.replace(/^"|"$/g, '')}</span>
                      <span className="team-card-copy">{member.bio}</span>
                      <span className="team-card-tags">{member.skills.map(tag => <span key={tag}>{tag}</span>)}</span>
                    </span>
                  </span>
                  <span className="team-card-toggle" aria-hidden="true">{expanded ? '−' : '+'}</span>
                </button>
              </div>
            )
          })}
        </div>
        {canRotate && (
          <div className="people-gallery-controls">
            <button type="button" aria-label="Previous team member" onClick={() => moveBy(-1)}><ChevronLeft size={18} /></button>
            {!reducedMotion && (
              <button type="button" aria-label={paused ? 'Play team rotation' : 'Pause team rotation'} onClick={() => setPaused(value => !value)}>
                {paused ? <Play size={16} /> : <Pause size={16} />}
              </button>
            )}
            <button type="button" aria-label="Next team member" onClick={() => moveBy(1)}><ChevronRight size={18} /></button>
          </div>
        )}
      </div>
    </section>
  )
}
