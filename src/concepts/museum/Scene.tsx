import { useFrame, useLoader } from '@react-three/fiber'
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, ToneMapping, N8AO } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { brainParts, heartGeo, vesselCurves, patched } from '../shared/anatomy'
import { CameraPath, T, clickable, useFocus, type Pose } from '../shared/Stage'
import type { ChapterId } from '../shared/content'
import { box, pbr } from '../../world/materials'
import { SCIENTIFIC } from '../../data/axon'
import { useAxon } from '../../store'

// One long, monumental gallery. Room i is centred at z = -20 i; the entrance hall is room 0.
const ROOM = 20, W = 16, H = 11
export const zOf = (i: number) => -i * ROOM
export const ORDER: ChapterId[] = ['workshop', 'quiz', 'sherlocked', 'conference', 'scientific', 'oratory', 'meraki', 'visit']

// The visitor walks one lane on the right (x = LANE, inside every doorway) and each work
// stands to the left of it, so the camera never passes through an installation.
const LANE = 2.7
// where each room's work is, for the gaze and for the close look
const TGT: [number, number, number][] = [[0, 2.6, 0], [0, 2.6, 0], [0, 3.4, 0], [0, 2.2, 0], [-2.4, 1.6, 0], [-1.6, 3.2, -1], [0, 2, 0], [-7.6, 2.6, -1], [0, 3.5, -4]]
const at = (i: number, k = 0) => TGT[i][k] + (k === 2 ? zOf(i) : 0)
const pose = (i: number, eye = 1.7, back = 9, fov = 38): Pose => ({ pos: [LANE, eye, zOf(i) + back], look: [at(i, 0), at(i, 1), at(i, 2)], fov })
export const POSES: Pose[] = [
  { pos: [0.6, 2.1, 18], look: [-0.6, 2.6, -10], fov: 40 },
  pose(1), pose(2, 1.7, 10), pose(3), pose(4, 2.2, 10), pose(5), pose(6), pose(7, 1.7, 6, 42),
  { pos: [LANE - 0.4, 2.2, zOf(8) + 10], look: [0, 4.5, zOf(8) - 6], fov: 44 },
]
const FOCUS: Partial<Record<ChapterId, Pose>> = Object.fromEntries(ORDER.map((id, k) => {
  const i = k + 1
  const look: [number, number, number] = [at(i, 0), at(i, 1), at(i, 2)]
  const pos: [number, number, number] = i === 7 ? [LANE, 2.3, zOf(i) - 1] : [LANE - 0.3, Math.max(1.8, look[1] - 0.4), look[2] + 5.2]
  return [id, { pos, look, fov: i === 7 ? 46 : 36 }]
}))

const open = (id: ChapterId) => (e: { stopPropagation: () => void }) => { e.stopPropagation(); useFocus.getState().open(id) }

// ---------------------------------------------------------------------------------------
function Architecture() {
  const q = useAxon((s) => s.quality)
  const mats = useMemo(() => ({
    wall: pbr('painted_plaster_wall', { color: '#ece3d4', roughness: 0.95, normal: 0.5 }),
    stone: pbr('marble_01', { color: '#efe7da', roughness: 0.3, normal: 0.3 }),
    dark: new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6 }),
  }), [])
  const len = ROOM * 9 + 20
  const walls = useMemo(() => {
    const gs: THREE.BufferGeometry[] = []
    const add = (g: THREE.BufferGeometry, x: number, y: number, z: number) => { g.translate(x, y, z); gs.push(g) }
    add(box(1, H, len, 3), -W / 2 - 0.5, H / 2, -len / 2 + 20)
    add(box(1, H, len, 3), W / 2 + 0.5, H / 2, -len / 2 + 20)
    for (let i = 0; i <= 8; i++) {
      const z = zOf(i) - ROOM / 2, door = 7, dh = 7.5
      add(box((W - door) / 2, H, 1.4, 3), -(W + door) / 4, H / 2, z)
      add(box((W - door) / 2, H, 1.4, 3), (W + door) / 4, H / 2, z)
      add(box(door, H - dh, 1.4, 3), 0, dh + (H - dh) / 2, z)
    }
    return mergeGeometries(gs)
  }, [len])
  // ceiling with a long skylight slot over each room
  const ceil = useMemo(() => {
    const gs: THREE.BufferGeometry[] = []
    for (let i = 0; i <= 8; i++) {
      const z = zOf(i)
      for (const x of [-5.25, 5.25]) { const g = box(5.5, 0.6, ROOM, 3); g.translate(x, H + 0.3, z); gs.push(g) }
    }
    return mergeGeometries(gs)
  }, [])
  const shaft = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: T },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vU;
      void main(){ float a = smoothstep(0.0, 0.35, vU.x) * smoothstep(1.0, 0.65, vU.x) * pow(vU.y, 1.6) * 0.16;
        a *= 0.85 + 0.15 * sin(vU.x * 40.0 + uTime * 0.3);
        gl_FragColor = vec4(vec3(1.0, 0.93, 0.82) * a, a); }`,
  }), [])
  return (
    <group>
      <mesh geometry={walls} material={mats.wall} castShadow receiveShadow />
      <mesh geometry={ceil} material={mats.wall} castShadow receiveShadow />
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i}>
          <mesh position={[0, H + 0.62, zOf(i)]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[5, ROOM]} /><meshBasicMaterial color="#fff6e8" toneMapped={false} /></mesh>
          <mesh material={shaft} position={[1.4, H / 2, zOf(i) - 1]} rotation={[0, 0, 0.22]}><planeGeometry args={[4.5, H, 1, 1]} /></mesh>
          <mesh material={shaft} position={[1.4, H / 2, zOf(i) + 4]} rotation={[0, 0.4, 0.22]}><planeGeometry args={[4.5, H, 1, 1]} /></mesh>
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -len / 2 + 20]} receiveShadow>
        <planeGeometry args={[W, len]} />
        {q === 'light'
          ? <primitive object={mats.stone} attach="material" />
          : <MeshReflectorMaterial resolution={q === 'cinematic' ? 1024 : 512} mirror={0.4} mixBlur={8} mixStrength={0.8} blur={[300, 80]} roughness={0.7} depthScale={0.4} minDepthThreshold={0.6} maxDepthThreshold={1.2} color="#b9ae9f" metalness={0.1} />}
      </mesh>
      {/* skirting shadow line where the walls meet the floor */}
      {[-1, 1].map((s) => <mesh key={s} position={[s * (W / 2 - 0.02), 0.06, -len / 2 + 20]} material={mats.dark}><boxGeometry args={[0.04, 0.12, len]} /></mesh>)}
    </group>
  )
}

// A spotlight aimed at a point in its parent's space (three aims at the world origin otherwise).
function Spot({ position, aim = [0, 0, 0], ...rest }: { position: [number, number, number]; aim?: [number, number, number]; angle: number; penumbra: number; intensity: number; distance: number; color: string }) {
  const t = useMemo(() => new THREE.Object3D(), [])
  return <><primitive object={t} position={aim} /><spotLight position={position} target={t} {...rest} /></>
}

function Plinth({ w = 1.6, h = 1, d = 1.6, z = 0 }: { w?: number; h?: number; d?: number; z?: number }) {
  const m = useMemo(() => pbr('marble_01', { color: '#f4efe6', roughness: 0.22, normal: 0.25 }), [])
  const g = useMemo(() => box(w, h, d, 1.5), [w, h, d])
  return <mesh geometry={g} material={m} position={[0, h / 2, z]} castShadow receiveShadow />
}

const gold = () => new THREE.MeshPhysicalMaterial({ color: '#c9a46a', metalness: 1, roughness: 0.22, clearcoat: 0.4, clearcoatRoughness: 0.2 })
const brass = () => new THREE.MeshStandardMaterial({ color: '#b08a55', metalness: 1, roughness: 0.3 })

// I · Workshops: an illuminated brain sculpture, its hemispheres held apart in the air.
function BrainSculpture() {
  const parts = useMemo(() => brainParts(40), [])
  const m = useMemo(gold, [])
  const inner = useMemo(() => patched({ color: '#3a2a1c', roughness: 0.5, emissive: '#ffcf8a' }, 'm3-core', { frag: 'totalEmissiveRadiance *= 0.6 + 0.4 * sin(uTime * 1.5);' }), [])
  const L = useRef<THREE.Mesh>(null), R = useRef<THREE.Mesh>(null), g = useRef<THREE.Group>(null)
  useFrame(() => {
    const t = T.value
    if (L.current) L.current.position.x = -0.18 - Math.sin(t * 0.6) * 0.04
    if (R.current) R.current.position.x = 0.18 + Math.sin(t * 0.6) * 0.04
    if (g.current) { g.current.position.y = 2.6 + Math.sin(t * 0.8) * 0.05; g.current.rotation.y = Math.sin(t * 0.15) * 0.6 }
  })
  return (
    <group position={[0, 0, zOf(1)]} onClick={open('workshop')} {...clickable}>
      <Plinth w={1.4} h={1.1} d={1.4} />
      <group ref={g} scale={1.25}>
        <mesh ref={L} geometry={parts.L} material={m} castShadow />
        <mesh ref={R} geometry={parts.R} material={m} castShadow />
        <mesh geometry={parts.cere} material={m} castShadow />
        <mesh scale={0.25} material={inner}><icosahedronGeometry args={[1, 4]} /></mesh>
      </group>
      <Spot position={[0, 9, 3]} aim={[0, 2.6, 0]} angle={0.25} penumbra={0.9} intensity={160} distance={14} color="#ffe6c4" />
    </group>
  )
}

// II · Quizardry: a kinetic field of brass spheres on fine wires that ripples like a thought.
function Kinetic() {
  const nx = 22, nz = 12, n = nx * nz
  const inst = useRef<THREE.InstancedMesh>(null), wires = useRef<THREE.InstancedMesh>(null)
  const o = useMemo(() => new THREE.Object3D(), [])
  useFrame(() => {
    const m = inst.current, w = wires.current; if (!m || !w) return
    const t = T.value
    for (let i = 0; i < n; i++) {
      const x = (i % nx - (nx - 1) / 2) * 0.55, z = (Math.floor(i / nx) - (nz - 1) / 2) * 0.55
      const d = Math.hypot(x, z)
      const y = 3.4 + Math.sin(d * 0.9 - t * 1.1) * 0.7 * Math.exp(-d * 0.05) + Math.sin(x * 0.4 + t * 0.5) * 0.25
      o.position.set(x, y, z); o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix)
      const len = H - y
      o.position.set(x, y + len / 2, z); o.scale.set(1, len, 1); o.updateMatrix(); w.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true; w.instanceMatrix.needsUpdate = true
  })
  const m = useMemo(brass, [])
  return (
    <group position={[0, 0, zOf(2)]} onClick={open('quiz')} {...clickable}>
      <instancedMesh ref={inst} args={[undefined, m, n]} castShadow><sphereGeometry args={[0.11, 20, 14]} /></instancedMesh>
      <instancedMesh ref={wires} args={[undefined, undefined, n]}><cylinderGeometry args={[0.004, 0.004, 1, 3]} /><meshBasicMaterial color="#6b5a44" /></instancedMesh>
    </group>
  )
}

// III · Sherlocked: an anatomical heart suspended in a glass chamber.
function GlassHeart() {
  const q = useAxon((s) => s.quality)
  const geo = useMemo(() => heartGeo(36), [])
  const ves = useMemo(() => mergeGeometries(vesselCurves().map((c) => new THREE.TubeGeometry(c.curve, 40, c.r, 12, false))), [])
  const muscle = useMemo(() => patched({ color: '#8c2b2b', roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: new THREE.Color('#ffa090') }, 'm3-heart', {
    vert: 'float b = beat(uTime); transformed += normal * b * 0.02; transformed *= 1.0 - b * 0.03;',
  }), [])
  const glass = useMemo(() => q === 'light'
    ? new THREE.MeshPhysicalMaterial({ color: '#eef4f2', roughness: 0.03, transparent: true, opacity: 0.16 })
    : new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, transmission: 1, thickness: 0.12, ior: 1.48, specularIntensity: 1 }), [q])
  const metal = useMemo(gold, [])
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.2 })
  return (
    <group position={[0, 0, zOf(3)]} onClick={open('sherlocked')} {...clickable}>
      <Plinth w={2.2} h={0.6} d={2.2} />
      <mesh position={[0, 0.66, 0]} material={metal}><cylinderGeometry args={[0.95, 0.95, 0.1, 64]} /></mesh>
      <mesh position={[0, 2.2, 0]} material={glass}><cylinderGeometry args={[0.9, 0.9, 3, 64, 1, true]} /></mesh>
      <mesh position={[0, 3.74, 0]} material={metal}><cylinderGeometry args={[0.95, 0.95, 0.1, 64]} /></mesh>
      <group ref={g} position={[0, 2.1, 0]} scale={1.9}>
        <mesh geometry={geo} material={muscle} castShadow />
        <mesh geometry={ves} material={muscle} castShadow />
      </group>
      <Spot position={[0, 9, 2]} aim={[0, 2, 0]} angle={0.22} penumbra={0.9} intensity={140} distance={14} color="#fff0de" />
    </group>
  )
}

// IV · Conference: a stone amphitheatre facing a dark monolith with a line of light.
function Amphitheatre() {
  const stone = useMemo(() => pbr('marble_01', { color: '#e9e0d1', roughness: 0.35, normal: 0.3 }), [])
  const tiers = useMemo(() => mergeGeometries(Array.from({ length: 4 }, (_, k) => {
    const g = new THREE.CylinderGeometry(1.8 + k * 0.7, 1.8 + k * 0.7, 0.42 * (k + 1), 64, 1, false, -Math.PI * 0.4, Math.PI * 0.8)
    g.translate(0, 0.21 * (k + 1), 0); return g
  })), [])
  const line = useMemo(() => patched({ color: '#111', emissive: '#ffd9a0' }, 'm3-line', { frag: 'totalEmissiveRadiance *= 2.0 + sin(uTime) * 0.4;' }), [])
  return (
    <group position={[-2.4, 0, zOf(4)]} onClick={open('conference')} {...clickable}>
      <mesh geometry={tiers} material={stone} position={[0, 0, 1.6]} rotation={[0, Math.PI, 0]} castShadow receiveShadow />
      <mesh position={[0, 3.2, -3]} castShadow><boxGeometry args={[2.6, 6.4, 0.5]} /><meshStandardMaterial color="#1c1a18" roughness={0.35} metalness={0.2} /></mesh>
      <mesh position={[0, 3.2, -2.74]} material={line}><boxGeometry args={[0.04, 5.6, 0.02]} /></mesh>
    </group>
  )
}

// V · Scientific: a floating exhibition of glass plates, each printed with a presentation.
function plate(title: string, kind: string) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 700
  const x = c.getContext('2d')!
  x.fillStyle = 'rgba(250,246,238,0.92)'; x.fillRect(0, 0, 512, 700)
  x.fillStyle = '#8a6a45'; x.font = '500 22px "Instrument Sans", sans-serif'; x.fillText(kind.toUpperCase(), 40, 70)
  x.fillStyle = '#23201c'; x.font = '400 54px "Cormorant Garamond", Georgia, serif'
  const words = title.split(' '); let line = '', y = 160
  for (const w of words) { if (x.measureText(line + w).width > 430) { x.fillText(line, 40, y); line = ''; y += 60 } line += w + ' ' }
  x.fillText(line, 40, y)
  x.strokeStyle = '#8a6a45'; x.lineWidth = 2; x.beginPath(); x.moveTo(40, 620); x.lineTo(160, 620); x.stroke()
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
function Exhibition() {
  const items = useMemo(() => SCIENTIFIC.slice(0, 8).map((e) => plate(e.name, e.kind)), [])
  const g = useRef<THREE.Group>(null)
  useFrame(() => {
    if (!g.current) return
    g.current.children.forEach((c, i) => { c.position.y = 2.6 + Math.sin(T.value * 0.5 + i) * 0.12 + (i % 3) * 0.9; c.rotation.y = -0.35 * Math.sign(c.position.x) + Math.sin(T.value * 0.3 + i) * 0.08 })
  })
  return (
    <group position={[0, 0, zOf(5)]} onClick={open('scientific')} {...clickable}>
      <group ref={g}>
        {items.map((t, i) => (
          <mesh key={i} position={[-4.8 + (i % 4) * 2.05, 2.6, -1 - Math.floor(i / 4) * 2.4 + (i % 2) * 0.6]} castShadow>
            <planeGeometry args={[1.5, 2.05]} />
            <meshPhysicalMaterial map={t} roughness={0.15} clearcoat={1} side={THREE.DoubleSide} transparent opacity={0.96} />
          </mesh>
        ))}
      </group>
      {[-4.8, -2.75, -0.7, 1.35].map((x) => <mesh key={x} position={[x, (H + 3) / 2, -2]}><cylinderGeometry args={[0.004, 0.004, H - 3, 3]} /><meshBasicMaterial color="#7a6a55" /></mesh>)}
    </group>
  )
}

// VI · Oratory: a lectern with bronze rings rippling outward like a voice in a hall.
function Voice() {
  const rings = useRef<THREE.Group>(null)
  const m = useMemo(gold, [])
  useFrame(() => {
    rings.current?.children.forEach((c, i) => {
      const ph = (T.value * 0.25 + i / 7) % 1
      c.scale.setScalar(0.4 + ph * 5); c.position.y = 2.4 + ph * 0.4
      ;((c as THREE.Mesh).material as THREE.MeshPhysicalMaterial).opacity = 1 - ph
    })
  })
  const mats = useMemo(() => Array.from({ length: 7 }, () => { const x = m.clone(); x.transparent = true; return x }), [m])
  return (
    <group position={[0, 0, zOf(6)]} onClick={open('oratory')} {...clickable}>
      <mesh position={[0, 0.6, 0]} castShadow><boxGeometry args={[0.9, 1.2, 0.6]} /><meshStandardMaterial color="#2a2420" roughness={0.4} /></mesh>
      <mesh position={[0, 1.22, 0.05]} rotation={[-0.35, 0, 0]} material={m}><boxGeometry args={[0.9, 0.04, 0.6]} /></mesh>
      <group ref={rings}>{mats.map((mt, i) => <mesh key={i} material={mt} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1, 0.012, 8, 128]} /></mesh>)}</group>
    </group>
  )
}

// VII · Meraki: a wall of framed works, each pooled in light.
const ART = ['meraki', 'oratory', 'conference', 'quiz', 'scientific']
function Gallery() {
  const tex = useLoader(THREE.TextureLoader, ART.map((a) => `assets/covers/${a}.jpg`))
  tex.forEach((t) => { t.colorSpace = THREE.SRGBColorSpace })
  const frame = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1e1a16', roughness: 0.5 }), [])
  return (
    <group position={[0, 0, zOf(7)]} onClick={open('meraki')} {...clickable}>
      {tex.map((t, i) => {
        const x = (i - 2) * 2.9, w = 2.1, h = 1.5
        return (
          <group key={i} position={[-W / 2 + 0.08, 2.5 + (i % 2) * 0.3, -x]} rotation={[0, Math.PI / 2, 0]}>
            <mesh material={frame} position={[0, 0, -0.03]} castShadow><boxGeometry args={[w + 0.16, h + 0.16, 0.06]} /></mesh>
            <mesh><planeGeometry args={[w, h]} /><meshStandardMaterial map={t} roughness={0.7} /></mesh>
            <Spot position={[0, 3.5, 3]} aim={[0, 0, 0]} angle={0.32} penumbra={0.8} intensity={30} distance={8} color="#ffe8cc" />
          </group>
        )
      })}
    </group>
  )
}

// VIII · Visit: an atrium open to the sky with a still reflecting pool.
function Atrium() {
  const q = useAxon((s) => s.quality)
  return (
    <group position={[0, 0, zOf(8)]} onClick={open('visit')} {...clickable}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -3]}>
        <planeGeometry args={[9, 9]} />
        {q === 'light' ? <meshStandardMaterial color="#5f6a70" metalness={0.9} roughness={0.08} /> : <MeshReflectorMaterial resolution={512} mirror={0.9} mixStrength={2} roughness={0.05} color="#7b858a" metalness={0.5} />}
      </mesh>
      <mesh position={[0, H + 0.7, -3]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[4, 64]} /><meshBasicMaterial color="#cfe2ee" toneMapped={false} /></mesh>
      <mesh position={[0, 0.12, -3]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[4.5, 4.9, 64]} /><meshStandardMaterial color="#e8e0d2" roughness={0.3} /></mesh>
      <pointLight position={[0, 9, -3]} intensity={60} distance={20} color="#eaf3ff" />
    </group>
  )
}

export default function MuseumScene() {
  const q = useAxon((s) => s.quality)
  return (
    <>
      <fog attach="fog" args={['#e8dfd2', 30, 90]} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} color="#fff4e2" position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 40, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffd9a8" position={[-6, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[20, 4, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#cfe0ff" position={[6, 2, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[20, 4, 1]} />
      </Environment>
      <hemisphereLight args={['#fff4e2', '#b9a891', 0.7]} />
      <directionalLight position={[6, 22, 8]} intensity={2.6} color="#fff0dc" castShadow={q !== 'light'} shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-far={60} shadow-bias={-0.0004} />
      <CameraPath poses={POSES} focus={FOCUS} parallax={0.2} />
      <Architecture />
      <BrainSculpture />
      <Kinetic />
      <GlassHeart />
      <Amphitheatre />
      <Exhibition />
      <Voice />
      <Gallery />
      <Atrium />
      {q !== 'light' && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          {q === 'cinematic' ? <N8AO aoRadius={1.6} intensity={2.4} distanceFalloff={1} halfRes /> : <></>}
          <Bloom mipmapBlur intensity={0.35} luminanceThreshold={0.9} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.35} darkness={0.35} />
        </EffectComposer>
      )}
    </>
  )
}
