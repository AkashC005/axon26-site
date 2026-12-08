// Opening screen in the manner of igloo.inc: a dark room, the gold mark assembling in the centre
// as the page loads, and a plain counter. The counter follows real loading (fonts, the page and
// the hero's 3D scene) and never sits at 100 waiting; the screen lifts as soon as all are ready.
import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { GoldLights, Logo3D } from './Logo3D'
import { canWebGL, reduced } from './env'

export const ready = { hero: false }

export default function Loader({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<'load' | 'out' | 'gone'>('load')
  const build = useRef(0)
  const num = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLSpanElement>(null)
  const gl = canWebGL()

  useEffect(() => {
    document.documentElement.classList.add('is-loading')
    let fonts = false, loaded = document.readyState === 'complete', raf = 0, shown = 0, finished = false
    document.fonts?.ready.then(() => { fonts = true })
    const onLoad = () => { loaded = true }
    window.addEventListener('load', onLoad)
    const t0 = performance.now()
    const minMs = reduced() ? 300 : 1700
    const tick = () => {
      const el = performance.now() - t0
      // each real step unlocks part of the bar; time alone can carry it only to 85
      const target = Math.min(100, 20 + (fonts ? 20 : 0) + (loaded ? 30 : 0) + (ready.hero || !gl ? 30 : 0))
      const cap = Math.min(target, 85 + (target === 100 ? 15 : 0), (el / minMs) * 100)
      shown += (Math.max(shown, cap) - shown) * 0.12
      if (target === 100 && el > minMs && shown > 99.4) shown = 100
      build.current = shown / 100
      if (num.current) num.current.textContent = String(Math.floor(shown)).padStart(3, '0')
      if (bar.current) bar.current.style.transform = `scaleX(${(shown / 100).toFixed(4)})`
      if (shown >= 100 || el > 9000) { if (!finished) { finished = true; finish() } return }
      raf = requestAnimationFrame(tick)
    }
    const finish = () => {
      build.current = 1
      window.setTimeout(() => { setPhase('out'); document.documentElement.classList.remove('is-loading'); onDone() }, reduced() ? 50 : 450)
      window.setTimeout(() => setPhase('gone'), reduced() ? 300 : 1500)
    }
    raf = requestAnimationFrame(tick)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !finished) { finished = true; cancelAnimationFrame(raf); finish() } }
    window.addEventListener('keydown', key)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('load', onLoad); window.removeEventListener('keydown', key); document.documentElement.classList.remove('is-loading') }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (phase === 'gone') return null
  return (
    <div className={`ld is-${phase}`} role="status" aria-live="polite" aria-label="Loading AXON ’26">
      <div className="ld-stage" aria-hidden="true">
        {gl
          ? <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 6.2], fov: 35 }} gl={{ antialias: true, alpha: true }}>
              <GoldLights />
              <Logo3D build={build} interactive={false} pulse={false} />
            </Canvas>
          : <img src="assets/axon-mark.svg" alt="" className="ld-flat" />}
      </div>
      <p className="ld-corner ld-tl">AXON ’26</p>
      <p className="ld-corner ld-tr">15th edition</p>
      <div className="ld-foot">
        <p className="ld-what">PSGIMS&amp;R · Coimbatore · 21—23 May 2026</p>
        <p className="ld-count"><span ref={num}>000</span><small>%</small></p>
      </div>
      <span className="ld-bar" aria-hidden="true"><span ref={bar} /></span>
    </div>
  )
}
