// The page's one WebGL canvas. It sits fixed over the page (taking no clicks) and every section
// draws into it through a drei <View> that tracks a box in the document. One context, one render
// loop; views that are off-screen are skipped, and their scenes are unmounted (and their GPU
// resources disposed) until the visitor comes near them again.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { View, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { hasWebGL, useAxon } from '../store'
import { subscribe, pinProgress, passProgress, reducedMotion } from './ticker'
import type { Prog } from '../xp/kit'

export const useLive = () => {
  const quality = useAxon((s) => s.quality)
  const reduced = useAxon((s) => s.reducedMotion)
  return hasWebGL && quality !== 'light' && !reduced && !reducedMotion()
}

/** Clears the whole canvas once per frame before the views draw (views only scissor their box). */
function Clearer() {
  useFrame(({ gl }) => { gl.setScissorTest(false); gl.setClearColor(0x000000, 0); gl.clear(true, true, true) }, 0)
  return null
}

function Adapt() {
  const setDpr = useThree((s) => s.setDpr)
  const q = useAxon((s) => s.quality)
  const max = q === 'cinematic' ? 2 : 1.5
  return <PerformanceMonitor flipflops={3} onDecline={() => setDpr(1)} onIncline={() => setDpr(Math.min(max, window.devicePixelRatio))} onFallback={() => setDpr(1)} />
}

export function World() {
  const live = useLive()
  const q = useAxon((s) => s.quality)
  if (!live) return null
  return (
    <Canvas
      className="co-world"
      dpr={[1, q === 'cinematic' ? 2 : 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.AgXToneMapping }}
      shadows
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}
      onCreated={({ gl, scene }) => { (window as unknown as { __w: unknown }).__w = { gl, scene } }}
      aria-hidden="true"
    >
      <Clearer />
      <Adapt />
      <View.Port />
    </Canvas>
  )
}

/** Mounts a scene only while its box is near the viewport. */
function useNear(ref: RefObject<HTMLElement>, margin = '60% 0px') {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin })
    io.observe(ref.current!); return () => io.disconnect()
  }, [ref, margin])
  return near
}

type Still = { src: string; m?: string; at?: number }
function Stills({ stills }: { stills: Still[] }) {
  return (
    <div className="co-stills" aria-hidden="true">
      {stills.map((s, i) => (
        <picture key={s.src} data-still={s.at ?? i / Math.max(1, stills.length - 1)}>
          {s.m && <source media="(max-aspect-ratio: 4/5)" srcSet={s.m} />}
          <img src={s.src} alt="" loading="lazy" decoding="async" />
        </picture>
      ))}
    </div>
  )
}

/** Beats: HTML layers shown between two progress values (data-from/to), like the hero's. */
function runBeats(el: HTMLElement, p: number) {
  el.querySelectorAll<HTMLElement>('[data-from]').forEach((b) => {
    const f = +b.dataset.from!, t = +b.dataset.to!, w = +(b.dataset.fade || 0.06)
    const o = f <= 0 ? Math.min(1, Math.max(0, (t - p) / w)) : t >= 1 ? Math.min(1, Math.max(0, (p - f) / w)) : Math.min(1, Math.max(0, (p - f) / w), Math.max(0, (t - p) / w))
    const mid = (f + t) / 2, d = (p - mid) / Math.max(0.01, t - f)
    b.style.opacity = o.toFixed(3)
    b.style.transform = `translate3d(0, ${(-d * +(b.dataset.drift || 40)).toFixed(1)}px, 0)`
    if (!('keep' in b.dataset)) b.style.visibility = o < 0.02 ? 'hidden' : 'visible'
    b.style.pointerEvents = o < 0.5 ? 'none' : ''
  })
  const shots = [...el.querySelectorAll<HTMLElement>('[data-still]')]
  let k = 0; shots.forEach((s, i) => { if (+s.dataset.still! <= p + 0.001) k = i })
  shots.forEach((s, i) => { s.style.opacity = i === k ? '1' : '0' })
}

/**
 * A pinned cinematic sequence: a tall section whose sticky screen shows a 3D scene directed by
 * how far the visitor has scrolled through it (0..1). Text beats ride on top.
 */
export function Seq({ id, height = 200, className = '', scene, stills = [], children, label, labelledBy }: {
  id?: string; height?: number; className?: string; scene: (p: Prog) => ReactNode; stills?: Still[]; children?: ReactNode; label?: string; labelledBy?: string
}) {
  const sec = useRef<HTMLDivElement>(null)
  const prog = useRef(0)
  const live = useLive()
  const near = useNear(sec)
  useEffect(() => subscribe(() => {
    const el = sec.current; if (!el) return
    const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > window.innerHeight + 200) return
    const p = pinProgress(el); prog.current = p
    el.style.setProperty('--p', p.toFixed(4)); runBeats(el, p)
  }), [])
  return (
    <div ref={sec} id={id} className={`co-seq ${live ? 'is-live' : 'is-still'} ${className}`} style={{ height: `${height}vh` }} role={label || labelledBy ? 'group' : undefined} aria-label={label} aria-labelledby={labelledBy}>
      <div className="co-seq-pin">
        {!live && <Stills stills={stills} />}
        {live && near && <View className="co-seq-stage">{scene(prog)}</View>}
        <div className="co-seq-beats">{children}</div>
      </div>
    </div>
  )
}

/** An unpinned window: a box in the flow whose scene follows the box's pass through the viewport. */
export function Pane({ className = '', scene, stills = [], children, style }: { className?: string; scene: (p: Prog) => ReactNode; stills?: Still[]; children?: ReactNode; style?: React.CSSProperties }) {
  const box = useRef<HTMLDivElement>(null)
  const prog = useRef(0)
  const live = useLive()
  const near = useNear(box)
  useEffect(() => subscribe(() => {
    const el = box.current; if (!el) return
    const p = passProgress(el); prog.current = p; el.style.setProperty('--p', p.toFixed(4))
  }), [])
  return (
    <div ref={box} className={`co-pane ${live ? 'is-live' : 'is-still'} ${className}`} style={style}>
      {!live && <Stills stills={stills} />}
      {live && near && <View className="co-view">{scene(prog)}</View>}
      {children}
    </div>
  )
}

/** A view that follows an arbitrary progress source (used by the schedule calendar). */
export function Tracked({ className = '', scene, prog, stills = [] }: { className?: string; scene: (p: Prog) => ReactNode; prog: Prog; stills?: Still[] }) {
  const box = useRef<HTMLDivElement>(null)
  const live = useLive()
  const near = useNear(box)
  return (
    <div ref={box} className={`co-pane ${live ? 'is-live' : 'is-still'} ${className}`}>
      {!live && <Stills stills={stills} />}
      {live && near && <View className="co-view">{scene(prog)}</View>}
    </div>
  )
}

export const still = (name: string, p: number, mobile = true) => ({ src: `assets/co/stills/${name}-${Math.round(p * 100)}.webp`, m: mobile ? `assets/co/stills/${name}-${Math.round(p * 100)}-m.webp` : undefined, at: p })
