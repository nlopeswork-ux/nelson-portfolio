import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import showreelMp4 from '../imports/hero-showreel.mp4'
import showreelWebm from '../imports/hero-showreel.webm'
import showreelPoster from '../imports/hero-showreel-poster.jpg'

// Muted looping showreel (autoplay needs muted). It plays only while on screen and has a
// pause/play control; hovering it does nothing. With reduced motion it stays on the poster (a frame of the OneRAK chapter)
// and the control is not shown. preload="auto" because it sits in the hero, above the fold.
// `reveal` adds the hero entrance ("the dot opens the work") and the recede on scroll.
type Props = { label: string; pauseLabel: string; playLabel: string; reveal?: boolean }

const REVEAL_START_MS = 300 // matches the delay of the clip circle in index.css

export default function HeroShowreel({ label, pauseLabel, playLabel, reveal = false }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const ref = useRef<HTMLVideoElement>(null)
  const state = useRef({ inView: false, userPaused: false, revealed: !reveal })
  const [userPaused, setUserPaused] = useState(false)
  const [reduced, setReduced] = useState(false)

  const retries = useRef({ n: 0, timer: 0 })

  // Safari refuses play() while the video is not visible, and during the reveal the clip
  // circle is still closed: retry every 250 ms (up to ~5 s) until the circle has opened.
  const sync = () => {
    const el = ref.current
    if (!el) return
    const s = state.current
    const r = retries.current
    clearTimeout(r.timer)
    if (s.revealed && s.inView && !s.userPaused) {
      if (el.paused) el.play().then(() => { r.n = 0 }, () => { if (r.n++ < 20) r.timer = window.setTimeout(sync, 250) })
    } else if (!el.paused) el.pause()
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setReduced(true); el.pause(); return }
    // A refused or interrupted play() (Safari energy saver, a page restored from the back/forward
    // cache, a background tab) used to leave the poster up for good: try again when the video can
    // play, when the page is shown again, and on the first interaction.
    el.muted = true; el.defaultMuted = true; el.setAttribute('muted', '')
    const retry = () => { if (!document.hidden) sync() }
    const media = ['loadeddata', 'canplay'] as const
    const page = ['pointerdown', 'keydown', 'touchstart'] as const
    media.forEach(t => el.addEventListener(t, retry))
    page.forEach(t => window.addEventListener(t, retry, { passive: true }))
    window.addEventListener('pageshow', retry)
    document.addEventListener('visibilitychange', retry)
    const unlisten = () => {
      media.forEach(t => el.removeEventListener(t, retry))
      page.forEach(t => window.removeEventListener(t, retry))
      window.removeEventListener('pageshow', retry)
      document.removeEventListener('visibilitychange', retry)
    }
    // Playback starts together with the reveal, not behind the closed circle.
    const timer = state.current.revealed ? 0 : window.setTimeout(() => { state.current.revealed = true; sync() }, REVEAL_START_MS)
    if (typeof IntersectionObserver === 'undefined') { state.current.inView = true; sync(); return () => { clearTimeout(timer); unlisten() } }
    const io = new IntersectionObserver(([e]) => { state.current.inView = e.isIntersecting; sync() }, { threshold: 0.2 })
    // Observe the slot, not the video: the closed clip circle would report the video as off screen.
    io.observe(rootRef.current ?? el)
    return () => { clearTimeout(timer); clearTimeout(retries.current.timer); io.disconnect(); unlisten() }
  }, [])

  // The ring has to end on the edge of the clip circle: circle(72%) is measured against the
  // slot's diagonal over √2, so the diameter follows the slot's size.
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!reveal || !root || typeof ResizeObserver === 'undefined') return
    const measure = () => root.style.setProperty('--reveal-d', `${(2 * 0.72 * Math.hypot(root.offsetWidth, root.offsetHeight)) / Math.SQRT2}px`)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    return () => ro.disconnect()
  }, [reveal])

  // The work recedes as the page leaves it: 0 to 60% of the viewport height, wide screens only.
  useEffect(() => {
    const root = rootRef.current
    if (!reveal || !root || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const wide = window.matchMedia('(min-width: 821px)')
    let frame = 0
    const apply = () => {
      frame = 0
      const p = wide.matches ? Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.6))) : 0
      root.style.transform = p ? `scale(${1 - 0.1 * p})` : ''
      root.style.opacity = p ? String(1 - 0.35 * p) : ''
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(apply) }
    apply()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [reveal])

  const toggle = () => {
    const s = state.current
    s.userPaused = !s.userPaused
    setUserPaused(s.userPaused)
    sync()
  }

  return (
    <div ref={rootRef} className={reveal ? 'showreel showreel--reveal' : 'showreel'}>
      <div className="showreel-clip">
        <video ref={ref} aria-label={label} poster={showreelPoster} muted loop playsInline preload="auto" disablePictureInPicture>
          <source src={showreelWebm} type="video/webm" />
          <source src={showreelMp4} type="video/mp4" />
        </video>
      </div>
      {reveal && (
        <span className="showreel-fx" aria-hidden="true">
          <span className="showreel-ring" />
          <span className="showreel-seed" />
        </span>
      )}
      {!reduced && (
        <button type="button" className="showreel-toggle" onClick={toggle} aria-label={userPaused ? playLabel : pauseLabel}>
          <span aria-hidden="true">
            {userPaused
              ? <svg width="14" height="14" viewBox="0 0 14 14"><path d="M4 2.4v9.2a.8.8 0 0 0 1.2.7l7.3-4.6a.8.8 0 0 0 0-1.4L5.2 1.7A.8.8 0 0 0 4 2.4z" /></svg>
              : <svg width="14" height="14" viewBox="0 0 14 14"><rect x="2.5" y="2" width="3" height="10" rx="1" /><rect x="8.5" y="2" width="3" height="10" rx="1" /></svg>}
          </span>
        </button>
      )}
    </div>
  )
}
