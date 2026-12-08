import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import showreelMp4 from '../imports/hero-showreel.mp4'
import showreelWebm from '../imports/hero-showreel.webm'
import showreelPoster from '../imports/hero-showreel-poster.jpg'

// Muted looping showreel (autoplay needs muted). It plays only while on screen, pauses while a
// fine pointer hovers it (and resumes on leave unless the visitor pressed pause), and has a
// pause/play control. With reduced motion it stays on the poster (a frame of the OneRAK chapter)
// and the control is not shown. preload="auto" because it sits in the hero, above the fold.
// `reveal` adds the hero entrance ("the dot opens the work") and the recede on scroll.
type Props = { label: string; pauseLabel: string; playLabel: string; reveal?: boolean }

const REVEAL_START_MS = 300 // matches the delay of the clip circle in index.css

export default function HeroShowreel({ label, pauseLabel, playLabel, reveal = false }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const ref = useRef<HTMLVideoElement>(null)
  const state = useRef({ inView: false, hover: false, userPaused: false, revealed: !reveal })
  const [userPaused, setUserPaused] = useState(false)
  const [reduced, setReduced] = useState(false)

  const sync = () => {
    const el = ref.current
    if (!el) return
    const s = state.current
    if (s.revealed && s.inView && !s.hover && !s.userPaused) el.play().catch(() => {})
    else el.pause()
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setReduced(true); el.pause(); return }
    // Playback starts together with the reveal, not behind the closed circle.
    const timer = state.current.revealed ? 0 : window.setTimeout(() => { state.current.revealed = true; sync() }, REVEAL_START_MS)
    if (typeof IntersectionObserver === 'undefined') { state.current.inView = true; sync(); return () => clearTimeout(timer) }
    const io = new IntersectionObserver(([e]) => { state.current.inView = e.isIntersecting; sync() }, { threshold: 0.2 })
    // Observe the slot, not the video: the closed clip circle would report the video as off screen.
    io.observe(rootRef.current ?? el)
    return () => { clearTimeout(timer); io.disconnect() }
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

  const finePointer = () => !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
  const onEnter = () => { if (finePointer()) { state.current.hover = true; sync() } }
  const onLeave = () => { if (state.current.hover) { state.current.hover = false; sync() } }
  // The control shows the visitor's choice, not the hover pause: "Pause" keeps it paused after the
  // pointer leaves, "Play" resumes at once (even while hovering).
  const toggle = () => {
    const s = state.current
    s.userPaused = !s.userPaused
    if (!s.userPaused) s.hover = false
    setUserPaused(s.userPaused)
    sync()
  }

  return (
    <div ref={rootRef} className={reveal ? 'showreel showreel--reveal' : 'showreel'} onMouseEnter={onEnter} onMouseLeave={onLeave}>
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
