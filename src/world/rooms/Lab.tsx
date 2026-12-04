import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { box, M } from '../materials'
import { SANS, SERIF } from '../Campus'
import { Model, Screen, Shell, LightSwitch, useCanvasTex, spring, hover, focusTo } from './common'
import { JAR_SLOTS } from './views'
import { live, U, useWorld } from '../state'
import { WORKSHOPS, DAYS } from '../../data/axon'
import { geometryFor } from '../../three/Specimen'
import { useAxon } from '../../store'

const NOISE = /* glsl */ `
vec3 h3(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))); return -1.0 + 2.0*fract(sin(p)*43758.5453123); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); vec3 u = f*f*(3.0-2.0*f);
  return mix(mix(mix(dot(h3(i),f), dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x), mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)), dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
             mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)), dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x), mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)), dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y), u.z); }`

// ---------------------------------------------------------------------------------------
// The brain: two hemispheres, cerebellum and brainstem, each a separate layer that drifts
// apart on a spring when you open it. Gyri are carved with ridged noise; signals travel
// across the cortex as bright wavefronts.
function sculpt(g: THREE.BufferGeometry, fn: (v: THREE.Vector3) => void) {
  g.deleteAttribute('uv'); g = mergeVertices(g)
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals(); return g
}
const ridge = (x: number, y: number, z: number) => {
  let s = 0, a = 1, f = 1
  for (let o = 0; o < 4; o++) { s += a * (1 - Math.abs(Math.sin(x * 9 * f + Math.sin(z * 6 * f) * 1.3) * Math.sin(y * 8 * f + Math.cos(x * 5 * f)) + Math.sin(z * 11 * f + y * 3) * 0.5)); a *= 0.5; f *= 1.9 }
  return s
}
function brainParts() {
  const hemi = (s: number) => sculpt(new THREE.IcosahedronGeometry(1, 48), (v) => {
    v.x = Math.abs(v.x) * s // a flat medial face
    const g = ridge(v.x, v.y, v.z)
    v.multiplyScalar(1 + g * 0.035)
    v.set(v.x * 0.52 + s * 0.035, v.y * 0.62, v.z * 0.92)
    if (v.y < -0.35 && v.z < -0.2) v.y = -0.35 + (v.y + 0.35) * 0.4 // temporal underside
  })
  const cere = sculpt(new THREE.IcosahedronGeometry(1, 32), (v) => { v.multiplyScalar(1 + Math.sin(v.y * 70) * 0.012); v.set(v.x * 0.55, v.y * 0.28, v.z * 0.36) })
  cere.translate(0, -0.42, -0.62)
  const stem = new THREE.CylinderGeometry(0.11, 0.16, 0.7, 24, 6); stem.translate(0, -0.72, -0.28); stem.rotateX(0.25)
  return { L: hemi(-1), R: hemi(1), cere, stem }
}

function neuralMaterial(base: string) {
  const m = new THREE.MeshPhysicalMaterial({ color: base, roughness: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color('#ffd9cf') })
  m.customProgramCacheKey = () => 'neural'
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.uTime
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; uniform float uTime;' + NOISE)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float path = 1.0 - abs(n3(vOP * 3.2));
        path = pow(path, 14.0);
        float wave = fract(n3(vOP * 0.9 + 3.0) * 2.0 + uTime * 0.35);
        float pulse = smoothstep(0.0, 0.05, wave) * smoothstep(0.18, 0.05, wave);
        float spark = pow(max(0.0, n3(vOP * 14.0 + uTime * 1.5)), 6.0) * 6.0;
        totalEmissiveRadiance += vec3(0.25, 0.85, 1.0) * path * (pulse * 3.0 + 0.08) + vec3(1.0, 0.75, 0.4) * spark * path;`)
  }
  return m
}

function Brain() {
  const parts = useMemo(brainParts, [])
  const mats = useMemo(() => ({ cortex: neuralMaterial('#d8b2a4'), deep: neuralMaterial('#c99a8c') }), [])
  const focus = useWorld((s) => s.focus)
  const open = useRef({ x: 0, v: 0 })
  const g = useRef<THREE.Group>(null), L = useRef<THREE.Mesh>(null), R = useRef<THREE.Mesh>(null), C = useRef<THREE.Mesh>(null), S = useRef<THREE.Mesh>(null)
  const [opened, setOpened] = useState(false)
  useFrame((_, dt) => {
    const t = spring(open.current, opened ? 1 : 0, 40, Math.min(dt, 0.05), 7)
    if (L.current) L.current.position.x = -t * 0.38
    if (R.current) R.current.position.x = t * 0.38
    if (C.current) C.current.position.set(0, -t * 0.25, -t * 0.35)
    if (S.current) S.current.position.y = -t * 0.45
    if (g.current && !useAxon.getState().reducedMotion) g.current.rotation.y += dt * (focus === 'brain' ? 0.12 : 0.25)
  })
  return (
    <group position={[0, 2.1, -0.2]} scale={0.62}>
      <group ref={g} onClick={(e) => { e.stopPropagation(); if (useWorld.getState().focus !== 'brain') focusTo('lab', 'brain'); else setOpened((o) => !o) }} {...hover}>
        <mesh ref={L} geometry={parts.L} material={mats.cortex} castShadow />
        <mesh ref={R} geometry={parts.R} material={mats.cortex} castShadow />
        <mesh ref={C} geometry={parts.cere} material={mats.deep} castShadow />
        <mesh ref={S} geometry={parts.stem} material={mats.deep} castShadow />
      </group>
    </group>
  )
}

// A glass bell on a bronze plinth around the brain.
function Chamber() {
  const mt = M()
  const q = useAxon((s) => s.quality)
  const glass = useMemo(() => q === 'light'
    ? new THREE.MeshPhysicalMaterial({ color: '#e8f2f2', roughness: 0.02, transparent: true, opacity: 0.18, metalness: 0, envMapIntensity: 1.5 })
    : new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, transmission: 1, thickness: 0.08, ior: 1.45, envMapIntensity: 1.2, specularIntensity: 1 }), [q])
  const glow = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => { if (glow.current) glow.current.intensity = 6 + Math.sin(clock.elapsedTime * 2.1) * 1.5 })
  return (
    <group>
      <mesh material={mt.bronze} position={[0, 0.45, -0.2]} castShadow receiveShadow><cylinderGeometry args={[0.85, 0.95, 0.9, 64]} /></mesh>
      <mesh material={mt.darkMetal} position={[0, 0.93, -0.2]}><cylinderGeometry args={[0.8, 0.8, 0.06, 64]} /></mesh>
      <mesh material={glass} position={[0, 1.95, -0.2]}><cylinderGeometry args={[0.74, 0.74, 2, 64, 1, true]} /></mesh>
      <mesh material={glass} position={[0, 2.95, -0.2]}><sphereGeometry args={[0.74, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <pointLight ref={glow} position={[0, 1.3, -0.2]} color="#7fd8ff" distance={3} decay={2} />
      <Text font={SANS} fontSize={0.06} color="#e8d9c2" position={[0, 0.62, 0.68]} letterSpacing={0.2} anchorX="center">CEREBRUM · CEREBELLUM · BRAINSTEM</Text>
      <Text font={SANS} fontSize={0.045} color="#d6c3a6" position={[0, 0.52, 0.68]} anchorX="center">select the brain, then select again to separate its layers</Text>
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// The heart: a sculpted myocardium that beats (lub-dub), with great vessels whose
// blood-flow pulses travel away from the ventricles in time with each beat.
const BEAT = /* glsl */ `float beat(float t){ float p = fract(t * 1.15); return exp(-pow((p - 0.08) * 22.0, 2.0)) + 0.6 * exp(-pow((p - 0.3) * 24.0, 2.0)); }`
function heartGeo() {
  const g = sculpt(new THREE.IcosahedronGeometry(1, 40), (v) => {
    const apex = THREE.MathUtils.smoothstep(-v.y, -0.2, 1)
    v.x *= 1 - apex * 0.55; v.z *= 1 - apex * 0.6
    v.y *= 1.18
    v.x += Math.exp(-((v.x - 0.35) ** 2 + (v.y - 0.25) ** 2) * 4) * 0.12 // left ventricle bulge
    const groove = Math.exp(-Math.pow((v.x * 0.8 + v.y * 0.45 - 0.05) * 9, 2)) * (v.z > 0 ? 1 : 0)
    v.multiplyScalar(1 - groove * 0.05)
    v.applyAxisAngle(new THREE.Vector3(0, 0, 1), -0.42)
  })
  g.scale(0.36, 0.36, 0.33)
  return g
}
function vessels() {
  const mk = (pts: number[][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 48, r, 16, false)
  return [
    mk([[0.02, 0.18, 0.02], [0.06, 0.42, 0.05], [0.0, 0.6, 0.0], [-0.18, 0.62, -0.06], [-0.24, 0.42, -0.1], [-0.24, 0.0, -0.12]], 0.075), // aorta and arch
    mk([[-0.08, 0.2, 0.12], [-0.12, 0.45, 0.14], [-0.02, 0.56, 0.08], [0.2, 0.55, 0.0]], 0.065), // pulmonary trunk
    mk([[0.18, 0.12, -0.05], [0.22, 0.4, -0.06], [0.22, 0.72, -0.05]], 0.05), // superior vena cava
  ]
}
function Heart() {
  const geo = useMemo(heartGeo, [])
  const ves = useMemo(() => mergeGeometries(vessels()), [])
  const muscle = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#8e2a2a', roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.25, sheen: 0.5, sheenColor: new THREE.Color('#ff9a8a') })
    m.customProgramCacheKey = () => 'heart'
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = U.uTime
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\n' + BEAT)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat b = beat(uTime); transformed += normal * b * 0.022 * (0.6 + 0.4 * smoothstep(0.3, -0.3, position.y)); transformed *= 1.0 - b * 0.035;')
    }
    return m
  }, [])
  const flow = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#7a1f24', roughness: 0.35, clearcoat: 1, emissive: '#ff3b2f' })
    m.customProgramCacheKey = () => 'flow'
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = U.uTime
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = uv;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; uniform float uTime;\n' + BEAT)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float ph = fract(uTime * 1.15);
          float front = smoothstep(0.08, 0.0, abs(vU.x - ph * 1.4)) + 0.6 * smoothstep(0.06, 0.0, abs(vU.x - (ph - 0.22) * 1.4));
          totalEmissiveRadiance *= front * 1.6 + beat(uTime) * 0.15;`)
    }
    return m
  }, [])
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (g.current && !useAxon.getState().reducedMotion) g.current.rotation.y += dt * 0.18 })
  const mt = M()
  return (
    <group position={[4.6, 0, -1.2]}>
      <mesh material={mt.marble} position={[0, 0.55, 0]} castShadow receiveShadow><cylinderGeometry args={[0.36, 0.42, 1.1, 48]} /></mesh>
      <group ref={g} position={[0, 1.55, 0]} onClick={(e) => { e.stopPropagation(); focusTo('lab', 'heart') }} {...hover}>
        <mesh geometry={geo} material={muscle} castShadow />
        <mesh geometry={ves} material={flow} castShadow />
      </group>
      <pointLight position={[0.6, 2.2, 0.8]} intensity={4} distance={3} color="#ffd2b0" />
      <Text font={SANS} fontSize={0.05} color="#e8d9c2" position={[0, 0.78, 0.43]} anchorX="center" letterSpacing={0.18}>THE BEATING HEART</Text>
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// X-ray: a gantry slides along a mannequin. Inside its band the skin is cut away and the
// skeleton and lungs glow on film; move the pointer over the table to drive the scan.
function torsoGeo() {
  const pts: THREE.Vector2[] = []
  const prof = [[0, -0.95], [0.3, -0.92], [0.42, -0.7], [0.38, -0.4], [0.33, -0.1], [0.4, 0.2], [0.47, 0.45], [0.5, 0.62], [0.36, 0.74], [0.12, 0.8], [0.1, 0.92], [0.14, 1.0], [0.17, 1.15], [0.15, 1.28], [0, 1.32]]
  prof.forEach(([r, y]) => pts.push(new THREE.Vector2(r, y)))
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(60), 64)
  g.scale(1, 1, 0.62)
  return g
}
function skeleton() {
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 18; i++) { const c = new THREE.CylinderGeometry(0.035, 0.04, 0.045, 12); c.translate(0, -0.8 + i * 0.085, -0.17); parts.push(c) }
  for (let i = 0; i < 11; i++) {
    const r = 0.3 + Math.sin((i / 10) * Math.PI) * 0.08
    const t = new THREE.TorusGeometry(r, 0.012, 6, 40, Math.PI * 1.55); t.rotateX(Math.PI / 2); t.rotateY(Math.PI / 2 - Math.PI * 0.775 + Math.PI / 2); t.scale(1, 1, 0.62); t.translate(0, 0.08 + i * 0.055, -0.04); parts.push(t)
  }
  const st = new THREE.BoxGeometry(0.04, 0.32, 0.02); st.translate(0, 0.38, 0.2); parts.push(st)
  for (const s of [-1, 1]) { const c = new THREE.CylinderGeometry(0.015, 0.015, 0.34, 8); c.rotateZ(Math.PI / 2 - s * 0.15); c.translate(s * 0.18, 0.68, 0.08); parts.push(c) }
  const pel = new THREE.TorusGeometry(0.22, 0.04, 8, 40, Math.PI); pel.rotateX(Math.PI / 2.4); pel.translate(0, -0.7, 0); parts.push(pel)
  const skull = new THREE.SphereGeometry(0.115, 24, 18); skull.scale(1, 1.15, 1.05); skull.translate(0, 1.14, 0.01); parts.push(skull)
  return mergeGeometries(parts.map((p) => { p.deleteAttribute('uv'); return p.index ? p.toNonIndexed() : p }))
}
function XRay() {
  const scan = useRef({ x: 0, v: 0 }), target = useRef<number | null>(null)
  const uScan = useMemo(() => ({ value: 0 }), [])
  const torso = useMemo(torsoGeo, [])
  const bones = useMemo(skeleton, [])
  const lungs = useMemo(() => { const a = new THREE.SphereGeometry(0.16, 24, 16); a.scale(1, 1.6, 0.9); const b = a.clone(); a.translate(-0.16, 0.38, 0); b.translate(0.16, 0.38, 0); return mergeGeometries([a, b]) }, [])
  const skin = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#e9e2d8', roughness: 0.45 })
    m.customProgramCacheKey = () => 'skin'
    m.onBeforeCompile = (s) => {
      s.uniforms.uScan = uScan
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP2;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP2 = (modelMatrix * vec4(transformed,1.0)).xyz;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP2; uniform float uScan;')
        .replace('void main() {', 'void main() {\n if (abs(vWP2.x - uScan) < 0.22) discard;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.3,0.85,1.0) * smoothstep(0.3, 0.22, abs(vWP2.x - uScan)) * 1.5;')
    }
    return m
  }, [uScan])
  const film = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uScan, uTint: { value: new THREE.Color('#9fe3ff') } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW; uniform float uScan; uniform vec3 uTint;
      void main(){ float band = smoothstep(0.24, 0.18, abs(vW.x - uScan)); if (band < 0.01) discard;
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(uTint * (0.35 + f * 1.8) * band, (0.25 + f) * band); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }), [uScan])
  const ring = useRef<THREE.Group>(null)
  useFrame(({ clock }, dt) => {
    const base = -5.6
    const auto = base + Math.sin(clock.elapsedTime * 0.45) * 0.95
    const x = spring(scan.current, target.current ?? auto, 18, Math.min(dt, 0.05))
    uScan.value = x
    if (ring.current) ring.current.position.x = x
  })
  const mt = M()
  const move = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); target.current = THREE.MathUtils.clamp(e.point.x, -6.75, -4.45) }
  return (
    <group>
      <group position={[-5.6, 0, -1.4]}>
        <mesh geometry={box(2.6, 0.08, 0.8)} material={mt.darkMetal} position={[0, 0.9, 0]} castShadow receiveShadow onPointerMove={move} onPointerOut={() => { target.current = null }} onClick={(e) => { e.stopPropagation(); focusTo('lab', 'xray') }} />
        <mesh geometry={box(2.4, 0.04, 0.7)} position={[0, 0.96, 0]}><meshStandardMaterial color="#cfd8da" roughness={0.6} /></mesh>
        {[-1.1, 1.1].map((x) => <mesh key={x} material={mt.darkMetal} position={[x, 0.45, 0]}><boxGeometry args={[0.12, 0.9, 0.6]} /></mesh>)}
        <group position={[0, 1.18, 0]} rotation={[0, 0, -Math.PI / 2]} onPointerMove={move}>
          <mesh geometry={torso} material={skin} castShadow />
          <mesh geometry={bones} material={film} />
          <mesh geometry={lungs} material={film} />
        </group>
      </group>
      <group ref={ring} position={[-5.6, 1.18, -1.4]}>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[0.72, 0.13, 20, 80]} /><meshStandardMaterial color="#e8ecef" roughness={0.3} metalness={0.2} /></mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.6, 0.012, 8, 80]} /><meshStandardMaterial color="#000" emissive="#7fe0ff" emissiveIntensity={3} /></mesh>
        <mesh position={[0, -0.75, 0]} material={mt.darkMetal}><boxGeometry args={[0.3, 0.12, 1.1]} /></mesh>
      </group>
      <Text font={SANS} fontSize={0.05} color="#e8d9c2" position={[-5.6, 0.75, -0.98]} anchorX="center" letterSpacing={0.18}>X-RAY · MOVE ACROSS THE TABLE TO SCAN</Text>
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// Seventeen specimen jars, one per workshop, on steel shelving along the west wall.
function Shelving({ z }: { z: number }) {
  const mt = M()
  return (
    <group position={[-12.15, 0, z + 0.85]}>
      {[0.55, 1.21, 1.87, 2.53].map((y) => <mesh key={y} geometry={box(0.62, 0.05, 2.7)} material={mt.wood} position={[0, y, 0]} castShadow receiveShadow />)}
      {[-1.33, 1.33].flatMap((zz) => [-0.29, 0.29].map((x) => <mesh key={zz + '' + x} material={mt.darkMetal} position={[x, 1.4, zz]}><boxGeometry args={[0.04, 2.8, 0.04]} /></mesh>))}
    </group>
  )
}
function Jar({ i }: { i: number }) {
  const w = WORKSHOPS[i]
  const slot = JAR_SLOTS[i]
  const q = useAxon((s) => s.quality)
  const glass = useMemo(() => q === 'light'
    ? new THREE.MeshPhysicalMaterial({ color: '#dff0ee', roughness: 0.05, transparent: true, opacity: 0.25 })
    : new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, transmission: 1, thickness: 0.05, ior: 1.5 }), [q])
  const liquid = useMemo(() => new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setHSL((i * 0.061) % 1 * 0.18 + 0.08, 0.5, 0.62), transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false }), [i])
  const spec = useMemo(() => {
    const parts = geometryFor(w.form || 'cell').map((g) => { const c = g.clone(); c.deleteAttribute('uv'); return c.index ? c.toNonIndexed() : c })
    const m = mergeGeometries(parts); m.computeBoundingSphere(); const s = 0.11 / (m.boundingSphere?.radius || 1); m.scale(s, s, s); return m
  }, [w.form])
  const specMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#efe2cf', roughness: 0.55, emissive: '#ffcf96', emissiveIntensity: 0.05 }), [])
  const focus = useWorld((s) => s.focus)
  const sel = focus === 'jar' + i
  const g = useRef<THREE.Group>(null), sp = useRef<THREE.Mesh>(null)
  const out = useRef({ x: 0, v: 0 })
  useFrame((_, dt) => {
    const t = spring(out.current, sel ? 1 : 0, 60, Math.min(dt, 0.05), 9)
    if (g.current) { g.current.position.set(slot.x + t * 0.42, slot.y + t * 0.12, slot.z); g.current.rotation.y = t * 0.5 }
    if (sp.current && !useAxon.getState().reducedMotion) sp.current.rotation.y += dt * (sel ? 0.8 : 0.15)
    specMat.emissiveIntensity = THREE.MathUtils.damp(specMat.emissiveIntensity, sel ? 0.35 : 0.04, 4, dt)
  })
  return (
    <group ref={g} onClick={(e) => { e.stopPropagation(); focusTo('lab', 'jar' + i) }} {...hover}>
      <mesh material={glass} position={[0, 0.25, 0]}><cylinderGeometry args={[0.17, 0.17, 0.48, 40]} /></mesh>
      <mesh material={liquid} position={[0, 0.22, 0]}><cylinderGeometry args={[0.155, 0.155, 0.4, 32]} /></mesh>
      <mesh material={M().bronze} position={[0, 0.51, 0]}><cylinderGeometry args={[0.18, 0.18, 0.05, 40]} /></mesh>
      <mesh ref={sp} geometry={spec} material={specMat} position={[0, 0.24, 0]} />
      <Text font={SANS} fontSize={0.035} maxWidth={0.4} color="#2b2018" position={[0.2, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} anchorX="center" textAlign="center">{w.name}</Text>
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// The diagnostic wall: a live ECG, an EEG montage, and the workshop board.
function Displays() {
  const ecg = useCanvasTex(512, 288, (x, t, W, H) => {
    x.fillStyle = '#04110d'; x.fillRect(0, 0, W, H)
    x.strokeStyle = 'rgba(80,160,120,0.18)'; x.lineWidth = 1
    for (let i = 0; i < W; i += 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke() }
    for (let j = 0; j < H; j += 24) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke() }
    x.strokeStyle = '#6dff9e'; x.lineWidth = 3; x.beginPath()
    for (let i = 0; i < W; i++) {
      const p = ((i / W) * 3 + t * 1.15) % 1
      const y = Math.exp(-((p - 0.2) ** 2) * 900) * 0.14 + -Math.exp(-((p - 0.36) ** 2) * 8000) * 0.12 + Math.exp(-((p - 0.38) ** 2) * 9000) * 0.95 - Math.exp(-((p - 0.405) ** 2) * 6000) * 0.25 + Math.exp(-((p - 0.6) ** 2) * 500) * 0.28
      const yy = H * 0.62 - y * H * 0.45
      if (i === 0) x.moveTo(i, yy); else x.lineTo(i, yy)
    }
    x.stroke()
    x.fillStyle = '#6dff9e'; x.font = '600 30px monospace'; x.fillText('HR 69', 18, 42); x.font = '18px monospace'; x.fillText('LEAD II · 25 mm/s', 18, H - 18)
  })
  const eeg = useCanvasTex(512, 288, (x, t, W, H) => {
    x.fillStyle = '#060a14'; x.fillRect(0, 0, W, H)
    const ch = ['Fp1', 'F3', 'C3', 'P3', 'O1', 'Fp2', 'F4', 'C4']
    ch.forEach((c, k) => {
      const y0 = 26 + k * 33
      x.fillStyle = 'rgba(160,190,255,0.6)'; x.font = '13px monospace'; x.fillText(c, 8, y0 + 4)
      x.strokeStyle = k % 2 ? '#8fb4ff' : '#b9d0ff'; x.lineWidth = 1.5; x.beginPath()
      for (let i = 46; i < W; i++) { const s = i * 0.05 + t * 3; const v = Math.sin(s * (1 + k * 0.13)) * 5 + Math.sin(s * 2.7 + k) * 3 + Math.sin(s * 0.37 + k * 2) * 6; if (i === 46) x.moveTo(i, y0 + v); else x.lineTo(i, y0 + v) }
      x.stroke()
    })
  })
  const days = [...new Set(WORKSHOPS.flatMap((w) => w.sessions.map((s) => s.day)))].sort()
  const specs = new Set(WORKSHOPS.map((w) => w.kind)).size
  const board = useCanvasTex(768, 432, (x, t, W, H) => {
    x.fillStyle = '#0d1016'; x.fillRect(0, 0, W, H)
    x.fillStyle = '#e9c48d'; x.font = '600 46px Georgia, serif'; x.fillText('The Anatomy Laboratory', 36, 74)
    x.fillStyle = '#d6dbe4'; x.font = '24px sans-serif'
    x.fillText(`${WORKSHOPS.length} workshops · ${specs} specialties`, 36, 128)
    x.fillText(`Held on ${days.map((d) => DAYS[d - 1].date).join(' and ')}`, 36, 164)
    x.fillStyle = 'rgba(233,196,141,0.85)'; x.font = '20px sans-serif'
    WORKSHOPS.slice(0, 17).forEach((w, i) => { const col = i < 9 ? 0 : 1; x.fillText('· ' + w.name, 36 + col * 360, 214 + (i % 9) * 24) })
    x.fillStyle = `rgba(127,224,255,${0.5 + Math.sin(t * 2) * 0.3})`; x.fillRect(36, H - 10, (W - 72) * ((t * 0.1) % 1), 3)
  }, 12)
  return (
    <group>
      <Screen tex={ecg} w={2.2} h={1.24} position={[-3.4, 2.6, -8.84]} />
      <Screen tex={board} w={3.4} h={1.9} position={[0, 2.85, -8.84]} onClick={() => focusTo('lab', 'screens')} />
      <Screen tex={eeg} w={2.2} h={1.24} position={[3.4, 2.6, -8.84]} />
    </group>
  )
}

// Windows on the east wall show the sky outside at the current time of day.
function SkyWindows() {
  const mat = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    return { m: new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), c, t }
  }, [])
  const acc = useRef(1)
  useFrame((_, dt) => {
    acc.current += dt; if (acc.current < 0.3) return; acc.current = 0
    const x = mat.c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 128)
    const top = live.sky.clone().multiplyScalar(0.6 + (1 - live.stars) * 0.5), hor = live.fog.clone().lerp(live.sun, 0.25)
    g.addColorStop(0, '#' + top.getHexString()); g.addColorStop(0.75, '#' + hor.getHexString()); g.addColorStop(1, '#' + live.ground.clone().multiplyScalar(0.5).getHexString())
    x.fillStyle = g; x.fillRect(0, 0, 4, 128); mat.t.needsUpdate = true
  })
  const mt = M()
  return (
    <group position={[13.98, 0, 0]}>
      {[-5.4, -1.8, 1.8, 5.4].map((z) => (
        <group key={z} position={[0, 3, z]}>
          <mesh material={mat.m} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[3, 4]} /></mesh>
          {[-1.5, 0, 1.5].map((dz) => <mesh key={dz} material={mt.darkMetal} position={[-0.03, 0, dz]}><boxGeometry args={[0.06, 4.1, 0.08]} /></mesh>)}
          <mesh material={mt.darkMetal} position={[-0.03, 0.4, 0]}><boxGeometry args={[0.06, 0.06, 3]} /></mesh>
        </group>))}
    </group>
  )
}

// ---------------------------------------------------------------------------------------
export default function Lab() {
  const [lights, setLights] = useState(true)
  const strips = useRef<(THREE.RectAreaLight | null)[]>([])
  const key = useRef<THREE.SpotLight>(null)
  useFrame((_, dt) => {
    strips.current.forEach((l) => { if (l) l.intensity = THREE.MathUtils.damp(l.intensity, lights ? 6 : 0, 6, dt) })
    if (key.current) key.current.intensity = THREE.MathUtils.damp(key.current.intensity, lights ? 60 : 22, 6, dt)
  })
  const mt = M()
  return (
    <group>
      <Shell w={28} d={18} h={7.5} floor="terrazzo" wall="#ece4d8">
        {[-6, 0, 6].map((x, i) => (
          <group key={x}>
            <rectAreaLight ref={(el) => { strips.current[i] = el }} position={[x, 7.3, 0]} rotation={[-Math.PI / 2, 0, 0]} width={1.2} height={14} color="#fff1df" intensity={6} />
            <mesh position={[x, 7.28, 0]}><boxGeometry args={[1.2, 0.04, 14]} /><meshBasicMaterial color={lights ? '#fff6e8' : '#4a453e'} toneMapped={false} /></mesh>
          </group>))}
        <spotLight ref={key} position={[0, 7.2, 1.5]} target-position={[0, 2, -0.2]} angle={0.42} penumbra={0.7} intensity={60} color="#ffe9cc" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
        <Chamber />
        <Brain />
        <Heart />
        <XRay />
        <Shelving z={-4.6} />
        <Shelving z={1.6} />
        {WORKSHOPS.map((_, i) => <Jar key={i} i={i} />)}
        <Text font={SERIF} fontSize={0.32} color="#3a2c20" position={[-13.84, 3.6, -0.5]} rotation={[0, Math.PI / 2, 0]} anchorX="center">The workshop collection</Text>
        <Text font={SANS} fontSize={0.12} color="#5a4a3a" position={[-13.84, 3.25, -0.5]} rotation={[0, Math.PI / 2, 0]} anchorX="center">Each jar is one of the seventeen workshops. Select a jar to read it.</Text>
        <Displays />
        <SkyWindows />
        {/* benches with microscopes and lamps */}
        {[-4.5, 0, 4.5].map((z, i) => (
          <group key={z} position={[9.6, 0, z]} onClick={(e) => { e.stopPropagation(); focusTo('lab', 'benches') }}>
            <Model url="metal_office_desk.glb" h={0.78} rotation={[0, -Math.PI / 2, 0]} />
            <Model url="vintage_microscope.glb" h={0.42} position={[0.1, 0.78, -0.4]} rotation={[0, -Math.PI / 2 + i * 0.4, 0]} />
            <Model url="desk_lamp_arm_01.glb" h={0.55} position={[0.3, 0.78, 0.55]} rotation={[0, Math.PI, 0]} />
            {i === 1 && <Model url="book_encyclopedia_set_01.glb" w={0.5} position={[0.2, 0.78, 0.1]} rotation={[0, -Math.PI / 2, 0]} />}
          </group>))}
        {[[-9, -6.5], [6.5, -6.5]].map(([x, z], i) => <Model key={i} url="hanging_industrial_lamp.glb" h={1.2} position={[x, 6.3, z]} shadow={false} />)}
        <Model url="wooden_bookshelf_worn.glb" h={2.4} position={[9.6, 0, -8.3]} />
        <Model url="potted_plant_02.glb" h={1.6} position={[-12.6, 0, 7.4]} />
        <Model url="potted_plant_02.glb" h={1.4} position={[12.6, 0, 7.6]} rotation={[0, 2, 0]} />
        <LightSwitch on={lights} set={setLights} position={[2.2, 1.35, 8.84]} rotation={[0, Math.PI, 0]} />
        <mesh geometry={box(5, 0.9, 1.2)} material={mt.timber} position={[0, 0.45, 5.6]} castShadow receiveShadow />
        <Text font={SERIF} fontSize={0.2} color="#f1e3cc" position={[0, 0.62, 6.21]} anchorX="center">AXON ’26 · Anatomy Laboratory</Text>
      </Shell>
    </group>
  )
}
