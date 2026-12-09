import { useSiteSettings } from '../lib/siteApi.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion } from 'motion/react'
import { getDirectorProfile } from '../data/directors'
import './DirectorPage.css'

gsap.registerPlugin(ScrollTrigger)

const ELFSIGHT_PLATFORM_ORIGIN = 'https://elfsightcdn.com'
const ELFSIGHT_PLATFORM_SRC = 'https://elfsightcdn.com/platform.js'
const AVIRAJ_LINKEDIN_FEED_ID = '115030ed-f866-4296-8d18-dd283d434ede'

const sectionReveal = {
  initial: { opacity: 0, y: 32 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
}

function clampNumber(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function renderRevealWords(text, keyPrefix) {
  return text.split(' ').map((word, index) => (
    <span className="director-hero__statement-word-clip" key={`${keyPrefix}-${word}-${index}`}>
      <span className="director-hero__statement-word">{word}</span>
    </span>
  ))
}

// Measures where a single-line name actually ends so the ghost headline can clear it.
function measureNameBottom(element) {
  if (typeof document === 'undefined' || !element) return 0

  const canvas = measureNameBottom.canvas ?? (measureNameBottom.canvas = document.createElement('canvas'))
  const context = canvas.getContext('2d')
  if (!context) return 0

  const styles = getComputedStyle(element)
  const lineHeight = parseFloat(styles.lineHeight) || element.getBoundingClientRect().height
  const fontSize = parseFloat(styles.fontSize) || lineHeight
  context.font = `${styles.fontWeight} ${fontSize}px ${styles.fontFamily}`
  const metrics = context.measureText(element.textContent ?? '')
  const baseline = (lineHeight - (metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent)) / 2 + metrics.fontBoundingBoxAscent
  const inkBottom = baseline + metrics.actualBoundingBoxDescent
  const nameTop = parseFloat(styles.top)

  if (!Number.isFinite(nameTop) || !Number.isFinite(inkBottom)) return 0

  return nameTop + lineHeight + inkBottom - (metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent)
}

function createHeroLayout(containerRect, viewportHeight, headerBottom = 0, nameBottom = 0) {
  const safeWidth = Math.max(containerRect.width || 0, 320)
  const safeTop = Math.max(containerRect.top || 0, 0)
  const availableHeight = clampNumber(viewportHeight - safeTop, 460, 980)
  const heroHeight = clampNumber(availableHeight, 460, 980)
  const heroNameSize = clampNumber(Math.min(safeWidth * 0.235, heroHeight * 0.305), 86, 230)
  const textInset = clampNumber(safeWidth * 0.085, 24, 132)
  const estimatedHeaderBottom = clampNumber(safeWidth * 0.015, 12, 20) + 64
  const headerClearance = Math.max(headerBottom, estimatedHeaderBottom) + clampNumber(safeWidth * 0.012, 10, 18)
  const firstTop = clampNumber(Math.max(heroHeight * 0.035, headerClearance), 18, 132)
  const lineGap = clampNumber(heroNameSize * 0.92, 82, 224)
  const heroImageWidth = clampNumber(Math.min(safeWidth * 0.46, heroHeight * 0.7) * 1.2, 288, 672)
  const aboutTitleSize = clampNumber(heroNameSize * 0.42, 34, 96)
  // Keep the ghost headline just below the name instead of running through it.
  const aboutTitleTop = clampNumber(
    nameBottom ? nameBottom + heroHeight * 0.075 : heroHeight * 0.25,
    104,
    heroHeight - aboutTitleSize,
  )

  return {
    '--director-hero-height': `${heroHeight.toFixed(2)}px`,
    '--director-hero-name-size': `${heroNameSize.toFixed(2)}px`,
    '--director-hero-letter-spacing': `${(-heroNameSize * 0.018).toFixed(2)}px`,
    '--director-hero-first-top': `${firstTop.toFixed(2)}px`,
    '--director-hero-last-top': `${(firstTop + lineGap).toFixed(2)}px`,
    '--director-hero-text-inset': `${textInset.toFixed(2)}px`,
    '--director-hero-image-width': `${heroImageWidth.toFixed(2)}px`,
    '--director-hero-image-offset': `${(-heroImageWidth / 2).toFixed(2)}px`,
    '--director-about-title-top': `${aboutTitleTop.toFixed(2)}px`,
    '--director-about-title-size': `${aboutTitleSize.toFixed(2)}px`,
  }
}

function injectHeadLink(rel, href, as) {
  if (typeof document === 'undefined') return
  if (document.querySelector(`link[rel="${rel}"][href="${href}"]`)) return

  const linkElement = document.createElement('link')
  linkElement.rel = rel
  linkElement.href = href

  if (as) {
    linkElement.as = as
  }

  if (rel === 'preconnect') {
    linkElement.crossOrigin = 'anonymous'
  }

  document.head.appendChild(linkElement)
}

function DirectorLinkedInFeed() {
  useEffect(() => {
    if (typeof document === 'undefined') return undefined

    injectHeadLink('dns-prefetch', ELFSIGHT_PLATFORM_ORIGIN)
    injectHeadLink('preconnect', ELFSIGHT_PLATFORM_ORIGIN)
    injectHeadLink('preload', ELFSIGHT_PLATFORM_SRC, 'script')

    const existingScript = document.querySelector(`script[src="${ELFSIGHT_PLATFORM_SRC}"]`)

    if (existingScript) return undefined

    const scriptElement = document.createElement('script')
    scriptElement.src = ELFSIGHT_PLATFORM_SRC
    scriptElement.async = true
    scriptElement.fetchPriority = 'high'
    document.body.appendChild(scriptElement)

    return undefined
  }, [])

  return (
    <section className="director-section director-linkedin-feed" aria-label="LinkedIn feed">
      <motion.div className="director-linkedin-feed__shell" {...sectionReveal}>
        <div className="director-linkedin-feed__widget">
          <div
            className={`elfsight-app-${AVIRAJ_LINKEDIN_FEED_ID}`}
          />
        </div>
      </motion.div>
    </section>
  )
}

export default function DirectorPage() {
  const { directorname = '' } = useParams()
  const profile = getDirectorProfile(directorname)
  const { photos } = useSiteSettings()
  const portrait = profile && (photos[profile.name] || profile.image)
  const isAvirajProfile = profile?.slug === 'aviraj-sharma'
  const heroRef = useRef(null)
  const firstNameRef = useRef(null)
  const lastNameRef = useRef(null)
  const portraitRef = useRef(null)
  const aboutTitleRef = useRef(null)
  const heroStatementRef = useRef(null)
  const [heroLayout, setHeroLayout] = useState({})
  const hasMeasuredHero = Object.keys(heroLayout).length > 0

  useEffect(() => {
    if (!profile) return undefined

    const previousTitle = document.title
    document.title = profile.slug === 'aviraj-sharma' ? 'Aviraj Sharma, Director at MW Futuretech' : 'Leadership profile | MW Futuretech'

    return () => {
      document.title = previousTitle
    }
  }, [profile])

  useLayoutEffect(() => {
    if (typeof window === 'undefined' || !heroRef.current) return undefined

    let frameId = 0
    const heroElement = heroRef.current

    const syncHeroLayout = () => {
      window.cancelAnimationFrame(frameId)
      frameId = window.requestAnimationFrame(() => {
        const headerBottom = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0
        const nextLayout = createHeroLayout(
          heroElement.getBoundingClientRect(),
          window.innerHeight,
          headerBottom,
          measureNameBottom(lastNameRef.current),
        )

        setHeroLayout((currentLayout) => {
          const hasChanged = Object.keys(nextLayout).some(
            (key) => currentLayout[key] !== nextLayout[key],
          )

          return hasChanged ? nextLayout : currentLayout
        })
      })
    }

    syncHeroLayout()

    const resizeObserver = new ResizeObserver(() => {
      syncHeroLayout()
    })

    const headerElement = document.querySelector('.site-header')

    resizeObserver.observe(heroElement)

    if (headerElement) {
      resizeObserver.observe(headerElement)
    }
    window.addEventListener('resize', syncHeroLayout)

    return () => {
      window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      window.removeEventListener('resize', syncHeroLayout)
    }
  }, [])

  useLayoutEffect(() => {
    if (
      typeof window === 'undefined' ||
      !hasMeasuredHero ||
      !heroRef.current ||
      !firstNameRef.current ||
      !lastNameRef.current ||
      !portraitRef.current ||
      !aboutTitleRef.current ||
      !heroStatementRef.current
    ) {
      return undefined
    }

    const heroElement = heroRef.current
    const firstNameElement = firstNameRef.current
    const lastNameElement = lastNameRef.current
    const portraitElement = portraitRef.current
    const aboutTitleElement = aboutTitleRef.current
    const heroStatementElement = heroStatementRef.current
    const statementWordElements = gsap.utils.toArray(
      '.director-hero__statement-word',
      heroStatementElement,
    )
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      gsap.set(aboutTitleElement, { autoAlpha: 1, opacity: 0.1, y: 0, scale: 0.98 })
      gsap.set(heroStatementElement, { autoAlpha: 1, y: 0, clipPath: 'none' })
      gsap.set(statementWordElements, { yPercent: 0, opacity: 1 })
      return undefined
    }

    const context = gsap.context(() => {
      const getPinnedTop = () => {
        const pageElement = heroElement.closest('.director-page')
        const pagePaddingTop = pageElement ? parseFloat(getComputedStyle(pageElement).paddingTop) : 0

        return Math.max(0, Math.round(pagePaddingTop || heroElement.getBoundingClientRect().top))
      }
      const getScrollDistance = () => Math.max(window.innerHeight * 2.55, 1180)
      const getHeroTravel = (ratio) => heroElement.getBoundingClientRect().height * ratio
      const getStatementTravel = () => Math.min(heroElement.getBoundingClientRect().height * 0.34, 260)

      gsap.set([firstNameElement, lastNameElement, portraitElement, aboutTitleElement, heroStatementElement], {
        clearProps: 'transform,opacity,visibility,clipPath',
      })
      gsap.set(aboutTitleElement, {
        autoAlpha: 0,
        y: () => getHeroTravel(0.34),
        scale: 0.96,
      })
      gsap.set(heroStatementElement, {
        autoAlpha: 0,
        y: () => getStatementTravel(),
        clipPath: 'inset(100% 0% 0% 0%)',
      })
      gsap.set(statementWordElements, {
        yPercent: 115,
        opacity: 0,
      })

      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: heroElement,
          start: () => `top top+=${getPinnedTop()}`,
          end: () => `+=${getScrollDistance()}`,
          scrub: 0.85,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      })
        .to(firstNameElement, {
          y: () => -getHeroTravel(1.08),
          opacity: 0.08,
          duration: 0.45,
        }, 0)
        .to(lastNameElement, {
          y: () => -getHeroTravel(0.46),
          opacity: 0.26,
          duration: 0.46,
        }, 0)
        .to(lastNameElement, {
          y: () => -getHeroTravel(0.82),
          opacity: 0.08,
          duration: 0.24,
        }, 0.46)
        .to(aboutTitleElement, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.3,
        }, 0.22)
        .to(aboutTitleElement, {
          opacity: 0.1,
          y: 0,
          scale: 0.98,
          duration: 0.28,
        }, 0.58)
        .to(heroStatementElement, {
          autoAlpha: 1,
          y: 0,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.34,
        }, 0.58)
        .to(statementWordElements, {
          yPercent: 0,
          opacity: 1,
          duration: 0.52,
          stagger: {
            each: 0.018,
            from: 'start',
          },
        }, 0.62)

      ScrollTrigger.refresh()
    }, heroElement)

    return () => {
      context.revert()
    }
  }, [hasMeasuredHero, profile?.slug])

  if (!profile) {
    return <Navigate to="/" replace />
  }

  return (
    <div data-nosnippet={isAvirajProfile ? undefined : ""} className={`director-page${isAvirajProfile ? ' director-page--aviraj' : ''}`}>
      <h1 className="director-page__sr-only">{profile.name}</h1>

      <section ref={heroRef} className="director-section director-hero" style={heroLayout}>
        <p ref={firstNameRef} className="director-hero__name director-hero__name--first" aria-hidden="true">
          {profile.firstName}
        </p>

        <div ref={portraitRef} className="director-portrait director-portrait--hero">
          <img
            src={portrait}
            alt={`${profile.name} portrait`}
            loading="eager"
            decoding="async"
            onLoad={() => {
              ScrollTrigger.refresh()
            }}
          />
        </div>

        <div className="director-hero__about-anchor" aria-hidden="true">
          <p ref={aboutTitleRef} className="director-hero__about-title">
            {profile.ghostHeadline}
          </p>
        </div>

        <div className="director-hero__copy">
          <p ref={heroStatementRef} className="director-story__statement director-hero__statement">
            <span className="director-story__accent">
              {renderRevealWords(profile.statementLead, 'hero-lead')}
            </span>{' '}
            <span className="director-story__muted">
              {renderRevealWords(profile.statementBody, 'hero-body')}
            </span>
          </p>
        </div>

        <p
          ref={lastNameRef}
          className="director-hero__name director-hero__name--last"
          aria-hidden="true"
        >
          {profile.lastName}
        </p>

        <div className="director-section__mist" aria-hidden="true" />
      </section>

      {isAvirajProfile ? (
        <>
          <section className="director-reference" aria-labelledby="aviraj-role">
            <p className="director-story__eyebrow">Leadership / MW Futuretech</p>
            <h2 id="aviraj-role">Aviraj Sharma, Director at MW Futuretech</h2>
            <p>Aviraj Sharma is a Director at MW Futuretech, a Mushroom World Group company. His published focus brings together research, product direction, design thinking and technical delivery.</p>
            <h3>From an idea to a considered product</h3>
            <p>Good product direction starts with the problem: who needs help, what gets in their way and what a useful first release should do. Clear priorities and short feedback loops help turn an ambitious concept into work a team can test and improve.</p>
            <p>MW Futuretech connects software, AI and the physical world. Explore the company’s published portfolio, including MIRA AI, Algae Tree, DTPS, Canact, Mayalogy and Talio, for the scope of each product.</p>
            <h3>Company and contact</h3>
            <p>MW Futuretech is the brand of Mushroom World FutureTech Private Limited, part of Mushroom World Group. To discuss a project or request company information, use the official enquiry form or email info@mwfuturetech.com.</p>
            <nav aria-label="Explore MW Futuretech"><Link to="/work">Explore our products</Link><Link to="/services">Software and AI services</Link><Link to="/contact">Contact MW Futuretech</Link></nav>
          </section>
          <DirectorLinkedInFeed />
        </>
      ) : (
        <section className="director-section director-story" aria-label="Director statement">
          <motion.div className="director-portrait director-portrait--story" {...sectionReveal}>
            <img src={portrait} alt="" loading="lazy" decoding="async" aria-hidden="true" />
          </motion.div>

          <motion.div className="director-story__copy" {...sectionReveal}>
            <p className="director-story__eyebrow">
              {profile.role} / {profile.organization}
            </p>
            <p className="director-story__narrative">{profile.narrative}</p>
          </motion.div>
        </section>
      )}
    </div>
  )
}
