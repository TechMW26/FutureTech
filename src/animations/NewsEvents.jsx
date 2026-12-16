import { useEffect, useRef, useState } from 'react'
import NewsJournal from './NewsJournal'
import './NewsEvents.css'

// The last usable frame still shows the hands. Cache the compressed files so
// remounts share downloads without keeping the decoded bitmaps in memory.
const LAST_HANDS_FRAME = 48
let frameDownloads

function downloadScrollFrames() {
  frameDownloads ??= (async () => {
    const response = await fetch('/videos/hands-frames/manifest.json')
    if (!response.ok) throw new Error('Could not load the hero frame manifest')
    const { count } = await response.json()
    const downloads = Array.from({ length: Math.min(count, LAST_HANDS_FRAME + 1) }, async (_, index) => {
      const name = String(index).padStart(3, '0')
      const frame = await fetch(`/videos/hands-frames/${name}.png`)
      if (!frame.ok) throw new Error(`Could not load hero frame ${name}`)
      return frame.blob()
    })
    Promise.all(downloads).catch(() => { frameDownloads = undefined })
    return downloads
  })().catch(error => {
    frameDownloads = undefined
    throw error
  })
  return frameDownloads
}

/**
 * Sticky hero where the human/robot handshake plays once, then scrubs on scroll.
 *
 * Smoothness notes:
 * - Scrubbing draws pre-decoded bitmaps (ImageBitmaps), never `getImageData`,
 *   so no frame pays the cost of a GPU→CPU canvas readback.
 * - Scrubbing waits until every frame is decoded, so the first scroll can't
 *   play a partly-loaded sequence.
 * - During playback the clip is drawn straight to the canvas at video frame
 *   rate (no per-frame pixel pass).
 */
export default function NewsEvents() {
  const video = useRef(null)
  const track = useRef(null)
  const canvas = useRef(null)
  const [introComplete, setIntroComplete] = useState(false)
  const [ready, setReady] = useState(false)
  const [scrubReady, setScrubReady] = useState(false)

  useEffect(() => {
    const media = video.current, surface = canvas.current
    const ctx = surface.getContext('2d', { alpha: true })
    let introElapsed = false
    let introTimer
    // Give the heading a paint before starting the text-only interval.
    let introFrame = window.requestAnimationFrame(() => {
      introFrame = window.requestAnimationFrame(() => {
        introTimer = window.setTimeout(() => {
          introElapsed = true
          setIntroComplete(true)
          if (ctx) start()
        }, 450)
      })
    })
    const cancelIntro = () => {
      window.cancelAnimationFrame(introFrame)
      window.clearTimeout(introTimer)
    }
    if (!ctx) return cancelIntro
    // The fingertips reach their closest point at this frame in the supplied clip.
    const contactTime = 3.65
    let phase = 'approach'
    let started = false
    let holdScroll = 0
    let scrollProgress = 0
    let disposed = false
    let scrollFrames = []
    let lastScrollFrame = -1
    let scrubPending = false
    const prepareFrames = async () => {
      const downloads = await downloadScrollFrames()
      if (disposed) return
      const decoded = await Promise.allSettled(downloads.map(async download => {
        const blob = await download
        return disposed ? null : createImageBitmap(blob)
      }))
      const usable = decoded.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : [])
      if (disposed || usable.length !== downloads.length) usable.forEach(image => image.close())
      else {
        scrollFrames = usable
        setScrubReady(true)
        // If the reader already scrolled while the frames were decoding, paint now.
        if (scrubPending && lastScrollFrame !== 0) paintScrollFrame(0)
      }
    }
    prepareFrames().catch(() => {})
    const paintScrollFrame = (index) => {
      const image = scrollFrames[index]
      if (!image || index === lastScrollFrame) return
      lastScrollFrame = index
      ctx.clearRect(0, 0, surface.width, surface.height)
      ctx.drawImage(image, 0, 0, surface.width, surface.height)
      setReady(true)
    }
    let frame = 0
    function start() {
      if (!introElapsed || started || media.readyState < 1) return
      started = true
      media.currentTime = 1.5
      media.play().catch(() => {
        if (disposed) return
        media.currentTime = contactTime
        phase = 'hold'
        holdScroll = window.scrollY
      })
    }
    const updateScroll = () => {
      if (phase === 'approach') return
      const distance = window.scrollY - holdScroll
      if (phase === 'hold' && distance <= 0) return
      phase = 'scroll'
      const available = Math.max(window.innerHeight * .5,
        (track.current?.getBoundingClientRect().bottom ?? window.innerHeight * 2) + window.scrollY - window.innerHeight - holdScroll)
      scrollProgress = Math.max(0, Math.min(1, distance / available))
      scrubPending = true
    }
    media.addEventListener('loadedmetadata', start)
    window.addEventListener('scroll', updateScroll, { passive: true })
    window.addEventListener('resize', updateScroll)
    let lastTime = -1
    const draw = () => {
      // Never let the clip run into its blank tail, even before the pause lands.
      if (phase === 'approach' && media.currentTime >= contactTime) {
        media.pause()
        media.currentTime = contactTime
        phase = 'hold'
        holdScroll = window.scrollY
      }
      if (phase !== 'approach') {
        if (scrollFrames.length) paintScrollFrame(Math.round(scrollProgress * (scrollFrames.length - 1)))
      } else if (started && !media.seeking && media.readyState >= 2 && media.currentTime !== lastTime) {
        lastTime = media.currentTime
        ctx.clearRect(0, 0, surface.width, surface.height)
        ctx.drawImage(media, 0, 0, surface.width, surface.height)
        setReady(true)
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      disposed = true
      scrollFrames.forEach(image => image.close())
      cancelIntro()
      cancelAnimationFrame(frame)
      media.pause()
      media.removeEventListener('loadedmetadata', start)
      window.removeEventListener('scroll', updateScroll)
      window.removeEventListener('resize', updateScroll)
    }
  }, [])

  return (
    <div className="news-page">
      <div ref={track} className="news-hero-track">
        <section className={`news-hero${introComplete ? ' is-intro-complete' : ''}${ready ? ' is-ready' : ''}${scrubReady ? ' is-scrub-ready' : ''}`} aria-labelledby="news-title">
          <video ref={video} className="news-video" src="/videos/human-robot-hands.mp4" poster="/images/hands-poster.jpg" muted playsInline preload="auto" aria-hidden="true" />
          <div className="news-type">
            <h1 id="news-title">Human ideas.<br /><span>Extraordinary</span><br /><em>connections.</em></h1>
            <p className="news-tagline">The future is a conversation.</p>
          </div>
          <canvas ref={canvas} className="news-hands" width={1280} height={720} aria-hidden="true" />
        </section>
      </div>
      <NewsJournal />
    </div>
  )
}
