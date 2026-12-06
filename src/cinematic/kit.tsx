// Shared infrastructure for the three cinematic concepts (A, B, C).
// Nothing here adds interaction: canvases are decorative, never take pointer input,
// render only while on screen, and fall back to a pre-rendered still.
import { Component, Suspense, useEffect, useRef, useState, type ReactNode, type MouseEvent } from 'react'
import { Canvas, type CanvasProps } from '@react-three/fiber'
import * as THREE from 'three'
import { hasWebGL, useAxon } from '../store'

export const CA = 'assets/cine/'

class Guard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) { console.error('Decorative 3D failed; the still stays in place.', e); this.props.onFail() }
  render() { return this.state.failed ? null : this.props.children }
}

export function useFonts(href: string) {
  useEffect(() => {
    if (document.querySelector(`link[data-font="${href}"]`)) return
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.dataset.font = href
    document.head.appendChild(l)
  }, [href])
}

export function usePage(name: string, title: string) {
  useEffect(() => {
    const prev = document.title
    document.title = title
    document.body.dataset.cine = name; document.body.classList.add('in-cine')
    window.scrollTo(0, 0)
    return () => { document.title = prev; delete document.body.dataset.cine; document.body.classList.remove('in-cine') }
  }, [name, title])
}

/** Reduced motion from the OS or the saved setting. */
export const useReduced = () => useAxon((s) => s.reducedMotion)

/** True while the element is within `margin` of the viewport. */
function useNear<T extends Element>(margin: string) {
  const ref = useRef<T>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: margin })
    io.observe(el); return () => io.disconnect()
  }, [margin])
  return [ref, on] as const
}

/**
 * A decorative real-time composition. The still (a pre-rendered frame of the same scene)
 * is always in the page; the canvas mounts when the block comes near the viewport, fades in
 * over the still once it has drawn, renders only while visible, and unmounts when far away
 * so the page never holds more than a couple of WebGL contexts.
 */
export function Live({ still, stillM, className = '', children, camera, alt = '', eager = false, gl }: {
  still: string; stillM?: string; className?: string; children: ReactNode; camera?: CanvasProps['camera']; alt?: string; eager?: boolean; gl?: CanvasProps['gl']
}) {
  const [mountRef, near] = useNear<HTMLDivElement>(eager ? '200% 0px' : '60% 0px')
  const [visRef, vis] = useNear<HTMLDivElement>('0px')
  const quality = useAxon((s) => s.quality)
  const reduced = useReduced()
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const live = hasWebGL && quality !== 'light' && !failed && (near || eager)
  useEffect(() => { if (!near && !eager) setReady(false) }, [near, eager])
  return (
    <div ref={mountRef} className={`live ${className}`} aria-hidden={alt ? undefined : true} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
      <div ref={visRef} className="live-in">
        <picture>
          {stillM && <source media="(max-aspect-ratio: 4/5)" srcSet={stillM} />}
          <img className="live-still" src={still} alt="" decoding="async" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} />
        </picture>
        {live && (
          <Guard onFail={() => setFailed(true)}>
            <Canvas
              className={`live-canvas ${ready ? 'is-ready' : ''}`}
              frameloop={vis && !reduced ? 'always' : 'demand'}
              dpr={quality === 'cinematic' ? [1, 2] : [1, 1.5]}
              camera={camera ?? { fov: 30, position: [0, 0, 6] }}
              gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.AgXToneMapping, ...(gl as object) }}
              shadows
              onCreated={({ gl: r }) => { r.domElement.style.pointerEvents = 'none'; setTimeout(() => setReady(true), 450) }}
              style={{ pointerEvents: 'none' }}
            >
              <Suspense fallback={null}>{children}</Suspense>
            </Canvas>
          </Guard>
        )}
      </div>
    </div>
  )
}

/** In-page link that works inside the hash router: scrolls and moves focus. */
export function Jump({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  const go = (e: MouseEvent) => {
    e.preventDefault()
    const el = document.getElementById(to)
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce'
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true })
  }
  return <a href={`#${to}`} onClick={go} className={className}>{children}</a>
}

/** The emblem as relief maps: alpha for the cut-out, a blurred copy for height. The canvases
 *  are created at their final size up front; WebGL2 cannot resize a texture after upload. */
export function emblemMaps(src = 'assets/emblem.png', size = 1024) {
  const mkCanvas = () => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, size, size); return c }
  const ca = mkCanvas(), cb = mkCanvas()
  const tex = { alpha: new THREE.CanvasTexture(ca), bump: new THREE.CanvasTexture(cb) }
  const img = new Image()
  img.onload = () => {
    const draw = (c: HTMLCanvasElement, blur: number) => {
      const x = c.getContext('2d')!
      const s = size * 0.86, w = s * img.width / img.height
      x.filter = blur ? `blur(${blur}px)` : 'none'
      x.drawImage(img, (size - w) / 2, (size - s) / 2, w, s)
    }
    draw(ca, 0); draw(cb, size / 260)
    tex.alpha.needsUpdate = true; tex.bump.needsUpdate = true
  }
  img.src = src
  return tex
}

export const ease = 'cubic-bezier(.23,1,.32,1)'
