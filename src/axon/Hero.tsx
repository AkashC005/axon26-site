import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { GoldLights, Logo3D } from './Logo3D'
import { ready } from './Loader'
import { canWebGL, reduced } from './env'

function Ready() {
  const n = useRef(0)
  useFrame(() => { if (++n.current === 3) ready.hero = true })
  return null
}

export default function Hero() {
  const box = useRef<HTMLElement>(null)
  const scroll = useRef(0)
  const [on, setOn] = useState(true)
  const gl = canWebGL()

  useEffect(() => {
    const el = box.current!
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting))
    io.observe(el)
    const set = () => { scroll.current = Math.min(1, Math.max(0, window.scrollY / Math.max(1, el.offsetHeight))) }
    set(); window.addEventListener('scroll', set, { passive: true })
    return () => { io.disconnect(); window.removeEventListener('scroll', set) }
  }, [])

  return (
    <section ref={box} id="top" className="hero" aria-labelledby="hero-h">
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-art" aria-hidden="true">
        {gl
          ? <Canvas frameloop={on ? 'always' : 'never'} dpr={[1, 1.75]} camera={{ position: [0, 0, 6.2], fov: 35 }} gl={{ antialias: true, alpha: true }}>
              <GoldLights />
              <Logo3D scroll={scroll} interactive={!reduced()} pulse={!reduced()} />
              {!reduced() && <Sparkles count={46} scale={[7, 5, 3]} size={2.2} speed={0.25} color="#e9c98b" opacity={0.55} />}
              <Ready />
            </Canvas>
          : <img src="assets/axon-mark.svg" alt="" className="hero-flat" />}
      </div>
      <div className="hero-in" data-enter>
        <p className="eyebrow">15th National Level Undergraduate Medical Conference</p>
        <h1 id="hero-h" className="wordmark">AXON <span>’26</span></h1>
        <p className="hero-theme">Redefining Care. <em>Medicine in the Age of Innovation.</em></p>
        <ul className="hero-facts">
          <li><b>21–23 May 2026</b></li>
          <li>PSGIMS&amp;R, Coimbatore</li>
          <li>17 workshops · 21 events</li>
        </ul>
        <div className="hero-actions">
          <a className="btn" href="#events">Explore events</a>
          <a className="btn btn--line" href="#register">How to register</a>
        </div>
      </div>
      <a className="hero-cue" href="#about" aria-label="Scroll to About"><span /></a>
    </section>
  )
}
