import { useEffect, useRef, useState } from 'react'
import showreelMp4 from '../imports/hero-showreel.mp4'
import showreelWebm from '../imports/hero-showreel.webm'
import showreelPoster from '../imports/hero-showreel-poster.jpg'

// Muted looping showreel (autoplay needs muted). It plays only while on screen, pauses while a
// fine pointer hovers it (and resumes on leave unless the visitor pressed pause), and has a
// pause/play control. With reduced motion it stays on the poster (a frame of the OneRAK chapter)
// and the control is not shown. preload="auto" because it sits in the hero, above the fold.
type Props = { label: string; pauseLabel: string; playLabel: string }

export default function HeroShowreel({ label, pauseLabel, playLabel }: Props) {
  const ref = useRef<HTMLVideoElement>(null)
  const state = useRef({ inView: false, hover: false, userPaused: false })
  const [userPaused, setUserPaused] = useState(false)
  const [reduced, setReduced] = useState(false)

  const sync = () => {
    const el = ref.current
    if (!el) return
    const s = state.current
    if (s.inView && !s.hover && !s.userPaused) el.play().catch(() => {})
    else el.pause()
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setReduced(true); el.pause(); return }
    if (typeof IntersectionObserver === 'undefined') { state.current.inView = true; sync(); return }
    const io = new IntersectionObserver(([e]) => { state.current.inView = e.isIntersecting; sync() }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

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
    <div className="showreel" onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <video ref={ref} aria-label={label} poster={showreelPoster} muted loop playsInline preload="auto" disablePictureInPicture>
        <source src={showreelWebm} type="video/webm" />
        <source src={showreelMp4} type="video/mp4" />
      </video>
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
