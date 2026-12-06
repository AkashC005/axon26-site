// Shared machinery for the experimental hero prototypes (/xa, /xb, /xc).
// The page scrolls normally. A tall section holds a sticky full-screen canvas; how far the
// visitor has scrolled through that section (0..1) directs the camera and the scene. Nothing
// intercepts the wheel or touch, and nothing follows the pointer.
import { useEffect, useRef, useState, Component, Suspense, type ReactNode, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { hasWebGL, useAxon } from '../store'

export type Prog = MutableRefObject<number>

export const isStudio = () => typeof window !== 'undefined' && (window as unknown as { __studio?: boolean }).__studio === true
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Scroll progress smoothed on the render loop, so the camera glides instead of stepping. */
export function useSmoothProg(target: Prog, rate = 4) {
  const v = useRef(target.current)
  const reduced = useAxon((s) => s.reducedMotion)
  useFrame((_, dt) => { v.current = isStudio() || reduced ? target.current : THREE.MathUtils.damp(v.current, target.current, rate, Math.min(dt, 0.05)) })
  return v
}

/** Seconds since start; frozen for stills and reduced motion. */
export function useClock() {
  const reduced = useAxon((s) => s.reducedMotion)
  return (s: { clock: THREE.Clock }) => (isStudio() ? 6 : reduced ? 2 : s.clock.elapsedTime)
}

export const useNarrow = () => { const size = useThree((s) => s.size); return size.width / size.height < 0.85 }

class Guard extends Component<{ children: ReactNode; onFail: () => void }, { f: boolean }> {
  state = { f: false }
  static getDerivedStateFromError() { return { f: true } }
  componentDidCatch(e: unknown) { console.error('3D failed; showing stills.', e); this.props.onFail() }
  render() { return this.state.f ? null : this.props.children }
}

/**
 * A scroll-directed scene. `beats` are HTML layers shown between two progress values; they
 * fade and drift as the visitor scrolls and stop taking clicks while hidden.
 * `stills` are pre-rendered frames of the same scene, used when WebGL is missing or slow.
 */
export function Stage({ id, height = 420, className = '', scene, stills, children, alpha = false, camera, behind }: {
  id?: string; height?: number; className?: string; scene: (p: Prog) => ReactNode; stills: { at: number; src: string; m?: string }[]; children?: ReactNode; alpha?: boolean
  camera?: { fov: number; position: [number, number, number] }; behind?: ReactNode
}) {
  const sec = useRef<HTMLElement>(null)
  const prog = useRef(0)
  const quality = useAxon((s) => s.quality)
  const [failed, setFailed] = useState(false)
  const [vis, setVis] = useState(true)
  const [ready, setReady] = useState(false)
  const live = hasWebGL && quality !== 'light' && !failed

  useEffect(() => {
    const el = sec.current!
    const beats = [...el.querySelectorAll<HTMLElement>('[data-from]')]
    const shots = [...el.querySelectorAll<HTMLElement>('[data-still]')]
    let raf = 0
    const update = () => {
      raf = 0
      const r = el.getBoundingClientRect(), span = r.height - window.innerHeight
      const p = clamp01(-r.top / Math.max(1, span))
      prog.current = p
      el.style.setProperty('--p', p.toFixed(4))
      for (const b of beats) {
        const f = +b.dataset.from!, t = +b.dataset.to!, w = +(b.dataset.fade || 0.06)
        const o = f <= 0 ? clamp01((t - p) / w) : t >= 1 ? clamp01((p - f) / w) : Math.min(clamp01((p - f) / w), clamp01((t - p) / w))
        const mid = (f + t) / 2, d = (p - mid) / Math.max(0.01, t - f)
        b.style.opacity = o.toFixed(3)
        b.style.transform = `translate3d(0, ${(-d * +(b.dataset.drift || 40)).toFixed(1)}px, 0)`
        b.style.visibility = o < 0.02 ? 'hidden' : 'visible'
      }
      // still frames: show the nearest one before the current progress
      let k = 0; shots.forEach((s, i) => { if (+s.dataset.still! <= p + 0.001) k = i })
      shots.forEach((s, i) => { s.style.opacity = i === k ? '1' : '0' })
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on)
    const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { rootMargin: '20% 0px' }); io.observe(el)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); io.disconnect(); cancelAnimationFrame(raf) }
  }, [])

  return (
    <section ref={sec} id={id} className={`xp-stage ${className}`} style={{ height: `${height}vh` }}>
      <div className="xp-sticky">
        {behind}
        <div className="xp-stills" aria-hidden="true">
          {stills.map((s) => (
            <picture key={s.at} data-still={s.at}>
              {s.m && <source media="(max-aspect-ratio: 4/5)" srcSet={s.m} />}
              <img src={s.src} alt="" decoding="async" />
            </picture>
          ))}
        </div>
        {live && vis && (
          <Guard onFail={() => setFailed(true)}>
              <Canvas
                className={`xp-canvas ${ready ? 'is-ready' : ''}`}
                dpr={quality === 'cinematic' ? [1, 2] : [1, 1.5]}
                camera={camera ?? { fov: 40, position: [0, 0, 10] }}
                gl={{ antialias: true, alpha, powerPreference: 'high-performance', toneMapping: THREE.AgXToneMapping }}
                shadows
                onCreated={({ gl }) => { gl.domElement.style.pointerEvents = 'none'; setTimeout(() => setReady(true), 600) }}
                style={{ pointerEvents: 'none' }}
                aria-hidden="true"
              >
                <Suspense fallback={null}>{scene(prog)}</Suspense>
              </Canvas>
          </Guard>
        )}
        <div className="xp-beats">{children}</div>
      </div>
    </section>
  )
}

/** Fixed-progress render used to make the still frames. */
export function StillCanvas({ scene, p, w, h, alpha = false, camera }: { scene: (p: Prog) => ReactNode; p: number; w: number; h: number; alpha?: boolean; camera?: { fov: number; position: [number, number, number] } }) {
  const prog = useRef(p)
  return (
    <div style={{ width: w, height: h }}>
        <Canvas dpr={1} camera={camera ?? { fov: 40, position: [0, 0, 10] }} shadows gl={{ antialias: true, alpha, preserveDrawingBuffer: true, toneMapping: THREE.AgXToneMapping }}>
          <Suspense fallback={null}>{scene(prog)}<Done /></Suspense>
        </Canvas>
    </div>
  )
}
function Done() { const n = useRef(0); useFrame(() => { if (++n.current === 50) (window as unknown as { __done: boolean }).__done = true }); return null }

/** In-page link that scrolls (smoothly unless reduced motion) and moves focus. */
export function Go({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <a href={`#${to}`} className={className} onClick={(e) => {
      e.preventDefault(); const el = document.getElementById(to); if (!el) return
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce'
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true })
    }}>{children}</a>
  )
}

export function usePageSetup(name: string, title: string, fonts: string) {
  useEffect(() => {
    const prev = document.title; document.title = title
    document.body.classList.add('in-cine', 'in-xp'); document.body.dataset.cine = name
    if (!document.querySelector(`link[data-font="${fonts}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = fonts; l.dataset.font = fonts; document.head.appendChild(l) }
    window.scrollTo(0, 0)
    return () => { document.title = prev; document.body.classList.remove('in-cine', 'in-xp'); delete document.body.dataset.cine }
  }, [name, title, fonts])
}

export const XA = 'assets/xp/'
