import { useFrame, useThree } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import { EffectComposer, Bloom, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import { CameraPath, T, clickable, useFocus, type Pose } from '../shared/Stage'
import { scroll } from '../shared/scroll'
import type { ChapterId } from '../shared/content'
import { useAxon } from '../../store'

export const ORDER: ChapterId[] = ['workshop', 'quiz', 'sherlocked', 'conference', 'scientific', 'oratory', 'meraki', 'visit']

// ---- deterministic noise for building terrain on the CPU
const rnd = (s: number) => { let x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x) }
function vnoise(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z)
  const fx = x - ix, fy = y - iy, fz = z - iz
  const s = (t: number) => t * t * (3 - 2 * t)
  const h = (a: number, b: number, c: number) => rnd(a * 157 + b * 113 + c * 271)
  const l = (a: number, b: number, t: number) => a + (b - a) * t
  const u = s(fx), v = s(fy), w = s(fz)
  return l(l(l(h(ix, iy, iz), h(ix + 1, iy, iz), u), l(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), u), v),
    l(l(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), u), l(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), u), v), w)
}
const fbm = (x: number, y: number, z: number) => vnoise(x, y, z) * 0.55 + vnoise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.15

// Islands sit on an open spiral so the camera can fly around the outside of the ring.
const ISL = ORDER.map((id, i) => {
  const a = i * 0.82 - 0.4
  const R = 46 + (i % 2) * 8
  return { id, i, r: 7 + rnd(i + 3) * 2.5, pos: new THREE.Vector3(Math.cos(a) * R, -4 + Math.sin(i * 1.7) * 6, -Math.sin(a) * R - 30), a }
})

const v3 = (p: THREE.Vector3): [number, number, number] => [p.x, p.y, p.z]
const view = (k: number, dist: number, up: number, side = 0.35) => {
  const s = ISL[k]
  const out = new THREE.Vector3(Math.cos(s.a + side), 0, -Math.sin(s.a + side)).multiplyScalar(dist)
  return { pos: v3(s.pos.clone().add(out).add(new THREE.Vector3(0, up, 0))), look: v3(s.pos.clone().add(new THREE.Vector3(0, 1.5, 0))) }
}
export const POSES: Pose[] = [
  { pos: [12, 26, 62], look: [6, -2, -32], fov: 46 },
  ...ISL.map((_, k) => ({ ...view(k, 30, 9), fov: 38 })),
]
// the stay chapter ends on a wide golden view over the whole archipelago
POSES[8] = { ...view(7, 34, 12, 0.6), fov: 44 }
const FOCUS: Partial<Record<ChapterId, Pose>> = Object.fromEntries(ISL.map((s, k) => [s.id, { ...view(k, 17, 5, 0.25), fov: 36 }]))

// ---------------------------------------------------------------------------------------
// One floating island: a grassy, gently hilly top over a jagged, hanging rock root.
function islandGeo(seed: number, r: number) {
  const prof: THREE.Vector2[] = []
  const N = 22
  for (let k = 0; k <= N; k++) { const t = k / N; prof.push(new THREE.Vector2(r * Math.sin(t * Math.PI / 2) ** 0.4 * 1.0, 0.25 * (1 - t))) }
  for (let k = 1; k <= 18; k++) { const t = k / 18; prof.push(new THREE.Vector2(r * (1 - t) ** 1.6 * (1 - 0.08 * t), -t * r * 1.3)) }
  const g = new THREE.LatheGeometry(prof.reverse(), 72)
  const p = g.attributes.position as THREE.BufferAttribute
  const col = new Float32Array(p.count * 3)
  const grass = new THREE.Color('#7d9a4f'), grass2 = new THREE.Color('#a7b665'), soil = new THREE.Color('#8c6a4a'), rock = new THREE.Color('#6f6156'), rock2 = new THREE.Color('#9a8573')
  const c = new THREE.Color(), v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = fbm(v.x * 0.25 + seed, v.y * 0.25, v.z * 0.25)
    const top = v.y > -0.05
    if (top) {
      const d = Math.hypot(v.x, v.z) / r
      v.y += (fbm(v.x * 0.18 + seed * 3, 0, v.z * 0.18) - 0.45) * 1.6 * (1 - d * d) + 0.2
      c.copy(grass).lerp(grass2, fbm(v.x * 0.5, seed, v.z * 0.5)).lerp(soil, Math.max(0, d - 0.9) * 6)
    } else {
      const depth = -v.y / (r * 1.3)
      const k = 1 + (n - 0.5) * 0.7 + Math.sin(Math.atan2(v.z, v.x) * 7 + seed) * 0.08 * depth
      v.x *= k; v.z *= k
      v.y -= (vnoise(v.x * 0.6, seed, v.z * 0.6)) * depth * r * 0.5
      c.copy(rock).lerp(rock2, vnoise(v.x * 0.9, v.y * 0.9, v.z * 0.9)).lerp(soil, Math.max(0, 1 - depth * 8))
    }
    p.setXYZ(i, v.x, v.y, v.z)
    col.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}
const heightAt = (_u: number, r: number, x: number, z: number, seed: number) => {
  const d = Math.hypot(x, z) / r
  return 0.25 + (fbm(x * 0.18 + seed * 3, 0, z * 0.18) - 0.45) * 1.6 * (1 - d * d) + 0.2
}

// Swaying vegetation: everything above the ground line bends with a slow wind.
function windy(params: THREE.MeshStandardMaterialParameters, key: string, amp = 0.15) {
  const m = new THREE.MeshStandardMaterial(params)
  m.customProgramCacheKey = () => key
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = T
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 wp = (instanceMatrix * vec4(0.0,0.0,0.0,1.0)).xyz;
      float bend = max(position.y, 0.0);
      transformed.x += sin(uTime * 1.3 + wp.x * 0.7 + wp.z * 0.3) * ${amp.toFixed(3)} * bend * bend;
      transformed.z += cos(uTime * 1.1 + wp.z * 0.6) * ${(amp * 0.6).toFixed(3)} * bend * bend;`)
  }
  return m
}

const treeGeo = (() => {
  const trunk = new THREE.CylinderGeometry(0.06, 0.1, 0.8, 6); trunk.translate(0, 0.4, 0)
  const c1 = new THREE.ConeGeometry(0.55, 1.3, 8); c1.translate(0, 1.3, 0)
  const c2 = new THREE.ConeGeometry(0.4, 1.0, 8); c2.translate(0, 1.9, 0)
  const paint = (g: THREE.BufferGeometry, hex: string) => { const c = new THREE.Color(hex); const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
  return mergeGeometries([paint(trunk, '#5a4030'), paint(c1, '#4d6b37'), paint(c2, '#5f7f3f')].map((g) => g.toNonIndexed()))
})()

function Trees({ seed, r, n, avoid = 0 }: { seed: number; r: number; n: number; avoid?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const mat = useMemo(() => windy({ vertexColors: true, roughness: 0.9 }, 'arch-tree', 0.05), [])
  useEffect(() => {
    const m = ref.current; if (!m) return
    const o = new THREE.Object3D(); let k = 0, tries = 0
    while (k < n && tries < n * 20) {
      tries++
      const a = rnd(seed * 31 + tries) * Math.PI * 2, d = Math.sqrt(rnd(seed * 17 + tries * 3)) * r * 0.9
      if (d < avoid) continue
      const x = Math.cos(a) * d, z = Math.sin(a) * d
      o.position.set(x, heightAt(0, r, x, z, seed) - 0.05, z)
      o.scale.setScalar(0.6 + rnd(tries + seed) * 0.8); o.rotation.y = rnd(tries) * 6
      o.updateMatrix(); m.setMatrixAt(k++, o.matrix)
    }
    m.count = k; m.instanceMatrix.needsUpdate = true
  }, [seed, r, n, avoid])
  return <instancedMesh ref={ref} args={[treeGeo, mat, n]} castShadow receiveShadow />
}

// A ribbon of falling water with foam streaks scrolling down it, and a little mist.
const fallMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: T },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; vec3 p = position; p.z += sin(uv.y * 6.0) * 0.1 * (1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
  fragmentShader: `uniform float uTime; varying vec2 vU;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    void main(){
      vec2 q = vec2(vU.x * 9.0, vU.y * 3.0 + uTime * 1.6);
      float s = h(floor(q)) * 0.6 + h(floor(q * vec2(1.0, 3.0) + 7.0)) * 0.4;
      float edge = smoothstep(0.0, 0.25, vU.x) * smoothstep(1.0, 0.75, vU.x);
      float fade = smoothstep(0.0, 0.35, vU.y);
      float a = (0.45 + 0.5 * s) * edge * fade;
      gl_FragColor = vec4(mix(vec3(0.62, 0.8, 0.9), vec3(1.0), s), a);
    }`,
})
function Waterfall({ angle, r, y = 0.2, len = 14, w = 1.4 }: { angle: number; r: number; y?: number; len?: number; w?: number }) {
  const m = useMemo(fallMat, [])
  return (
    <group rotation={[0, angle, 0]}>
      <mesh position={[r - 0.15, y - len / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={m}><planeGeometry args={[w, len, 1, 16]} /></mesh>
      <mesh position={[r * 0.75, y + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[r * 0.5, w * 0.8]} /><meshStandardMaterial color="#6fa3b8" roughness={0.05} metalness={0.3} /></mesh>
    </group>
  )
}

// ---- miniature worlds, one per island
const white = () => new THREE.MeshStandardMaterial({ color: '#f1ebe0', roughness: 0.8 })
const terra = () => new THREE.MeshStandardMaterial({ color: '#b86b4b', roughness: 0.8 })
const darkm = () => new THREE.MeshStandardMaterial({ color: '#33302d', roughness: 0.5, metalness: 0.3 })
const glow = (c: string) => new THREE.MeshStandardMaterial({ color: '#222', emissive: c, emissiveIntensity: 2.4 })

function Pavilion() { // workshops: a teaching hall with a glowing lantern roof
  const w = useMemo(white, []), t = useMemo(terra, []), g = useMemo(() => glow('#ffcf8a'), [])
  return (
    <group position={[0, 0.5, 0]}>
      <mesh position={[0, 0.9, 0]} material={w} castShadow receiveShadow><boxGeometry args={[4, 1.8, 2.6]} /></mesh>
      <mesh position={[0, 2.3, 0]} rotation={[0, Math.PI / 4, 0]} material={t} castShadow><coneGeometry args={[3.3, 1.2, 4]} /></mesh>
      <mesh position={[0, 3.0, 0]} material={g}><boxGeometry args={[0.6, 0.4, 0.6]} /></mesh>
      {[-1.5, -0.5, 0.5, 1.5].map((x) => <mesh key={x} position={[x, 0.7, 1.32]} material={g}><boxGeometry args={[0.45, 0.8, 0.02]} /></mesh>)}
    </group>
  )
}
function Beacon() { // quiz: a lighthouse whose lamp sweeps the sky
  const w = useMemo(white, []), t = useMemo(terra, []), g = useMemo(() => glow('#fff1c9'), [])
  const beam = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (beam.current) beam.current.rotation.y += dt * 0.8 })
  return (
    <group position={[0, 0.4, 0]}>
      <mesh position={[0, 2.4, 0]} material={w} castShadow><cylinderGeometry args={[0.45, 0.75, 4.8, 20]} /></mesh>
      {[1.2, 2.6, 4].map((y) => <mesh key={y} position={[0, y, 0]} material={t}><cylinderGeometry args={[0.62 - y * 0.04, 0.66 - y * 0.04, 0.4, 20]} /></mesh>)}
      <mesh position={[0, 5.2, 0]} material={g}><cylinderGeometry args={[0.38, 0.38, 0.6, 16]} /></mesh>
      <mesh position={[0, 5.75, 0]} material={t}><coneGeometry args={[0.55, 0.6, 16]} /></mesh>
      <group ref={beam} position={[0, 5.2, 0]}>
        <mesh position={[4, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.9, 8, 24, 1, true]} /><meshBasicMaterial color="#fff3d0" transparent opacity={0.12} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} /></mesh>
      </group>
    </group>
  )
}
function Maze() { // sherlocked: a hedge maze with a lit room at its heart
  const hedge = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3e5a2c', roughness: 1 }), [])
  const g = useMemo(() => glow('#ff9a6b'), [])
  const walls = useMemo(() => {
    const n = 7, s = 0.85, out: [number, number, number, number][] = []
    for (let i = 0; i <= n; i++) for (let j = 0; j < n; j++) {
      if (rnd(i * 13 + j * 7) > 0.42 || i === 0 || i === n) if (!(i === 0 && j === 3)) out.push([(i - n / 2) * s, (j - n / 2 + 0.5) * s, s, 0])
      if (rnd(i * 5 + j * 11 + 99) > 0.45 || i === 0 || i === n) if (!(i === n && j === 3)) out.push([(j - n / 2 + 0.5) * s, (i - n / 2) * s, s, 1])
    }
    return out
  }, [])
  return (
    <group position={[0, 0.45, 0]}>
      {walls.map(([x, z, l, rot], k) => <mesh key={k} position={[x, 0.3, z]} rotation={[0, rot ? Math.PI / 2 : 0, 0]} material={hedge} castShadow receiveShadow><boxGeometry args={[0.14, 0.6, l + 0.14]} /></mesh>)}
      <mesh position={[0, 0.35, 0]} material={g}><boxGeometry args={[0.5, 0.5, 0.5]} /></mesh>
    </group>
  )
}
function Forum() { // conference: an open-air amphitheatre
  const w = useMemo(white, [])
  const tiers = useMemo(() => mergeGeometries(Array.from({ length: 5 }, (_, k) => { const g = new THREE.CylinderGeometry(1.6 + k * 0.5, 1.6 + k * 0.5, 0.18 * (k + 1), 40, 1, false, 0, Math.PI * 1.1); g.translate(0, 0.09 * (k + 1), 0); return g })), [])
  return (
    <group position={[0, 0.45, 0]} rotation={[0, 2.3, 0]}>
      <mesh geometry={tiers} material={w} castShadow receiveShadow />
      <mesh position={[0, 0.05, 0]} material={w}><cylinderGeometry args={[1.1, 1.1, 0.1, 32]} /></mesh>
    </group>
  )
}
function Observatory() { // scientific: a domed observatory with its slit open
  const w = useMemo(white, []), d = useMemo(darkm, [])
  const dome = useRef<THREE.Group>(null)
  useFrame(() => { if (dome.current) dome.current.rotation.y = Math.sin(T.value * 0.2) * 0.8 })
  return (
    <group position={[0, 0.45, 0]}>
      <mesh position={[0, 0.8, 0]} material={w} castShadow receiveShadow><cylinderGeometry args={[1.6, 1.7, 1.6, 32]} /></mesh>
      <group ref={dome} position={[0, 1.6, 0]}>
        <mesh castShadow><sphereGeometry args={[1.6, 32, 16, 0.2, Math.PI * 2 - 0.4, 0, Math.PI / 2]} /><meshStandardMaterial color="#c7ccd0" metalness={0.8} roughness={0.25} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0.5, 0.6]} rotation={[0.9, 0, 0]} material={d}><cylinderGeometry args={[0.18, 0.24, 2, 16]} /></mesh>
      </group>
    </group>
  )
}
function Stones() { // oratory: a ring of standing stones around a speaker's stone
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: '#a39a90', roughness: 0.95, flatShading: true }), [])
  return (
    <group position={[0, 0.45, 0]}>
      {Array.from({ length: 11 }, (_, i) => { const a = i / 11 * Math.PI * 2; const h = 1.3 + rnd(i) * 0.9; return <mesh key={i} position={[Math.cos(a) * 3, h / 2, Math.sin(a) * 3]} rotation={[0, -a, (rnd(i + 4) - 0.5) * 0.15]} material={m} castShadow><boxGeometry args={[0.5, h, 0.32]} /></mesh> })}
      <mesh position={[0, 0.35, 0]} material={m} castShadow><cylinderGeometry args={[0.6, 0.75, 0.7, 7]} /></mesh>
    </group>
  )
}
function Studio() { // meraki: an artist's cottage among trees, above its own waterfall
  const w = useMemo(white, []), t = useMemo(terra, []), g = useMemo(() => glow('#ffd59e'), [])
  return (
    <group position={[-1.5, 0.5, 0.5]}>
      <mesh position={[0, 0.6, 0]} material={w} castShadow receiveShadow><boxGeometry args={[1.8, 1.2, 1.4]} /></mesh>
      <mesh position={[0, 1.55, 0]} rotation={[0, 0, Math.PI / 2]} material={t} castShadow><cylinderGeometry args={[0.8, 0.8, 2.0, 3]} /></mesh>
      <mesh position={[0.4, 0.55, 0.71]} material={g}><boxGeometry args={[0.4, 0.5, 0.02]} /></mesh>
    </group>
  )
}
function Village({ r, seed }: { r: number; seed: number }) { // visit: a hill village with lanterns and a pier
  const w = useMemo(white, []), t = useMemo(terra, []), g = useMemo(() => glow('#ffc477'), [])
  const houses = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: Math.cos(i * 2.4) * (1.6 + i * 0.4), z: Math.sin(i * 2.4) * (1.6 + i * 0.4), s: 0.6 + rnd(i) * 0.5, r: rnd(i + 9) * 3 })), [])
  return (
    <group position={[0, 0.45, 0]}>
      {houses.map((h, i) => (
        <group key={i} position={[h.x, heightAt(0, r, h.x, h.z, seed) - 0.45, h.z]} rotation={[0, h.r, 0]} scale={h.s}>
          <mesh position={[0, 0.5, 0]} material={w} castShadow receiveShadow><boxGeometry args={[1, 1, 1.2]} /></mesh>
          <mesh position={[0, 1.25, 0]} rotation={[0, 0, Math.PI / 2]} material={t} castShadow><cylinderGeometry args={[0.6, 0.6, 1.1, 3]} /></mesh>
          <mesh position={[0, 0.45, 0.61]} material={g}><boxGeometry args={[0.25, 0.3, 0.02]} /></mesh>
        </group>
      ))}
    </group>
  )
}
const MINI: Record<ChapterId, (p: { r: number; seed: number }) => JSX.Element> = { workshop: Pavilion, quiz: Beacon, sherlocked: Maze, conference: Forum, scientific: Observatory, oratory: Stones, meraki: Studio, visit: Village }
const FALLS: Partial<Record<ChapterId, number[]>> = { workshop: [2.2], meraki: [0.4, 1.1], visit: [3.6], oratory: [5.2] }

function Island({ s }: { s: (typeof ISL)[number] }) {
  const geo = useMemo(() => islandGeo(s.i + 1, s.r), [s])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), [])
  const g = useRef<THREE.Group>(null)
  const id = useFocus((st) => st.id)
  const Mini = MINI[s.id]
  useFrame(() => {
    if (!g.current) return
    g.current.position.y = s.pos.y + Math.sin(T.value * 0.35 + s.i * 1.3) * 0.35
    g.current.rotation.y = s.i * 1.1 + Math.sin(T.value * 0.07 + s.i) * 0.05
  })
  return (
    <group ref={g} position={s.pos.toArray()} onClick={(e) => { e.stopPropagation(); useFocus.getState().open(s.id) }} {...clickable}>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <Mini r={s.r} seed={s.i + 1} />
      <Trees seed={s.i + 1} r={s.r} n={s.id === 'meraki' ? 60 : 26} avoid={s.id === 'oratory' ? 3.6 : s.id === 'visit' ? 4.2 : 2.6} />
      {(FALLS[s.id] || []).map((a) => <Waterfall key={a} angle={a} r={s.r * 0.97} len={s.r * 1.6} />)}
      {id === s.id && <pointLight position={[0, 6, 0]} intensity={30} distance={18} color="#ffe2b0" />}
    </group>
  )
}

// ---- soft billboard clouds drifting through the archipelago
function Clouds({ n }: { n: number }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: T, uSun: { value: new THREE.Color('#ffe7c4') } },
    vertexShader: `attribute vec4 aC; uniform float uTime; varying vec2 vU; varying float vS;
      void main(){ vU = uv; vS = aC.w;
        vec3 c = aC.xyz; c.x = mod(c.x + uTime * (0.6 + aC.w * 0.6) + 200.0, 400.0) - 200.0;
        vec4 mv = modelViewMatrix * vec4(c, 1.0);
        mv.xy += position.xy * (14.0 + aC.w * 22.0) * vec2(1.6, 1.0);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uSun; varying vec2 vU; varying float vS;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 p = vU - 0.5; float d = length(p * vec2(1.0, 1.5));
        float f = n(vU * 4.0 + vS * 10.0 + uTime * 0.02) * 0.6 + n(vU * 9.0 - vS * 7.0) * 0.4;
        float a = smoothstep(0.5, 0.1, d + (f - 0.5) * 0.35) * 0.7;
        vec3 col = mix(vec3(0.78, 0.83, 0.9), uSun, smoothstep(-0.2, 0.4, p.y + f * 0.2));
        gl_FragColor = vec4(col, a); }`,
  }), [])
  const geo = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1) as unknown as THREE.InstancedBufferGeometry)
    const a = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) a.set([(rnd(i) - 0.5) * 400, -26 + rnd(i + 50) * 34 - (i % 3 === 0 ? 14 : 0), -30 + (rnd(i + 99) - 0.5) * 220, rnd(i + 7)], i * 4)
    g.setAttribute('aC', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n
    return g
  }, [n])
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={2} />
}

// ---- sky and sun; the sun lowers from late morning to golden hour as you travel
function SkySun() {
  const { scene, gl } = useThree()
  const q = useAxon((s) => s.quality)
  const sky = useMemo(() => { const s = new Sky(); s.scale.setScalar(4000); const u = s.material.uniforms; u.turbidity.value = 4; u.rayleigh.value = 1.4; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.85; return s }, [])
  const sun = useRef<THREE.DirectionalLight>(null)
  const pm = useMemo(() => new THREE.PMREMGenerator(gl), [gl])
  const envS = useMemo(() => { const s = new THREE.Scene(); const k = new Sky(); k.scale.setScalar(100); Object.assign(k.material.uniforms.turbidity, { value: 4 }); s.add(k); return { s, k } }, [])
  const last = useRef(-1)
  const fog = useMemo(() => new THREE.Fog('#cfdbe2', 90, 420), [])
  const dir = useMemo(() => new THREE.Vector3(), [])
  useEffect(() => { scene.fog = fog; return () => { scene.fog = null; scene.environment = null; pm.dispose() } }, [scene, fog, pm])
  useFrame(() => {
    const p = scroll.p
    const el = THREE.MathUtils.lerp(38, 7, p), az = THREE.MathUtils.lerp(150, 215, p)
    dir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - el), THREE.MathUtils.degToRad(az))
    sky.material.uniforms.sunPosition.value.copy(dir)
    if (sun.current) { sun.current.position.copy(dir).multiplyScalar(120).add(new THREE.Vector3(0, 0, -30)); sun.current.color.setHSL(0.09, 0.7 * p + 0.2, 0.9 - p * 0.12); sun.current.intensity = 3.2 - p * 0.9 }
    fog.color.setRGB(0.81 + p * 0.1, 0.86 - p * 0.03, 0.89 - p * 0.12)
    // rebuild the reflection environment only when the light has visibly moved
    if (Math.abs(p - last.current) > 0.08) {
      last.current = p
      envS.k.material.uniforms.sunPosition.value.copy(dir)
      const rt = pm.fromScene(envS.s, 0.02)
      const old = scene.environment; scene.environment = rt.texture
      if (old && old !== rt.texture) old.dispose()
    }
  })
  return (
    <>
      <primitive object={sky} />
      <hemisphereLight args={['#dbe8f2', '#6b6a55', 0.8]} />
      <directionalLight ref={sun} castShadow={q !== 'light'} shadow-mapSize={[2048, 2048]} shadow-camera-left={-90} shadow-camera-right={90} shadow-camera-top={90} shadow-camera-bottom={-90} shadow-camera-far={300} shadow-bias={-0.0006}>
        <object3D attach="target" position={[0, 0, -30]} />
      </directionalLight>
    </>
  )
}

function Sea() {
  const q = useAxon((s) => s.quality)
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -46, -30]}>
      <planeGeometry args={[1400, 1400]} />
      {q === 'light'
        ? <meshStandardMaterial color="#58808f" roughness={0.15} metalness={0.6} />
        : <MeshReflectorMaterial resolution={q === 'cinematic' ? 1024 : 512} mirror={0.6} mixBlur={6} mixStrength={1.4} blur={[200, 60]} roughness={0.35} color="#4d7484" metalness={0.4} />}
    </mesh>
  )
}

export default function ArchipelagoScene() {
  const q = useAxon((s) => s.quality)
  return (
    <>
      <SkySun />
      <CameraPath poses={POSES} focus={FOCUS} parallax={0.3} />
      {ISL.map((s) => <Island key={s.id} s={s} />)}
      <Clouds n={q === 'light' ? 26 : 60} />
      <Sea />
      {q !== 'light' && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom mipmapBlur intensity={0.4} luminanceThreshold={0.92} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.4} darkness={0.3} />
        </EffectComposer>
      )}
    </>
  )
}
