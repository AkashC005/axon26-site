import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { useEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { create } from 'zustand'
import { useAxon, type Quality } from '../../store'
import { scroll, stepScroll } from './scroll'
import type { ChapterId } from './content'

// Shared time uniform for every concept shader.
export const T = { value: 0 }

// Which chapter the visitor has opened (null: just scrolling).
export const useFocus = create<{ id: ChapterId | null; open: (id: ChapterId | null) => void }>((set) => ({ id: null, open: (id) => set({ id }) }))

export const DPR: Record<Quality, [number, number]> = { cinematic: [1, 2], balanced: [1, 1.5], light: [0.75, 1] }

function Clock() {
  const reduced = useAxon((s) => s.reducedMotion)
  useFrame((_, dt) => {
    T.value += Math.min(dt, 0.05) * (reduced ? 0.25 : 1)
    stepScroll(dt, reduced)
  })
  return null
}

export function Stage({ children, fov = 35, near = 0.1, far = 400, bg, className, exposure = 1, shadows = false }: {
  children: ReactNode; fov?: number; near?: number; far?: number; bg?: string; className?: string; exposure?: number; shadows?: boolean
}) {
  const q = useAxon((s) => s.quality)
  const setQuality = useAxon((s) => s.setQuality)
  const drops = useRef(0)
  return (
    <Canvas
      className={'concept-canvas ' + (className || '')}
      dpr={DPR[q]}
      shadows={shadows && q !== 'light' ? { type: THREE.PCFSoftShadowMap } : false}
      gl={{ antialias: q === 'light', powerPreference: 'high-performance', stencil: false }}
      camera={{ fov, near, far, position: [0, 0, 10] }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.outputColorSpace = THREE.SRGBColorSpace }}
      aria-hidden="true"
      tabIndex={-1}
    >
      {bg && <color attach="background" args={[bg]} />}
      <PerformanceMonitor flipflops={2} onDecline={() => {
        drops.current++
        if (q === 'cinematic') setQuality('balanced', true)
        else if (q === 'balanced' && drops.current > 1) setQuality('light', true)
      }} />
      <Clock />
      {children}
    </Canvas>
  )
}

export type Pose = { pos: [number, number, number]; look: [number, number, number]; fov?: number }

const cr = (a: number, b: number, c: number, d: number, t: number) => {
  const t2 = t * t, t3 = t2 * t
  return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
}
function samplePoses(poses: Pose[], c: number, out: { pos: THREE.Vector3; look: THREE.Vector3; fov: number }, ease = true) {
  const n = poses.length - 1
  const x = Math.min(n, Math.max(0, c))
  const i = Math.min(n - 1, Math.floor(x))
  let t = x - i
  // linger near each pose so every chapter has a moment of stillness
  if (ease) t = t * t * (3 - 2 * t)
  const P = (k: number) => poses[Math.min(n, Math.max(0, k))]
  const a = P(i - 1), b = P(i), d = P(i + 1), e = P(i + 2)
  for (let k = 0; k < 3; k++) {
    out.pos.setComponent(k, cr(a.pos[k], b.pos[k], d.pos[k], e.pos[k], t))
    out.look.setComponent(k, cr(a.look[k], b.look[k], d.look[k], e.look[k], t))
  }
  out.fov = THREE.MathUtils.lerp(b.fov ?? 35, d.fov ?? 35, t)
}

// The camera follows a choreographed path of poses, one per chapter, driven by scroll.
// When a chapter is opened, it glides to that chapter's focus pose instead.
export function CameraPath({ poses, focus, parallax = 0.25, onUpdate }: {
  poses: Pose[]; focus?: Partial<Record<ChapterId, Pose>>; parallax?: number; onUpdate?: (c: number, f: number) => void
}) {
  const { camera, pointer } = useThree()
  const s = useRef({ pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 35 })
  const cur = useRef({ pos: new THREE.Vector3(...poses[0].pos), look: new THREE.Vector3(...poses[0].look), f: 0, px: 0, py: 0, init: false })
  const fv = new THREE.Vector3()
  useEffect(() => { cur.current.init = false }, [poses])
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const reduced = useAxon.getState().reducedMotion
    const id = useFocus.getState().id
    const c = scroll.p * (poses.length - 1)
    samplePoses(poses, c, s.current)
    const fp = id && focus?.[id]
    const C = cur.current
    const k = reduced ? 1 : 1 - Math.exp(-3.4 * dt)
    C.f += ((fp ? 1 : 0) - C.f) * k
    const targetPos = s.current.pos.clone(), targetLook = s.current.look.clone()
    let fov = s.current.fov
    if (fp) { targetPos.lerp(fv.set(...fp.pos), C.f); targetLook.lerp(fv.set(...fp.look), C.f); fov = THREE.MathUtils.lerp(fov, fp.fov ?? fov, C.f) }
    if (!C.init) { C.pos.copy(targetPos); C.look.copy(targetLook); C.init = true }
    C.pos.lerp(targetPos, reduced ? 1 : 1 - Math.exp(-6 * dt)); C.look.lerp(targetLook, reduced ? 1 : 1 - Math.exp(-6 * dt))
    C.px += ((reduced ? 0 : pointer.x) - C.px) * (1 - Math.exp(-2.5 * dt))
    C.py += ((reduced ? 0 : pointer.y) - C.py) * (1 - Math.exp(-2.5 * dt))
    const pc = camera as THREE.PerspectiveCamera
    const d = C.pos.distanceTo(C.look)
    pc.position.copy(C.pos)
    pc.lookAt(C.look)
    pc.translateX(C.px * parallax * d * 0.08); pc.translateY(C.py * parallax * d * 0.05)
    pc.lookAt(C.look)
    if (Math.abs(pc.fov - fov) > 0.01) { pc.fov = fov; pc.updateProjectionMatrix() }
    onUpdate?.(c, C.f)
  })
  return null
}

// Pointer cursor on hover for clickable 3D objects.
export const clickable = {
  onPointerOver: (e: { stopPropagation: () => void }) => { e.stopPropagation(); document.body.style.cursor = 'pointer' },
  onPointerOut: () => { document.body.style.cursor = '' },
}
