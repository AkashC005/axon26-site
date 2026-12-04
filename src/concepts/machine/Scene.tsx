import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { brainParts, heartGeo, patched } from '../shared/anatomy'
import { CameraPath, T, clickable, useFocus, type Pose } from '../shared/Stage'
import { scroll } from '../shared/scroll'
import type { ChapterId } from '../shared/content'
import { useAxon } from '../../store'

export const ORDER: ChapterId[] = ['workshop', 'quiz', 'sherlocked', 'conference', 'scientific', 'oratory', 'meraki', 'visit']
const N = 8, R = 3.3 // stations sit on the bezel like watch complications
// the active station is always brought round to the upper right of the dial
const ACTIVE_ANGLE = Math.PI * 0.25
const stationAngle = (k: number) => k * (Math.PI * 2 / N)
const STATION_POS = new THREE.Vector3(Math.cos(ACTIVE_ANGLE) * R, Math.sin(ACTIVE_ANGLE) * R, 0)

// Wide screens put the machine to the right of the text; phones put it below and frame each
// station straight on.
const posesFor = (narrow: boolean): Pose[] => {
  const P: Pose[] = [
    narrow ? { pos: [0, 2.9, 15], look: [0, 2.9, 0], fov: 42 } : { pos: [-2.4, -0.2, 11.5], look: [-2.4, -0.2, 0], fov: 40 },
    ...ORDER.map((_, k) => {
      const sway = Math.sin(k * 1.7) * 0.6
      return narrow
        ? { pos: [STATION_POS.x + sway * 0.3, STATION_POS.y - 1.4, 7.8] as [number, number, number], look: [STATION_POS.x, STATION_POS.y - 0.6, 0.2] as [number, number, number], fov: 40 }
        : { pos: [STATION_POS.x + 1.4 + sway, STATION_POS.y - 0.6, 5.6] as [number, number, number], look: [STATION_POS.x - 0.9, STATION_POS.y - 0.5, 0.2] as [number, number, number], fov: 38 }
    }),
  ]
  P[8] = narrow ? { pos: [0.4, 0.8, 12], look: [0.4, 0.4, 0], fov: 44 } : { pos: [2.6, 1.0, 8.2], look: [0.6, 0.4, 0], fov: 42 }
  return P
}
const focusFor = (narrow: boolean): Partial<Record<ChapterId, Pose>> => Object.fromEntries(ORDER.map((id) => [id, narrow
  ? { pos: [STATION_POS.x, STATION_POS.y - 0.7, 5.6], look: [STATION_POS.x, STATION_POS.y - 0.2, 0.3], fov: 40 }
  : { pos: [STATION_POS.x + 0.9, STATION_POS.y - 0.3, 4.2], look: [STATION_POS.x - 0.2, STATION_POS.y, 0.3], fov: 36 }]))

const c = () => scroll.p * N
// 0..1: how active station k is (fully engaged when its chapter is centred)
const act = (k: number) => Math.max(0, 1 - Math.abs(c() - (k + 1)) * 1.4)

// ---------------------------------------------------------------------------------------
const bronze = () => new THREE.MeshPhysicalMaterial({ color: '#b98c55', metalness: 1, roughness: 0.28, clearcoat: 0.3, clearcoatRoughness: 0.3 })
const gold = () => new THREE.MeshPhysicalMaterial({ color: '#d8b06a', metalness: 1, roughness: 0.18 })
const steel = () => new THREE.MeshStandardMaterial({ color: '#2a2d33', metalness: 0.9, roughness: 0.35 })
const verd = () => new THREE.MeshStandardMaterial({ color: '#5d8e82', metalness: 0.6, roughness: 0.45 })
const glassM = (q: string) => q === 'light'
  ? new THREE.MeshPhysicalMaterial({ color: '#dfeeee', roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false })
  : new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, transmission: 1, thickness: 0.15, ior: 1.5, specularIntensity: 1 })

function gearGeo(r: number, teeth: number, depth = 0.08, hole = 0.25) {
  const s = new THREE.Shape(), d = r * 0.12
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2, w = Math.PI / teeth
    const pts = [[a - w * 0.55, r - d], [a - w * 0.3, r + d], [a + w * 0.3, r + d], [a + w * 0.55, r - d]]
    pts.forEach(([ang, rr], j) => { const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr; if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y) })
  }
  s.closePath()
  const h = new THREE.Path(); h.absarc(0, 0, r * hole, 0, Math.PI * 2, true); s.holes.push(h)
  // spokes: four windows cut out of the web
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, p = new THREE.Path()
    p.absarc(0, 0, r * 0.72, a + 0.25, a + Math.PI / 2 - 0.25, false); p.absarc(0, 0, r * 0.38, a + Math.PI / 2 - 0.35, a + 0.35, true); p.closePath(); s.holes.push(p)
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 6 })
  g.translate(0, 0, -depth / 2); return g
}

// The bezel: a heavy ring with engraved ticks, and eight sockets for the stations.
function Bezel() {
  const m = useMemo(bronze, []), d = useMemo(steel, [])
  const ticks = useMemo(() => {
    const g = new THREE.BoxGeometry(0.02, 0.16, 0.02), arr: THREE.Matrix4[] = []
    for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2, o = new THREE.Object3D(); const big = i % 15 === 0; o.position.set(Math.cos(a) * 2.42, Math.sin(a) * 2.42, 0.07); o.rotation.z = a - Math.PI / 2; o.scale.set(big ? 2 : 1, big ? 1.6 : 1, 1); o.updateMatrix(); arr.push(o.matrix.clone()) }
    return { g, arr }
  }, [])
  const inst = useRef<THREE.InstancedMesh>(null)
  useEffect(() => { if (inst.current) { ticks.arr.forEach((mm, i) => inst.current!.setMatrixAt(i, mm)); inst.current.instanceMatrix.needsUpdate = true } }, [ticks])
  return (
    <group>
      <mesh material={m} castShadow receiveShadow><torusGeometry args={[2.6, 0.12, 24, 160]} /></mesh>
      <mesh material={d} position={[0, 0, -0.06]}><ringGeometry args={[2.25, 2.62, 160]} /></mesh>
      <instancedMesh ref={inst} args={[ticks.g, m, 120]} />
      <mesh material={m}><torusGeometry args={[R + 0.75, 0.05, 12, 200]} /></mesh>
    </group>
  )
}

// The original AXON emblem, gilded into a dark enamel face, inside counter-rotating armillary rings.
function Core() {
  const tex = useLoader(THREE.TextureLoader, 'assets/emblem.png')
  const face = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#10141c', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, metalness: 0.2 }), [])
  const emb = useMemo(() => { tex.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshPhysicalMaterial({ color: '#e6c27e', alphaMap: tex, transparent: true, metalness: 1, roughness: 0.22, bumpMap: tex, bumpScale: 3, emissive: '#3a2a10', emissiveIntensity: 0.3, depthWrite: false }) }, [tex])
  const m = useMemo(gold, []), b = useMemo(bronze, [])
  const rings = useRef<THREE.Group>(null), layers = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    const t = T.value, cc = c()
    const g = rings.current
    if (g) { g.children[0].rotation.set(t * 0.21 + cc * 0.4, t * 0.13, 0); g.children[1].rotation.set(Math.PI / 2, t * -0.17 - cc * 0.3, 0.4); g.children[2].rotation.set(0.6, 0, t * 0.11 + cc * 0.5) }
    // exploded view: as you go deeper, the dial's layers separate towards you
    const ex = THREE.MathUtils.smoothstep(cc, 0, 1.2) * (0.55 + 0.25 * Math.sin(cc * 1.3))
    layers.current?.children.forEach((ch, i) => { ch.position.z += ((i - 1) * ex * 0.45 - ch.position.z) * (1 - Math.exp(-6 * dt)) })
  })
  return (
    <group onClick={(e) => { e.stopPropagation(); useFocus.getState().open('visit') }}>
      <group ref={layers}>
        <mesh material={face} receiveShadow><circleGeometry args={[2.25, 96]} /></mesh>
        <mesh material={emb} position={[0, 0, 0.02]} scale={[0.95, 1.04, 1]}><planeGeometry args={[3.4, 3.7]} /></mesh>
        <mesh material={b} position={[0, 0, 0]}><torusGeometry args={[2.0, 0.025, 8, 128]} /></mesh>
        <mesh material={m}><torusGeometry args={[1.25, 0.012, 8, 128]} /></mesh>
      </group>
      <group ref={rings}>
        {[2.05, 1.85, 1.65].map((r, i) => (
          <group key={i}><mesh material={i === 1 ? b : m} castShadow><torusGeometry args={[r, 0.022, 10, 160]} /></mesh>
            {Array.from({ length: 4 }, (_, k) => <mesh key={k} material={m} position={[Math.cos(k * Math.PI / 2) * r, Math.sin(k * Math.PI / 2) * r, 0]}><sphereGeometry args={[0.045, 12, 8]} /></mesh>)}
          </group>
        ))}
      </group>
    </group>
  )
}

// ---- the eight mechanisms -----------------------------------------------------------
function Capsule({ a, children }: { a: number; children?: React.ReactNode }) { // shared glass chamber that opens when active
  const q = useAxon((s) => s.quality)
  const g = useMemo(() => glassM(q), [q]), m = useMemo(gold, [])
  const top = useRef<THREE.Group>(null)
  useFrame(() => { if (top.current) top.current.position.y = 0.25 + a * 0 })
  return (
    <group>
      <mesh material={m} position={[0, -0.42, 0]}><cylinderGeometry args={[0.36, 0.4, 0.08, 40]} /></mesh>
      <mesh material={g} position={[0, 0, 0]}><capsuleGeometry args={[0.3, 0.5, 8, 32]} /></mesh>
      <group ref={top}><mesh material={m} position={[0, 0.38, 0]}><cylinderGeometry args={[0.2, 0.32, 0.06, 40]} /></mesh></group>
      {children}
    </group>
  )
}
function BrainStation({ k }: { k: number }) {
  const parts = useMemo(() => brainParts(28), [])
  const mat = useMemo(() => patched({ color: '#e7a9a0', roughness: 0.45, clearcoat: 0.6, emissive: '#ff9a6b' }, 'm6-brain', { frag: 'totalEmissiveRadiance *= 0.15 + 0.1 * sin(uTime * 2.0 + vOP.x * 6.0);' }), [])
  const L = useRef<THREE.Mesh>(null), Rr = useRef<THREE.Mesh>(null), cap = useRef<THREE.Group>(null)
  useFrame(() => { const a = act(k); if (L.current) L.current.position.x = -0.03 - a * 0.12; if (Rr.current) Rr.current.position.x = 0.03 + a * 0.12; if (cap.current) cap.current.rotation.y = T.value * 0.4 })
  return (
    <Capsule a={0}><group ref={cap} scale={0.28}><mesh ref={L} geometry={parts.L} material={mat} /><mesh ref={Rr} geometry={parts.R} material={mat} /><mesh geometry={parts.cere} material={mat} /></group></Capsule>
  )
}
function GearStation({ k }: { k: number }) {
  const m = useMemo(bronze, []), s = useMemo(gold, [])
  const gs = useMemo(() => [gearGeo(0.42, 24), gearGeo(0.24, 14), gearGeo(0.17, 10)], [])
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const spin = useRef(0)
  useFrame((_, dt) => {
    spin.current += dt * (0.25 + act(k) * 2.2)
    const r = refs.current
    if (r[0]) r[0].rotation.z = spin.current
    if (r[1]) r[1].rotation.z = -spin.current * (24 / 14) + 0.11
    if (r[2]) r[2].rotation.z = spin.current * (24 / 14) * (14 / 10) + 0.2
  })
  return (
    <group>
      <mesh ref={(e) => { refs.current[0] = e }} geometry={gs[0]} material={m} castShadow />
      <mesh ref={(e) => { refs.current[1] = e }} geometry={gs[1]} material={s} position={[0.42 + 0.24 + 0.02, 0, 0.0]} castShadow />
      <mesh ref={(e) => { refs.current[2] = e }} geometry={gs[2]} material={m} position={[0.42 + 0.24 + 0.02, 0.24 + 0.17 + 0.02, 0]} castShadow />
    </group>
  )
}
function HeartStation({ k }: { k: number }) {
  const geo = useMemo(() => heartGeo(28), [])
  const mat = useMemo(() => patched({ color: '#9b2f2f', roughness: 0.35, clearcoat: 1, sheen: 0.5, sheenColor: new THREE.Color('#ffa090') }, 'm6-heart', { vert: 'float b = beat(uTime); transformed += normal * b * 0.03;' }), [])
  const lens = useRef<THREE.Group>(null)
  const q = useAxon((s) => s.quality)
  const g = useMemo(() => glassM(q), [q]), m = useMemo(gold, [])
  useFrame(() => { if (lens.current) lens.current.rotation.z = -1.2 + act(k) * 1.2 })
  return (
    <group>
      <Capsule a={0}><mesh geometry={geo} material={mat} scale={0.3} /></Capsule>
      <group ref={lens} position={[-0.55, -0.4, 0.2]}>
        <group position={[0.55, 0.5, 0.2]}>
          <mesh material={m}><torusGeometry args={[0.2, 0.025, 10, 48]} /></mesh>
          <mesh material={g} scale={[1, 1, 0.25]}><sphereGeometry args={[0.19, 24, 16]} /></mesh>
        </group>
        <mesh material={m} position={[0.25, 0.22, 0.2]} rotation={[0, 0, -0.85]}><cylinderGeometry args={[0.02, 0.02, 0.6, 8]} /></mesh>
      </group>
    </group>
  )
}
function OrreryStation({ k }: { k: number }) {
  const m = useMemo(gold, []), b = useMemo(bronze, []), v = useMemo(verd, [])
  const arms = useRef<THREE.Group>(null)
  useFrame((_, dt) => { arms.current?.children.forEach((ch, i) => { ch.rotation.z += dt * (0.3 + act(k) * 1.5) / (i + 1) }) })
  return (
    <group>
      <mesh material={m}><sphereGeometry args={[0.13, 24, 16]} /></mesh>
      <group ref={arms}>
        {[0.3, 0.48, 0.66].map((r, i) => (
          <group key={i} rotation={[0, 0, i * 2]}>
            <mesh material={b} rotation={[0, 0, 0]}><torusGeometry args={[r, 0.006, 6, 96]} /></mesh>
            <mesh material={b} position={[r / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.008, 0.008, r, 6]} /></mesh>
            <mesh material={i === 1 ? v : b} position={[r, 0, 0]}><sphereGeometry args={[0.05 + i * 0.015, 16, 12]} /></mesh>
          </group>
        ))}
      </group>
    </group>
  )
}
function OpticsStation({ k }: { k: number }) {
  const q = useAxon((s) => s.quality)
  const g = useMemo(() => glassM(q), [q]), m = useMemo(bronze, []), d = useMemo(steel, [])
  const lenses = useRef<THREE.Group>(null)
  const beam = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffe6b0', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }), [])
  useFrame(() => {
    const a = act(k)
    lenses.current?.children.forEach((ch, i) => { ch.position.x = -0.45 + i * (0.3 + a * 0.12) })
    beam.opacity = 0.08 + a * 0.3
  })
  return (
    <group rotation={[0, 0, 0.3]}>
      <mesh material={d} position={[0, -0.18, 0]}><boxGeometry args={[1.5, 0.04, 0.08]} /></mesh>
      <group ref={lenses}>
        {[0.16, 0.12, 0.2, 0.1].map((r, i) => (
          <group key={i}><mesh material={m} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[r, 0.018, 8, 40]} /></mesh>
            <mesh material={g} rotation={[0, Math.PI / 2, 0]} scale={[1, 1, 0.3]}><sphereGeometry args={[r * 0.95, 20, 12]} /></mesh>
            <mesh material={m} position={[0, -(r + 0.18) / 2 - 0.0, 0]}><cylinderGeometry args={[0.012, 0.012, 0.18 - r + 0.18, 6]} /></mesh></group>
        ))}
      </group>
      <mesh material={beam} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.09, 1.6, 16, 1, true]} /></mesh>
    </group>
  )
}
function ResonatorStation({ k }: { k: number }) {
  const m = useMemo(gold, [])
  const rings = useRef<THREE.Group>(null)
  const mats = useMemo(() => Array.from({ length: 4 }, () => { const x = bronze(); x.transparent = true; return x }), [])
  useFrame(() => { rings.current?.children.forEach((ch, i) => { const ph = (T.value * (0.3 + act(k) * 0.5) + i / 4) % 1; ch.scale.setScalar(0.2 + ph * 0.8); (mats[i]).opacity = (1 - ph) * (0.3 + act(k) * 0.7) }) })
  return (
    <group>
      <mesh material={m} position={[-0.07, 0.08, 0]}><boxGeometry args={[0.05, 0.6, 0.05]} /></mesh>
      <mesh material={m} position={[0.07, 0.08, 0]}><boxGeometry args={[0.05, 0.6, 0.05]} /></mesh>
      <mesh material={m} position={[0, -0.24, 0]}><torusGeometry args={[0.07, 0.025, 8, 24, Math.PI]} /></mesh>
      <mesh material={m} position={[0, -0.45, 0]}><cylinderGeometry args={[0.025, 0.025, 0.4, 8]} /></mesh>
      <group ref={rings}>{mats.map((mt, i) => <mesh key={i} material={mt}><torusGeometry args={[0.6, 0.008, 6, 96]} /></mesh>)}</group>
    </group>
  )
}
function PrismStation({ k }: { k: number }) {
  const q = useAxon((s) => s.quality)
  const mat = useMemo(() => q === 'light' ? new THREE.MeshPhysicalMaterial({ color: '#cfe6ff', roughness: 0.05, transparent: true, opacity: 0.5, iridescence: 1 }) : new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transmission: 1, thickness: 0.4, ior: 2.0, dispersion: 4, iridescence: 1, iridescenceIOR: 1.6, flatShading: true } as THREE.MeshPhysicalMaterialParameters), [q])
  const g = useRef<THREE.Mesh>(null), m = useMemo(gold, [])
  useFrame((_, dt) => { if (g.current) { g.current.rotation.y += dt * (0.3 + act(k) * 1.2); g.current.rotation.x += dt * 0.17 } })
  return (
    <group>
      <mesh ref={g} material={mat}><icosahedronGeometry args={[0.36, 0]} /></mesh>
      {[0, 1, 2].map((i) => <mesh key={i} material={m} rotation={[i * 1.1, i * 0.7, 0]}><torusGeometry args={[0.52, 0.01, 6, 96]} /></mesh>)}
    </group>
  )
}
function CompassStation({ k }: { k: number }) {
  const m = useMemo(gold, []), b = useMemo(bronze, []), d = useMemo(steel, [])
  const needle = useRef<THREE.Group>(null)
  useFrame(() => { if (needle.current) needle.current.rotation.z = Math.sin(T.value * 0.7) * (0.6 - act(k) * 0.5) + 0.4 })
  return (
    <group>
      <mesh material={d}><circleGeometry args={[0.5, 64]} /></mesh>
      <mesh material={b}><torusGeometry args={[0.52, 0.04, 12, 96]} /></mesh>
      {Array.from({ length: 16 }, (_, i) => <mesh key={i} material={m} position={[Math.cos(i / 16 * Math.PI * 2) * 0.43, Math.sin(i / 16 * Math.PI * 2) * 0.43, 0.01]} rotation={[0, 0, i / 16 * Math.PI * 2]}><boxGeometry args={[i % 4 ? 0.04 : 0.09, 0.012, 0.01]} /></mesh>)}
      <group ref={needle} position={[0, 0, 0.03]}>
        <mesh material={m} rotation={[0, 0, 0]}><coneGeometry args={[0.04, 0.38, 4]} /></mesh>
        <mesh material={b} rotation={[0, 0, Math.PI]} position={[0, -0.19, 0]}><coneGeometry args={[0.04, 0.38, 4]} /></mesh>
      </group>
    </group>
  )
}
const STATIONS: Record<ChapterId, (p: { k: number }) => JSX.Element> = { workshop: BrainStation, quiz: GearStation, sherlocked: HeartStation, conference: OrreryStation, scientific: OpticsStation, oratory: ResonatorStation, meraki: PrismStation, visit: CompassStation }

// The station ring turns, a notch per chapter, carrying the active station to the upper right.
function Stations() {
  const ring = useRef<THREE.Group>(null)
  const items = useRef<(THREE.Group | null)[]>([])
  const m = useMemo(bronze, [])
  useFrame(() => {
    const cc = THREE.MathUtils.clamp(c() - 1, 0, N - 1)
    // a watch-like step: ease within each notch rather than a constant spin
    const whole = Math.floor(cc), f = cc - whole, e = f * f * (3 - 2 * f)
    const rot = ACTIVE_ANGLE - stationAngle(whole + e)
    if (ring.current) ring.current.rotation.z = rot
    items.current.forEach((g, k) => {
      if (!g) return
      g.rotation.z = -rot - stationAngle(k) // keep each mechanism upright as the ring turns
      const a = act(k); const s = 0.9 + a * 0.35; g.scale.setScalar(s)
      g.position.z = 0.15 + a * 0.5
    })
  })
  return (
    <group ref={ring}>
      {ORDER.map((id, k) => {
        const S = STATIONS[id], a = stationAngle(k)
        return (
          <group key={id} rotation={[0, 0, a]}>
            <mesh material={m} position={[R / 2 + 0.95, 0, -0.05]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, R - 1.9, 8]} /></mesh>
            <group position={[R, 0, 0]}>
              <mesh material={m} position={[0, 0, -0.08]}><torusGeometry args={[0.72, 0.03, 10, 96]} /></mesh>
              <group ref={(el) => { items.current[k] = el }} onClick={(e) => { e.stopPropagation(); useFocus.getState().open(id) }} {...clickable}>
                <mesh visible={false}><circleGeometry args={[0.75, 24]} /></mesh>
                <S k={k} />
              </group>
            </group>
          </group>
        )
      })}
    </group>
  )
}

// an engraved star chart behind the machine: declination circles and hour lines
function Chart() {
  const geo = useMemo(() => {
    const pts: number[] = []
    for (let r = 5; r <= 15; r += 2.5) for (let i = 0; i < 128; i++) { const a = i / 128 * Math.PI * 2, b = (i + 1) / 128 * Math.PI * 2; pts.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(b) * r, Math.sin(b) * r, 0) }
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; pts.push(Math.cos(a) * 4.6, Math.sin(a) * 4.6, 0, Math.cos(a) * 16, Math.sin(a) * 16, 0) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return g
  }, [])
  const stars = useMemo(() => { const p = new Float32Array(900); for (let i = 0; i < 300; i++) { const a = Math.random() * 6.28, r = 4.8 + Math.random() * 12; p.set([Math.cos(a) * r, Math.sin(a) * r, -0.05], i * 3) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return g }, [])
  const g = useRef<THREE.Group>(null)
  useFrame(() => { if (g.current) g.current.rotation.z = T.value * 0.01 + scroll.p * 0.6 })
  return (
    <group ref={g} position={[0, 0, -2.5]}>
      <lineSegments geometry={geo}><lineBasicMaterial color="#c9a46a" transparent opacity={0.12} /></lineSegments>
      <points geometry={stars}><pointsMaterial color="#f3e2c0" size={0.04} transparent opacity={0.7} sizeAttenuation /></points>
    </group>
  )
}

export default function MachineScene() {
  const q = useAxon((s) => s.quality)
  const narrow = useThree((s) => s.size.width / s.size.height < 0.8)
  const poses = useMemo(() => posesFor(narrow), [narrow]), focus = useMemo(() => focusFor(narrow), [narrow])
  return (
    <>
      <color attach="background" args={['#0b0d12']} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={4} color="#ffe2b8" position={[4, 5, 6]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#9fc7ff" position={[-6, -2, 4]} scale={[4, 6, 1]} />
        <Lightformer form="ring" intensity={2} color="#fff1d8" position={[0, 0, 8]} scale={3} />
      </Environment>
      <ambientLight intensity={0.15} />
      <spotLight position={[5, 6, 9]} angle={0.5} penumbra={0.8} intensity={120} color="#ffe2bc" castShadow={q !== 'light'} shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-4, -3, 3]} intensity={6} color="#6fa8ff" distance={14} />
      <CameraPath poses={poses} focus={focus} parallax={0.35} />
      <Chart />
      <Bezel />
      <Core />
      <Stations />
      {q !== 'light' && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom mipmapBlur intensity={0.5} luminanceThreshold={0.85} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.3} darkness={0.6} />
        </EffectComposer>
      )}
    </>
  )
}
