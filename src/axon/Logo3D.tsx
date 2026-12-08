// The AXON mark as polished gold. Each part is extruded from the same geometry as the flat mark.
// `build` (0..1) assembles it piece by piece (the loader); a signal pulse runs down the axon.
import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { PARTS, type Part } from './mark'

const S = 0.034 // 100 mark units → about 3.4 world units

function shapeOf(p: Part): THREE.Shape {
  const s = new THREE.Shape()
  const P = (x: number, y: number) => [(x - 50) * S, (52 - y) * S] as const
  if (p.kind === 'poly') {
    p.pts.forEach(([x, y], i) => { const [a, b] = P(x, y); if (i) s.lineTo(a, b); else s.moveTo(a, b) })
    s.closePath()
  } else if (p.kind === 'circle') {
    const [cx, cy] = P(p.c[0], p.c[1]); s.absarc(cx, cy, p.r * S, 0, Math.PI * 2, false)
  } else {
    const [ax, ay] = P(p.a[0], p.a[1]), [bx, by] = P(p.b[0], p.b[1])
    const ang = Math.atan2(by - ay, bx - ax), r = p.r * S
    s.absarc(bx, by, r, ang - Math.PI / 2, ang + Math.PI / 2, false)
    s.absarc(ax, ay, r, ang + Math.PI / 2, ang + Math.PI * 1.5, false)
    s.closePath()
  }
  return s
}

// assembly order and when each part arrives, as a share of `build`
const ORDER: Record<string, [number, number]> = {
  trunk: [0.0, 0.28], soma: [0.2, 0.42], dendrite1: [0.34, 0.5], dendrite2: [0.36, 0.52],
  sheath1: [0.46, 0.62], sheath2: [0.56, 0.72], sheath3: [0.66, 0.82], bouton: [0.76, 0.9], signal: [0.86, 1.0],
}
// where the travelling pulse sits along the axon (0..1) for each part
const PULSE: Record<string, number> = { soma: 0, dendrite1: 0, dendrite2: 0, signal: 0.15, sheath1: 0.3, sheath2: 0.5, sheath3: 0.7, bouton: 0.9 }

const ease = (t: number) => { const c = 1.6; t = Math.min(1, Math.max(0, t)); return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2 }

export function GoldLights() {
  return (
    <>
      <ambientLight intensity={0.15} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} color="#fff1d6" />
      <directionalLight position={[-4, -2, 2]} intensity={0.6} color="#d9a6ff" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 4]} scale={[8, 1.2, 1]} color="#fff4dc" />
        <Lightformer form="rect" intensity={1.6} position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color="#ffd9a0" />
        <Lightformer form="rect" intensity={1.2} position={[5, -1, 1]} rotation-y={-Math.PI / 2} scale={[6, 1, 1]} color="#ffffff" />
        <Lightformer form="ring" intensity={2} position={[0, 0, -6]} scale={4} color="#c79a52" />
      </Environment>
    </>
  )
}

export function Logo3D({ build, scroll, interactive = true, pulse = true }: {
  build?: MutableRefObject<number>; scroll?: MutableRefObject<number>; interactive?: boolean; pulse?: boolean
}) {
  const root = useRef<THREE.Group>(null!)
  const parts = useRef<(THREE.Group | null)[]>([])
  const geos = useMemo(() => PARTS.map((p) => {
    const deep = p.id.startsWith('dendrite') || p.id === 'signal'
    const g = new THREE.ExtrudeGeometry(shapeOf(p), {
      depth: deep ? 0.12 : 0.26, bevelEnabled: true, bevelThickness: deep ? 0.03 : 0.07, bevelSize: deep ? 0.02 : 0.05, bevelSegments: 5, curveSegments: 40,
    })
    g.translate(0, 0, p.id === 'signal' ? 0.04 : p.id === 'soma' ? 0.05 : 0)
    return g
  }), [])
  const mats = useMemo(() => PARTS.map((p) => new THREE.MeshPhysicalMaterial({
    color: p.id === 'soma' || p.id === 'bouton' ? '#e8c27a' : '#d4a95e', metalness: 1, roughness: p.id === 'trunk' ? 0.24 : 0.18,
    clearcoat: 0.7, clearcoatRoughness: 0.15, emissive: new THREE.Color('#ffb84d'), emissiveIntensity: 0,
  })), [])
  useLayoutEffect(() => () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()) }, [geos, mats])

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const b = build ? build.current : 1
    const sc = scroll ? scroll.current : 0
    PARTS.forEach((p, i) => {
      const g = parts.current[i]; if (!g) return
      const [f, to] = ORDER[p.id]
      const k = ease((b - f) / (to - f))
      g.scale.setScalar(Math.max(0.0001, k))
      g.position.z = (1 - Math.min(1, Math.max(0, (b - f) / (to - f)))) * 1.5
      // the signal: a soft bright band that travels down the axon every few seconds
      if (pulse) {
        const head = ((t * 0.42) % 1.6) - 0.2
        const d = PULSE[p.id] ?? -9
        const glow = d < -1 ? 0 : Math.exp(-((head - d) ** 2) / 0.012)
        mats[i].emissiveIntensity = THREE.MathUtils.damp(mats[i].emissiveIntensity, glow * 0.55, 10, dt)
      }
    })
    const g = root.current
    const px = interactive ? state.pointer.x : 0, py = interactive ? state.pointer.y : 0
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, Math.sin(t * 0.35) * 0.22 + px * 0.35 + sc * 1.1, 4, dt)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -py * 0.18 + sc * 0.25, 4, dt)
    g.position.y = THREE.MathUtils.damp(g.position.y, Math.sin(t * 0.8) * 0.05 + sc * 0.9, 6, dt)
    const s = 1 - sc * 0.25
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, s, 6, dt))
  })

  return (
    <group ref={root}>
      {PARTS.map((p, i) => (
        <group key={p.id} ref={(el) => { parts.current[i] = el }}>
          <mesh geometry={geos[i]} material={mats[i]} position={[0, 0, -0.13]} />
        </group>
      ))}
    </group>
  )
}
