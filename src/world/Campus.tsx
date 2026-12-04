import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { MeshReflectorMaterial, Text } from '@react-three/drei'
import { useModel } from './model'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { A, box, litWindows, M, planarUV } from './materials'
import { DESTS, RING, height, type Dest } from './terrain'
import { live, U, useWorld } from './state'
import { useAxon } from '../store'

export const SERIF = A + 'fonts/fraunces-600.woff'
export const SANS = A + 'fonts/sans-500.woff'

const loader = new THREE.TextureLoader()
let medTex: THREE.Texture | null = null
export const medallion = () => {
  if (!medTex) { medTex = loader.load('assets/medallion.png'); medTex.colorSpace = THREE.SRGBColorSpace; medTex.center.set(0.5, 0.5); medTex.rotation = Math.PI / 2 }
  return medTex
}

// Door openness per destination, eased by the camera rig as you approach to go inside.
export const doors: Record<string, number> = {}
export const doorTarget: Record<string, number> = {}

function Windows({ mats, mat }: { mats: THREE.Matrix4[]; mat?: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const m = useMemo(() => mat ?? M().windows, [mat])
  useEffect(() => { const im = ref.current; if (!im) return; mats.forEach((x, i) => im.setMatrixAt(i, x)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere() }, [mats])
  return <instancedMesh ref={ref} args={[undefined, m, mats.length]}><planeGeometry args={[1, 1]} /></instancedMesh>
}
const tmpO = new THREE.Object3D()
const mtx = (x: number, y: number, z: number, ry: number, sx: number, sy: number) => { tmpO.position.set(x, y, z); tmpO.rotation.set(0, ry, 0); tmpO.scale.set(sx, sy, 1); tmpO.updateMatrix(); return tmpO.matrix.clone() }
// a rectangular facade grid on the face of a box (face normal +Z at z = d)
function grid(cx: number, cy: number, z: number, ry: number, w: number, rows: number, cols: number, ww: number, wh: number, gapY: number) {
  const out: THREE.Matrix4[] = []
  const c = Math.cos(ry), s = Math.sin(ry)
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const lx = -w / 2 + (k + 0.5) * (w / cols)
    const y = cy + r * gapY
    out.push(mtx(cx + lx * c + z * s, y, -lx * s + z * c + 0, ry, ww, wh))
  }
  return out
}

// ---------------------------------------------------------------------------------------
// The Concourse: a ring building around an open courtyard.
function ringSector(r0: number, r1: number, a0: number, a1: number, h: number) {
  const s = new THREE.Shape()
  const N = 96
  for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * (i / N); const x = Math.cos(a) * r1, y = Math.sin(a) * r1; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y) }
  for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * (i / N); s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0) }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 4 })
  g.rotateX(-Math.PI / 2) // extrude upwards, shape in XZ (y of shape becomes -z)
  return planarUV(g, 3)
}

function Concourse() {
  const mt = M()
  const gate = THREE.MathUtils.degToRad(9)
  const { drum, upper, roof, walk, plinth, fins, cols, winOut, winIn } = useMemo(() => {
    const drum = ringSector(RING.inner + 3, RING.outer - 2, gate, Math.PI * 2 - gate, 6.2)
    const upper = ringSector(RING.inner + 4.5, RING.outer - 4, gate, Math.PI * 2 - gate, 5.2); upper.translate(0, 7.4, 0)
    const roof = ringSector(RING.inner + 0.5, RING.outer + 1.6, gate * 0.6, Math.PI * 2 - gate * 0.6, 0.7); roof.translate(0, 12.6, 0)
    const walk = ringSector(RING.inner - 1.5, RING.inner + 3.2, gate, Math.PI * 2 - gate, 0.45); walk.translate(0, 6.2, 0)
    const plinth = ringSector(RING.inner - 2.5, RING.outer + 2.5, 0, Math.PI * 2, 0.6)
    // vertical concrete fins on the outer face, a brise-soleil
    const fin = box(0.35, 11.6, 1.6, 2); const fins: THREE.BufferGeometry[] = []
    for (let a = gate + 0.04; a < Math.PI * 2 - gate; a += 0.052) { const g = fin.clone(); g.rotateY(a); g.translate(Math.cos(a) * (RING.outer - 1.3), 6.4, -Math.sin(a) * (RING.outer - 1.3)); fins.push(g) }
    // the inner colonnade
    const col = new THREE.CylinderGeometry(0.42, 0.48, 6.2, 16); const cols: THREE.BufferGeometry[] = []
    for (let a = gate + 0.06; a < Math.PI * 2 - gate; a += 0.15) { const g = col.clone(); g.translate(Math.cos(a) * (RING.inner - 1), 3.1 + 0.6, -Math.sin(a) * (RING.inner - 1)); cols.push(g) }
    const winOut: THREE.Matrix4[] = [], winIn: THREE.Matrix4[] = []
    for (let a = gate + 0.07; a < Math.PI * 2 - gate; a += 0.052) {
      for (const [y, h] of [[3.6, 3.4], [9.9, 3.6]] as const) { const r = RING.outer - 2.05 - (y > 6 ? 1.9 : 0); winOut.push(mtx(Math.cos(a) * r, y + 0.6, -Math.sin(a) * r, a + Math.PI / 2, 2.0, h)) }
    }
    for (let a = gate + 0.05; a < Math.PI * 2 - gate; a += 0.075) {
      if (Math.abs(a - Math.PI) < 0.16) continue // the main doors
      for (const [y, h] of [[3.4, 3.2], [9.8, 3.4]] as const) { const r = RING.inner + 3.05 + (y > 6 ? 1.5 : 0); winIn.push(mtx(Math.cos(a) * r, y + 0.6, -Math.sin(a) * r, a - Math.PI / 2, 1.6, h)) }
    }
    return { drum, upper, roof, walk, plinth, fins: mergeGeometries(fins), cols: mergeGeometries(cols), winOut, winIn }
  }, [gate])
  return (
    <group>
      <mesh geometry={plinth} material={mt.sandstone} receiveShadow />
      <group position={[0, 0.6, 0]}>
        <mesh geometry={drum} material={mt.plaster} castShadow receiveShadow />
        <mesh geometry={upper} material={mt.plaster} castShadow receiveShadow />
        <mesh geometry={roof} material={mt.concrete} castShadow receiveShadow />
        <mesh geometry={walk} material={mt.concrete} castShadow receiveShadow />
        <mesh geometry={fins} material={mt.concrete} castShadow receiveShadow />
        <mesh geometry={cols} material={mt.plaster} castShadow receiveShadow />
        <Windows mats={winOut} />
        <Windows mats={winIn} />
      </group>
      <Gate />
      <MainDoors />
      <Courtyard />
      <Text font={SERIF} fontSize={1.5} color="#3b2f25" position={[RING.outer + 1.27, 13.4, 0]} rotation={[0, Math.PI / 2, 0]} anchorX="center" letterSpacing={0.08}>AXON ’26</Text>
    </group>
  )
}

// East gateway where the avenue enters the courtyard: two pylons and a lintel with the medallion.
function Gate() {
  const mt = M()
  const tex = medallion()
  const face = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, metalness: 0.4, roughness: 0.5, transparent: true }), [tex])
  return (
    <group position={[RING.outer - 4, 0.6, 0]}>
      {[-1, 1].map((s) => <mesh key={s} geometry={box(10, 14.2, 3.2)} material={mt.laterite} position={[0, 7.1, s * 7.6]} castShadow receiveShadow />)}
      <mesh geometry={box(10.4, 2, 18.4)} material={mt.concrete} position={[0, 13.4, 0]} castShadow receiveShadow />
      {[-1.2, 1.2].map((z) => <mesh key={z} material={M().bronze} position={[5.3, 11.9, z]}><cylinderGeometry args={[0.05, 0.05, 1.2, 6]} /></mesh>)}
      <group position={[5.3, 9.2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh material={M().bronze} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[2.35, 2.35, 0.3, 64]} /></mesh>
        <mesh material={face} position={[0, 0, 0.16]}><circleGeometry args={[2.2, 64]} /></mesh>
      </group>
    </group>
  )
}

// The main doors on the courtyard's west side: bronze leaves under the medallion.
function MainDoors() {
  const L = useRef<THREE.Group>(null), R = useRef<THREE.Group>(null)
  const tex = medallion()
  const mt = M()
  const face = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, metalness: 0.35, roughness: 0.5, transparent: true }), [tex])
  const glow = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a1d12', emissive: '#ffbe7a', emissiveIntensity: 1.4 }), [])
  useFrame((_, dt) => {
    const t = THREE.MathUtils.damp(doors.hall ?? 0, doorTarget.hall ?? 0, 2.4, dt); doors.hall = t
    if (L.current) L.current.rotation.y = -t * 1.45
    if (R.current) R.current.rotation.y = t * 1.45
    glow.emissiveIntensity = 0.6 + t * 2.2 + live.lamps * 0.8
  })
  const x = -(RING.inner + 3.05)
  return (
    <group position={[x, 0.6, 0]} rotation={[0, Math.PI / 2, 0]}>
      {/* the lit hall behind the doors */}
      <mesh material={glow} position={[0, 4, -1.2]}><planeGeometry args={[6, 8]} /></mesh>
      <mesh geometry={box(9.6, 1.2, 1.6)} material={mt.bronze} position={[0, 8.6, 0]} castShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={box(1.1, 8.6, 1.6)} material={mt.bronze} position={[s * 4.3, 4.3, 0]} castShadow />)}
      <group ref={L} position={[-3.75, 0, 0.3]}>
        <mesh geometry={box(3.7, 8, 0.25)} material={mt.bronze} position={[1.85, 4, 0]} castShadow />
        {[1.6, 3.2, 4.8, 6.4].map((y) => <mesh key={y} geometry={box(3.2, 0.08, 0.32)} material={mt.darkMetal} position={[1.85, y, 0]} />)}
      </group>
      <group ref={R} position={[3.75, 0, 0.3]}>
        <mesh geometry={box(3.7, 8, 0.25)} material={mt.bronze} position={[-1.85, 4, 0]} castShadow />
        {[1.6, 3.2, 4.8, 6.4].map((y) => <mesh key={y} geometry={box(3.2, 0.08, 0.32)} material={mt.darkMetal} position={[-1.85, y, 0]} />)}
      </group>
      <group position={[0, 11.2, 0.4]}>
        <mesh material={mt.bronze} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[2.6, 2.6, 0.35, 64]} /></mesh>
        <mesh material={face} position={[0, 0, 0.19]}><circleGeometry args={[2.45, 64]} /></mesh>
      </group>
      <Text font={SANS} fontSize={0.42} color="#efe2c8" position={[0, 14.3, 0.85]} letterSpacing={0.3} anchorX="center">THE CONCOURSE</Text>
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// Courtyard pool. A 2D wave simulation runs on the CPU (128² cells) and becomes the pool's
// normal map; drops fall now and then, and a touch on the water sends out rings.
const POOL_R = 11
class Ripples {
  N = 128; a = new Float32Array(128 * 128); b = new Float32Array(128 * 128)
  img: ImageData; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture
  constructor() {
    const c = document.createElement('canvas'); c.width = c.height = this.N
    this.ctx = c.getContext('2d')!; this.img = this.ctx.createImageData(this.N, this.N)
    this.tex = new THREE.CanvasTexture(c)
  }
  drop(u: number, v: number, s = 1) {
    const N = this.N, cx = Math.floor(u * N), cy = Math.floor(v * N)
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = cx + i, y = cy + j; if (x > 0 && y > 0 && x < N - 1 && y < N - 1) this.a[y * N + x] += s * Math.exp(-(i * i + j * j) / 3) }
  }
  step() {
    const N = this.N, a = this.a, b = this.b
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const k = y * N + x; b[k] = ((a[k - 1] + a[k + 1] + a[k - N] + a[k + N]) * 0.5 - b[k]) * 0.985 }
    this.a = b; this.b = a
    const d = this.img.data, h = this.a
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const k = y * N + x, dx = h[k - 1] - h[k + 1], dy = h[k - N] - h[k + N], o = k * 4
      d[o] = 128 + dx * 90; d[o + 1] = 128 + dy * 90; d[o + 2] = 255; d[o + 3] = 255
    }
    this.ctx.putImageData(this.img, 0, 0); this.tex.needsUpdate = true
  }
}

function Courtyard() {
  const mt = M()
  const sim = useMemo(() => new Ripples(), [])
  const quality = useAxon((s) => s.quality)
  const acc = useRef(0)
  useFrame((_, dt) => {
    acc.current += dt
    if (acc.current < 1 / 40) return
    acc.current = 0
    if (!useAxon.getState().reducedMotion && Math.random() < 0.05) sim.drop(Math.random(), Math.random(), 0.6)
    sim.step()
  })
  const touch = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const p = e.point
    sim.drop((p.x / (POOL_R * 2)) + 0.5, (p.z / (POOL_R * 2)) + 0.5, e.type === 'pointermove' ? 0.25 : 2.2)
  }
  const floor = useMemo(() => { const g = new THREE.RingGeometry(POOL_R + 1.2, RING.inner - 0.5, 96, 4); g.rotateX(-Math.PI / 2); return planarUV(g, 4) }, [])
  const kerb = useMemo(() => { const g = new THREE.TorusGeometry(POOL_R + 0.55, 0.6, 12, 128); g.rotateX(Math.PI / 2); return g }, [])
  const inlay = useMemo(() => new THREE.MeshStandardMaterial({ map: medallion(), roughness: 0.6, metalness: 0.2, color: '#8f7a5e' }), [])
  return (
    <group position={[0, 0.6, 0]}>
      <mesh geometry={floor} material={mt.terrazzo} receiveShadow position={[0, 0.02, 0]} />
      <mesh geometry={kerb} material={mt.marble} position={[0, 0.15, 0]} castShadow receiveShadow />
      {/* the medallion, set in the pool floor and seen through the water from above */}
      <mesh material={inlay} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} position={[0, -0.55, 0]}><circleGeometry args={[POOL_R - 1.5, 64]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]}><circleGeometry args={[POOL_R + 0.1, 64]} /><meshStandardMaterial color="#20343b" roughness={0.9} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} onPointerDown={touch} onPointerMove={touch}>
        <circleGeometry args={[POOL_R + 0.1, 96]} />
        {quality === 'light'
          ? <meshStandardMaterial color="#5f8a96" roughness={0.04} metalness={0.3} transparent opacity={0.72} normalMap={sim.tex} />
          : <MeshReflectorMaterial resolution={quality === 'cinematic' ? 1024 : 512} mixStrength={2.2} mirror={0.85} roughness={0.05} metalness={0.2}
              color="#7aa0a8" transparent opacity={0.8} normalMap={sim.tex} normalScale={new THREE.Vector2(0.6, 0.6)} distortionMap={sim.tex} distortion={0.35} blur={[0, 0]} depthScale={0} />}
      </mesh>
      {/* a ring of courtyard trees in raised planters */}
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; return (
        <group key={i} position={[Math.cos(a) * 19, 0, -Math.sin(a) * 19]}>
          <mesh geometry={box(3.6, 0.8, 3.6)} material={mt.laterite} position={[0, 0.4, 0]} castShadow receiveShadow />
          <mesh position={[0, 0.82, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.3, 3.3]} /><meshStandardMaterial color="#3d2c20" roughness={1} /></mesh>
        </group>) })}
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// Paths, the avenue and lamps.
function Paths() {
  const mt = M()
  const { spokes, avenue, loop, lamps } = useMemo(() => {
    const parts: THREE.BufferGeometry[] = []
    const lamps: THREE.Matrix4[] = []
    for (const d of DESTS) {
      const len = d.r - RING.outer - 18
      const g = new THREE.PlaneGeometry(len, 5.5, 24, 1); g.rotateX(-Math.PI / 2); g.translate(RING.outer + 2 + len / 2, 0, 0); g.rotateY(d.angle)
      parts.push(g)
      for (let t = 0.2; t < 1; t += 0.33) for (const s of [-1, 1]) {
        const r = RING.outer + 2 + len * t, ox = Math.sin(d.angle) * 3.6 * s, oz = Math.cos(d.angle) * 3.6 * s
        const x = Math.cos(d.angle) * r + ox, z = -Math.sin(d.angle) * r + oz
        tmpO.position.set(x, 0, z); tmpO.rotation.set(0, d.angle, 0); tmpO.scale.setScalar(1.4); tmpO.updateMatrix(); lamps.push(tmpO.matrix.clone())
      }
    }
    const spokes = planarUV(mergeGeometries(parts), 3)
    const av = new THREE.PlaneGeometry(700, 9, 140, 2); av.rotateX(-Math.PI / 2); av.translate(RING.outer + 350, 0, 0)
    const p = av.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)) + 0.12)
    av.computeVertexNormals()
    for (let x = 60; x < 600; x += 30) for (const s of [-1, 1]) { tmpO.position.set(x, height(x, s * 6), s * 6); tmpO.rotation.set(0, s > 0 ? Math.PI : 0, 0); tmpO.scale.setScalar(1.4); tmpO.updateMatrix(); lamps.push(tmpO.matrix.clone()) }
    const loop = new THREE.RingGeometry(60, 66, 160, 1); loop.rotateX(-Math.PI / 2)
    return { spokes, avenue: planarUV(av, 4), loop: planarUV(loop, 3), lamps }
  }, [])
  return (
    <group>
      <mesh geometry={spokes} material={mt.sandstone} position={[0, 0.1, 0]} receiveShadow />
      <mesh geometry={loop} material={mt.sandstone} position={[0, 0.09, 0]} receiveShadow />
      <mesh geometry={avenue} material={mt.sandstone} receiveShadow />
      <StreetLamps mats={lamps} />
    </group>
  )
}

function StreetLamps({ mats }: { mats: THREE.Matrix4[] }) {
  const { scene } = useModel('street_lamp_01.glb')
  const parts = useMemo(() => {
    const out: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = []
    scene.updateMatrixWorld(true)
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld)
      const src = m.material as THREE.MeshStandardMaterial
      const name = (src.name + m.name).toLowerCase()
      // the glass globe becomes a real light source at dusk
      const mat = name.includes('glass') || name.includes('bulb') || name.includes('light') ? M().lamp : src
      out.push({ geo: g, mat })
    })
    return out
  }, [scene])
  useFrame(() => { M().lamp.emissiveIntensity = live.lamps * 6 })
  return <>{parts.map((p, i) => <InstLamp key={i} geo={p.geo} mat={p.mat} mats={mats} />)}</>
}
function InstLamp({ geo, mat, mats }: { geo: THREE.BufferGeometry; mat: THREE.Material; mats: THREE.Matrix4[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useEffect(() => { const m = ref.current; if (!m) return; mats.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere() }, [mats])
  return <instancedMesh ref={ref} args={[geo, mat, mats.length]} castShadow />
}

// Pools of warm light on the courtyard at night (real lights, few of them).
function CourtLights() {
  const refs = useRef<(THREE.PointLight | null)[]>([])
  useFrame(() => refs.current.forEach((l) => { if (l) l.intensity = live.lamps * 140 }))
  return <>{[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; return <pointLight key={i} ref={(el) => { refs.current[i] = el }} position={[Math.cos(a) * 20, 6.5, -Math.sin(a) * 20]} color="#ffbf7a" distance={34} decay={2} /> })}</>
}

// ---------------------------------------------------------------------------------------
// Cloth: a banner that ripples in the wind and bellies away from the cursor.
export function Banner({ w = 2.4, h = 7, color = '#7a2f2a', text, position, rotation }: { w?: number; h?: number; color?: string; text?: string; position: [number, number, number]; rotation?: [number, number, number] }) {
  const mat = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 384; const x = c.getContext('2d')!
    x.fillStyle = color; x.fillRect(0, 0, 128, 384)
    x.strokeStyle = 'rgba(233,201,142,0.85)'; x.lineWidth = 3; x.strokeRect(10, 10, 108, 364)
    if (text) { x.save(); x.translate(64, 192); x.rotate(-Math.PI / 2); x.fillStyle = '#ecd3a0'; x.font = '600 34px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 0, 0); x.restore() }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide })
    const uHit = { value: new THREE.Vector3(0, 0, 99) }
    m.userData.uHit = uHit
    m.customProgramCacheKey = () => 'banner'
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = U.uTime; s.uniforms.uWind = U.uWind; s.uniforms.uHit = uHit
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWind; uniform vec3 uHit;')
        .replace('#include <beginnormal_vertex>', `
          float hang = clamp((${(h / 2).toFixed(2)} - position.y) / ${h.toFixed(2)}, 0.0, 1.0);
          float wv = sin(position.y * 1.3 - uTime * 2.2 + position.x * 0.8) * 0.18 + sin(position.y * 2.9 - uTime * 3.7) * 0.06;
          float push = exp(-distance(position.xy, uHit.xy) * 1.4) * step(uHit.z, 1.0);
          float dz = (wv * uWind + push * 0.9) * hang;
          vec3 objectNormal = normalize(vec3(-cos(position.y*1.3 - uTime*2.2)*0.2*hang, cos(position.y * 1.3 - uTime * 2.2) * 0.25 * hang, 1.0));
          #ifdef USE_TANGENT
            vec3 objectTangent = vec3( tangent.xyz );
          #endif`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += dz;')
    }
    return m
  }, [color, text, h])
  const onMove = (e: ThreeEvent<PointerEvent>) => { const local = e.object.worldToLocal(e.point.clone()); mat.userData.uHit.value.set(local.x, local.y, 0) }
  const onOut = () => mat.userData.uHit.value.set(0, 0, 99)
  return (
    <group position={position} rotation={rotation}>
      <mesh material={M().bronze} position={[0, h / 2 + 0.1, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, w + 0.5, 8]} /></mesh>
      <mesh material={mat} castShadow onPointerMove={onMove} onPointerOut={onOut}><planeGeometry args={[w, h, 12, 36]} /></mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// The eight pavilions. Each faces the concourse (local +Z points to the centre).
function Door({ id, w = 3.2, h = 4.4, z }: { id: string; w?: number; h?: number; z: number }) {
  const L = useRef<THREE.Group>(null), R = useRef<THREE.Group>(null)
  const mt = M()
  const glow = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1e160f', emissive: '#ffb873', emissiveIntensity: 0.4 }), [])
  useFrame((_, dt) => {
    const t = THREE.MathUtils.damp(doors[id] ?? 0, doorTarget[id] ?? 0, 3, dt); doors[id] = t
    if (L.current) L.current.rotation.y = -t * 1.4
    if (R.current) R.current.rotation.y = t * 1.4
    glow.emissiveIntensity = 0.3 + live.lamps * 1.2 + t * 2
  })
  return (
    <group position={[0, 0, z]}>
      <mesh material={glow} position={[0, h / 2, -0.4]}><planeGeometry args={[w, h]} /></mesh>
      <mesh geometry={box(w + 1, 0.6, 0.8)} material={mt.bronze} position={[0, h + 0.3, 0.1]} />
      <group ref={L} position={[-w / 2, 0, 0.12]}><mesh geometry={box(w / 2, h, 0.14)} material={mt.timber} position={[w / 4, h / 2, 0]} castShadow /></group>
      <group ref={R} position={[w / 2, 0, 0.12]}><mesh geometry={box(w / 2, h, 0.14)} material={mt.timber} position={[-w / 4, h / 2, 0]} castShadow /></group>
    </group>
  )
}

function Sign({ d, z }: { d: Dest; z: number }) {
  const mt = M()
  return (
    <group position={[0, 0, z]}>
      <mesh geometry={box(6.4, 1.6, 0.5)} material={mt.laterite} position={[0, 0.8, 0]} castShadow receiveShadow />
      <Text font={SERIF} fontSize={0.52} color="#f3e6d0" position={[0, 0.98, 0.27]} anchorX="center" anchorY="middle">{d.world}</Text>
      <Text font={SANS} fontSize={0.26} color="#f0d9b5" position={[0, 0.48, 0.27]} anchorX="center" anchorY="middle" letterSpacing={0.18}>{d.title.toUpperCase()}</Text>
    </group>
  )
}

function Lab({ d }: { d: Dest }) {
  const mt = M()
  const wins = useMemo(() => [...grid(0, 2.4, 8.06, 0, 32, 2, 14, 1.8, 2.4, 3.6), ...grid(0, 2.4, -8.06, Math.PI, 32, 2, 14, 1.8, 2.4, 3.6)], [])
  const roofW = useMemo(() => Array.from({ length: 5 }, (_, i) => mtx(-13 + i * 6.5, 9.6, -0.2, 0, 5.6, 1.6)), [])
  return (
    <group>
      <mesh geometry={box(34, 8, 16)} material={mt.plaster} position={[0, 4, 0]} castShadow receiveShadow />
      <mesh geometry={box(34.6, 0.5, 16.6)} material={mt.concrete} position={[0, 8.2, 0]} castShadow />
      {/* sawtooth north lights */}
      {Array.from({ length: 5 }, (_, i) => (
        <group key={i} position={[-13 + i * 6.5, 8.4, 0]}>
          <mesh geometry={box(6, 0.35, 16)} material={mt.concrete} position={[0, 1.4, 0]} rotation={[0.18, 0, 0]} castShadow />
        </group>))}
      <Windows mats={roofW} />
      <Windows mats={wins} />
      <mesh geometry={box(10, 0.4, 5)} material={mt.concrete} position={[0, 5, 10]} castShadow />
      {[-4.5, 4.5].map((x) => <mesh key={x} material={mt.darkMetal} position={[x, 2.5, 12]}><cylinderGeometry args={[0.12, 0.12, 5, 8]} /></mesh>)}
      <Door id={d.id} z={8.05} />
      <Sign d={d} z={17} />
    </group>
  )
}

function Arcade({ d }: { d: Dest }) {
  const mt = M()
  const bulbs = useRef<THREE.InstancedMesh>(null)
  const bulbMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffc47a', emissiveIntensity: 2 }), [])
  useEffect(() => { const m = bulbs.current; if (!m) return; for (let i = 0; i < 40; i++) { tmpO.position.set(-6.2 + (i % 20) * 0.65, i < 20 ? 10.6 : 8.2, 0); tmpO.scale.setScalar(1); tmpO.rotation.set(0, 0, 0); tmpO.updateMatrix(); m.setMatrixAt(i, tmpO.matrix) } m.instanceMatrix.needsUpdate = true }, [])
  useFrame(({ clock }) => { const c = new THREE.Color(); const m = bulbs.current; if (!m) return; for (let i = 0; i < 40; i++) { const on = Math.sin(clock.elapsedTime * 6 - i * 0.6) > 0.2 ? 1 : 0.25; m.setColorAt(i, c.setScalar(0.3 + on * (0.4 + live.lamps))) } if (m.instanceColor) m.instanceColor.needsUpdate = true })
  const band = useMemo(() => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return mtx(Math.cos(a) * 11.05, 5.2, Math.sin(a) * 11.05, -a + Math.PI / 2, 2.2, 2.2) }), [])
  return (
    <group>
      <mesh material={mt.plaster} position={[0, 4.5, 0]} castShadow receiveShadow><cylinderGeometry args={[11, 11, 9, 64]} /></mesh>
      <mesh material={mt.roof} position={[0, 9.6, 0]} castShadow><cylinderGeometry args={[11.8, 11.8, 1.2, 64]} /></mesh>
      <Windows mats={band} />
      <mesh geometry={box(14, 3.4, 0.6)} material={mt.darkMetal} position={[0, 9.4, 11.3]} castShadow />
      <Text font={SERIF} fontSize={1.5} color="#ffd9a6" position={[0, 9.4, 11.65]} anchorX="center" anchorY="middle" letterSpacing={0.06}>QUIZARDRY</Text>
      <instancedMesh ref={bulbs} args={[undefined, bulbMat, 40]} position={[0, 0, 11.65]}><sphereGeometry args={[0.12, 8, 6]} /></instancedMesh>
      <Door id={d.id} z={11.05} />
      <Sign d={d} z={17} />
    </group>
  )
}

function Noir({ d }: { d: Dest }) {
  const mt = M()
  const dark = useMemo(() => { const m = mt.sandstone.clone(); m.color.set('#6e4c43'); return m }, [mt])
  const slits = useMemo(() => [...grid(0, 3, 7.06, 0, 12, 4, 5, 0.7, 2.6, 4), ...grid(0, 3, -7.06, Math.PI, 12, 4, 5, 0.7, 2.6, 4)], [])
  return (
    <group>
      <mesh geometry={box(14, 17, 14)} material={dark} position={[0, 8.5, 0]} castShadow receiveShadow />
      <mesh material={mt.roof} position={[0, 19.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[11.2, 4.6, 4]} /></mesh>
      <Windows mats={slits} mat={useMemo(() => litWindows('#9be0a8'), [])} />
      <Door id={d.id} z={7.05} w={2.6} h={4} />
      <Sign d={d} z={13} />
    </group>
  )
}

function Auditorium({ d }: { d: Dest }) {
  const mt = M()
  const shell = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-15, 0); s.lineTo(15, 0); s.lineTo(9, 24); s.lineTo(-9, 24); s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 11, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.2 })
    g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 5) p.setY(i, p.getY(i) + (-p.getZ(i) * 0.12 + 1)) // the roof slopes up towards the stage house
    g.computeVertexNormals(); g.translate(0, 0, 10); return planarUV(g, 3)
  }, [])
  const foyer = useMemo(() => grid(0, 1.8, 10.3, 0, 26, 2, 10, 2.3, 3.2, 3.6), [])
  return (
    <group>
      <mesh geometry={shell} material={mt.plaster} castShadow receiveShadow />
      <mesh geometry={box(30.6, 0.5, 1.6)} material={mt.concrete} position={[0, 7.8, 10.6]} castShadow />
      <Windows mats={foyer} />
      <Door id={d.id} z={10.25} w={4} />
      <Sign d={d} z={16} />
    </group>
  )
}

function Museum({ d }: { d: Dest }) {
  const mt = M()
  return (
    <group>
      {[0, 1, 2].map((i) => <mesh key={i} geometry={box(32 - i * 1.2, 0.5, 24 - i * 1.2)} material={mt.marble} position={[0, 0.25 + i * 0.5, 0]} receiveShadow castShadow />)}
      <mesh geometry={box(26, 9, 16)} material={mt.plaster} position={[0, 6, -2]} castShadow receiveShadow />
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} material={mt.marble} position={[-10.5 + i * 3, 5.75, 8.4]} castShadow><cylinderGeometry args={[0.55, 0.62, 8.5, 20]} /></mesh>)}
      <mesh geometry={box(27, 1.6, 5)} material={mt.marble} position={[0, 10.8, 7.6]} castShadow />
      <mesh geometry={box(10, 1.6, 8)} material={mt.glass} position={[0, 11.4, -2]} />
      <Text font={SERIF} fontSize={0.9} color="#5a4a3a" position={[0, 10.8, 10.12]} anchorX="center" anchorY="middle" letterSpacing={0.2}>RESEARCH MUSEUM</Text>
      <Door id={d.id} z={6.05} w={3.6} h={5} />
      <Sign d={d} z={16} />
    </group>
  )
}

function Chamber({ d }: { d: Dest }) {
  const mt = M()
  const dome = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5e8a7a', roughness: 0.42, metalness: 0.7 }), [])
  const wins = useMemo(() => { const o: THREE.Matrix4[] = []; for (let k = 1; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const ry = a; for (const t of [-2.4, 2.4]) { const lx = t, lz = 11.13; o.push(mtx(lx * Math.cos(ry) + lz * Math.sin(ry), 5.4, -lx * Math.sin(ry) + lz * Math.cos(ry), ry, 1.3, 3.8)) } } return o }, [])
  return (
    <group>
      <mesh material={mt.marble} position={[0, 0.6, 0]} rotation={[0, Math.PI / 8, 0]} receiveShadow><cylinderGeometry args={[15, 15.6, 1.2, 8]} /></mesh>
      <mesh material={mt.plaster} position={[0, 5.6, 0]} rotation={[0, Math.PI / 8, 0]} castShadow receiveShadow><cylinderGeometry args={[12, 12, 9, 8]} /></mesh>
      <mesh material={mt.concrete} position={[0, 10.4, 0]} rotation={[0, Math.PI / 8, 0]} castShadow><cylinderGeometry args={[12.8, 12.8, 0.8, 8]} /></mesh>
      <mesh material={mt.plaster} position={[0, 12, 0]} castShadow><cylinderGeometry args={[8.6, 9.2, 3, 32]} /></mesh>
      <mesh material={dome} position={[0, 13.5, 0]} castShadow><sphereGeometry args={[8.6, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh material={mt.bronze} position={[0, 22.6, 0]}><cylinderGeometry args={[0.15, 0.3, 1.6, 8]} /></mesh>
      <Windows mats={wins} />
      <Banner position={[-5.2, 5.6, 11.5]} color="#6e2a2a" text="MUN" />
      <Banner position={[5.2, 5.6, 11.5]} color="#2b3d5e" text="DEBATE" />
      <Door id={d.id} z={11.12} w={3.4} h={5} />
      <Sign d={d} z={18} />
    </group>
  )
}

function Gallery({ d }: { d: Dest }) {
  const mt = M()
  const tints = useMemo(() => ['#e3b77a', '#9aa9c9', '#d49a8e'].map((c) => { const m = mt.plaster.clone(); m.color.set(c); return m }), [mt])
  const wins = useMemo(() => [...grid(0, 2.2, 7.56, 0, 20, 1, 5, 3, 3, 0), ...grid(3, 8, 6.06, 0, 16, 1, 4, 3, 2.4, 0)], [])
  return (
    <group>
      <mesh geometry={box(22, 5.5, 15)} material={tints[0]} position={[0, 2.75, 0]} castShadow receiveShadow />
      <mesh geometry={box(18, 5, 12)} material={tints[1]} position={[3, 8, 0]} rotation={[0, 0.12, 0]} castShadow receiveShadow />
      <mesh geometry={box(12, 4.4, 9)} material={tints[2]} position={[-2.5, 12.6, -1]} rotation={[0, -0.18, 0]} castShadow receiveShadow />
      <Windows mats={wins} />
      <Door id={d.id} z={7.55} w={3} h={4} />
      <Sign d={d} z={14} />
    </group>
  )
}

function Pavilion({ d }: { d: Dest }) {
  const mt = M()
  const roof = useMemo(() => {
    // a steep hipped roof with flared eaves, in the Kerala manner
    const g = new THREE.ConeGeometry(21, 9, 4, 6, true); g.rotateY(Math.PI / 4)
    const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); const t = (4.5 - y) / 9; p.setX(i, p.getX(i) * (1 + t * t * 0.18)); p.setZ(i, p.getZ(i) * (0.75 + t * t * 0.14)) ; p.setY(i, y - t * t * 1.4) }
    g.computeVertexNormals(); return planarUV(g, 2)
  }, [])
  return (
    <group>
      <mesh geometry={box(28, 1, 20)} material={mt.laterite} position={[0, 0.5, 0]} receiveShadow castShadow />
      <mesh geometry={box(26.5, 0.12, 18.5)} material={mt.wood} position={[0, 1.06, 0]} receiveShadow />
      {Array.from({ length: 6 }, (_, i) => [-1, 1].map((s) => <mesh key={i + '' + s} material={mt.timber} position={[-11 + i * 4.4, 3.6, s * 7.6]} castShadow><cylinderGeometry args={[0.28, 0.32, 5.2, 12]} /></mesh>))}
      <mesh geometry={box(25, 0.6, 17)} material={mt.timber} position={[0, 6.4, 0]} castShadow />
      <mesh geometry={roof} material={mt.roof} position={[0, 11.2, 0]} castShadow receiveShadow />
      <mesh geometry={box(12, 4.6, 6)} material={mt.plaster} position={[0, 3.4, -4]} castShadow receiveShadow />
      <Windows mats={useMemo(() => grid(0, 3.3, -0.94, 0, 10, 1, 3, 2.2, 2.4, 0), [])} />
      <Door id={d.id} z={-0.95} w={2.8} h={3.6} />
      <Sign d={d} z={13} />
    </group>
  )
}

const BUILD: Record<string, (p: { d: Dest }) => JSX.Element> = { workshops: Lab, quiz: Arcade, sherlocked: Noir, conference: Auditorium, scientific: Museum, oratory: Chamber, meraki: Gallery, hospitality: Pavilion }

export function PavilionAt({ d }: { d: Dest }) {
  const B = BUILD[d.id]
  const go = useWorld((s) => s.go)
  return (
    <group position={[d.x, 0, d.z]} rotation={[0, d.angle - Math.PI / 2, 0]}
      onClick={(e) => { if (useWorld.getState().mode !== 'explore') return; e.stopPropagation(); go(d.id) }}>
      <B d={d} />
    </group>
  )
}

export default function Campus() {
  return (
    <group>
      <Concourse />
      <Paths />
      <CourtLights />
      {DESTS.map((d) => <PavilionAt key={d.id} d={d} />)}
    </group>
  )
}
