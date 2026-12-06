// Shared 3D vocabulary for the cinematic concepts: sculpted anatomy, the emblem medallion
// with true relief geometry, neural light paths, architecture, props and studio lighting.
// Everything moves on its own, slowly. Nothing reacts to the pointer.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { Bloom, EffectComposer, N8AO, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { heartGeo, NOISE } from '../concepts/shared/anatomy'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useModel } from '../world/model'
import { emblemMaps } from './kit'
import { useAxon } from '../store'

export const studio = () => typeof window !== 'undefined' && (window as unknown as { __studio?: boolean }).__studio === true

/** Elapsed seconds; frozen at a fixed time in the still studio so renders are repeatable. */
export function useT() {
  return (s: { clock: THREE.Clock }) => studio() ? 8 : s.clock.elapsedTime
}

/** Slow drift for groups: a gentle turn and float. */
export function Drift({ children, turn = 0.06, float = 0.04, speed = 0.18, base = 0 }: { children: React.ReactNode; turn?: number; float?: number; speed?: number; base?: number }) {
  const g = useRef<THREE.Group>(null)
  const t = useT()
  useFrame((s) => {
    if (!g.current) return
    const k = t(s) * speed
    g.current.rotation.y = base + Math.sin(k) * turn
    g.current.position.y = Math.sin(k * 1.3) * float
  })
  return <group ref={g}>{children}</group>
}

/** A camera that breathes along a short arc around its target. */
export function CameraDrift({ from, to, target, period = 40, narrow }: { from: [number, number, number]; to: [number, number, number]; target: [number, number, number]; period?: number; narrow?: { from: [number, number, number]; target: [number, number, number] } }) {
  const t = useT()
  const v = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  useFrame((s) => {
    const n = narrow && s.size.width / s.size.height < 0.85
    const a = n ? narrow!.from : from, b = n ? [narrow!.from[0] + (to[0] - from[0]) * 0.5, narrow!.from[1] + (to[1] - from[1]) * 0.5, narrow!.from[2] + (to[2] - from[2]) * 0.5] as const : to
    const k = 0.5 - 0.5 * Math.cos((t(s) / period) * Math.PI * 2)
    v.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k)
    s.camera.position.copy(v)
    look.set(...(n ? narrow!.target : target))
    s.camera.lookAt(look)
  })
  return null
}

// --- Brain geometry -------------------------------------------------------------------
// Gyri are made the way they form on a surface: thin grooves along the zero-lines of warped
// 3D noise, which meander like sulci. The groove depth is kept per vertex (aCrease) so the
// material can darken the creases and run light along them.
const perm = (() => { const p = Array.from({ length: 256 }, (_, i) => i); let s = 7; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]] } return [...p, ...p] })()
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const grad = (h: number, x: number, y: number, z: number) => { const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v) }
function perlin(x: number, y: number, z: number) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z)
  const u = fade(x), v = fade(y), w = fade(z), P = perm
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z
  const L = (a: number, b: number, t: number) => a + t * (b - a)
  return L(L(L(grad(P[AA] & 15, x, y, z), grad(P[BA] & 15, x - 1, y, z), u), L(grad(P[AB] & 15, x, y - 1, z), grad(P[BB] & 15, x - 1, y - 1, z), u), v),
    L(L(grad(P[AA + 1] & 15, x, y, z - 1), grad(P[BA + 1] & 15, x - 1, y, z - 1), u), L(grad(P[AB + 1] & 15, x, y - 1, z - 1), grad(P[BB + 1] & 15, x - 1, y - 1, z - 1), u), v), w)
}

function hemisphere(side: number, detail: number) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail)
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g)
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), n = new THREE.Vector3()
  const crease = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    n.copy(v)
    // Overall form: a long, rounded hemisphere, flat on the midline, temporal lobe below.
    let x = Math.abs(v.x), y = v.y, z = v.z
    const temporal = Math.max(0, -y - 0.05) * Math.max(0, z + 0.35)
    x = x * 0.5 + temporal * 0.12
    y = y * (y > 0 ? 0.6 : 0.5) - temporal * 0.18
    z = z * 0.86 + (z > 0 ? Math.max(0, y) * 0.05 : 0)
    const flat = Math.pow(Math.min(1, x / 0.18), 0.35) // midline flattening
    x = x * (0.82 + 0.18 * flat)
    // Folds: warped noise, grooves at its zero-lines, two scales.
    const f = 2.9, wx = perlin(n.x * 1.3 + 5, n.y * 1.3, n.z * 1.3) * 0.6, wy = perlin(n.x * 1.3, n.y * 1.3 + 9, n.z * 1.3) * 0.6
    const a = perlin(n.x * f + wx, n.y * f + wy, n.z * f + side * 3)
    const b = perlin(n.x * f * 2.1 + 11, n.y * f * 2.1 - wx, n.z * f * 2.1)
    const g1 = Math.exp(-((a / 0.05) ** 2)), g2 = Math.exp(-((b / 0.05) ** 2)) * 0.3
    const hump = 1 - Math.exp(-((a / 0.16) ** 2)) // rounded gyri between the sulci
    // The lateral (Sylvian) fissure separates the temporal lobe.
    const syl = Math.exp(-(((n.y + 0.18 - n.z * 0.32 + wx * 0.08) / 0.03) ** 2)) * (n.z > -0.55 ? 1 : 0) * Math.min(1, Math.abs(n.x) * 2.2)
    const c = Math.min(1, g1 + g2 + syl * 1.2)
    crease[i] = c
    const k = 1 - c * 0.045 + hump * 0.03
    p.setXYZ(i, side * (x * k + 0.004), y * k, z * k)
  }
  g.setAttribute('aCrease', new THREE.BufferAttribute(crease, 1))
  g.computeVertexNormals()
  return g
}
function cerebellum(detail: number) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail)
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g)
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), crease = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const fol = Math.abs(Math.sin(v.y * 34 + Math.sin(v.x * 3) * 1.5)), c = Math.exp(-((fol / 0.18) ** 2))
    crease[i] = c * 0.8
    const k = 1 - c * 0.04
    p.setXYZ(i, v.x * 0.46 * k, v.y * 0.24 * k, v.z * 0.32 * k)
  }
  g.setAttribute('aCrease', new THREE.BufferAttribute(crease, 1))
  g.computeVertexNormals(); g.translate(0, -0.4, -0.5)
  return g
}
const brainCache = new Map<number, { L: THREE.BufferGeometry; R: THREE.BufferGeometry; cere: THREE.BufferGeometry; stem: THREE.BufferGeometry }>()
const brainGeo = (d: number) => {
  let g = brainCache.get(d)
  if (!g) {
    const stem = new THREE.CylinderGeometry(0.09, 0.13, 0.62, 32, 6); stem.translate(0, -0.62, -0.18); stem.rotateX(0.28)
    stem.setAttribute('aCrease', new THREE.BufferAttribute(new Float32Array(stem.attributes.position.count), 1))
    g = { L: hemisphere(-1, d), R: hemisphere(1, d), cere: cerebellum(Math.round(d * 0.6)), stem }
    brainCache.set(d, g)
  }
  return g
}

/**
 * An anatomical brain. `look` picks the material: polished bronze with light travelling
 * along the sulci, or unglazed porcelain whose creases hold soft shadow.
 */
export function Brain({ look = 'bronze', glow = 1 }: { look?: 'bronze' | 'porcelain'; glow?: number }) {
  const q = useAxon((s) => s.quality)
  const parts = useMemo(() => brainGeo(q === 'cinematic' || studio() ? 80 : 56), [q])
  const mat = useMemo(() => {
    const bronze = look === 'bronze'
    const m = new THREE.MeshPhysicalMaterial({
      color: bronze ? '#9a6738' : '#efe8dd', metalness: bronze ? 1 : 0, roughness: bronze ? 0.3 : 0.62,
      clearcoat: bronze ? 0.35 : 0.1, clearcoatRoughness: 0.35, sheen: bronze ? 0 : 0.5, sheenColor: new THREE.Color('#fff6ea'), sheenRoughness: 0.6,
    })
    m.customProgramCacheKey = () => 'brain-' + look
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = { value: 0 }; s.uniforms.uGlow = { value: glow }
      m.userData.shader = s
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCrease; varying float vCrease; varying vec3 vOP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCrease = aCrease; vOP = position;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying float vCrease; varying vec3 vOP; uniform float uTime; uniform float uGlow;\n${NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          ${bronze ? 'diffuseColor.rgb *= mix(1.15, 0.28, smoothstep(0.15, 0.9, vCrease)); diffuseColor.rgb += vec3(0.05,0.03,0.0) * fbm3(vOP * 9.0);' : 'diffuseColor.rgb *= mix(1.0, 0.72, smoothstep(0.2, 1.0, vCrease));'}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + vCrease * ${bronze ? '0.35' : '0.2'} + fbm3(vOP * 20.0) * 0.1, 0.08, 1.0);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          ${bronze ? `float lane = smoothstep(0.55, 0.95, vCrease);
          float pulse = pow(max(0.0, sin(vOP.z * 4.0 + vOP.y * 2.0 - uTime * 0.9 + n3(vOP * 1.4) * 5.0)), 14.0);
          totalEmissiveRadiance += vec3(1.0, 0.7, 0.4) * lane * (0.06 + pulse * 2.2) * uGlow;` : ''}`)
    }
    return m
  }, [look, glow])
  const t = useT()
  useFrame((s) => { const sh = mat.userData.shader; if (sh) sh.uniforms.uTime.value = t(s) })
  return (
    <group>
      <mesh geometry={parts.L} material={mat} castShadow receiveShadow />
      <mesh geometry={parts.R} material={mat} castShadow receiveShadow />
      <mesh geometry={parts.cere} material={mat} castShadow receiveShadow />
      <mesh geometry={parts.stem} material={mat} castShadow />
    </group>
  )
}

function vessels() {
  const c = (pts: number[][]) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)))
  return [
    // Aorta: rises, arches back and to the left, descends behind the heart.
    { curve: c([[0.02, 0.2, 0.0], [0.05, 0.42, 0.0], [0.0, 0.56, -0.08], [-0.1, 0.56, -0.2], [-0.13, 0.4, -0.28], [-0.12, 0.1, -0.3]]), r: 0.055 },
    // Pulmonary trunk, in front of the aorta, dividing.
    { curve: c([[-0.06, 0.18, 0.1], [-0.1, 0.36, 0.12], [-0.06, 0.46, 0.05], [0.12, 0.48, -0.04]]), r: 0.048 },
    { curve: c([[-0.08, 0.42, 0.1], [-0.22, 0.46, 0.0], [-0.3, 0.44, -0.08]]), r: 0.032 },
    // Superior vena cava, straight up on the right.
    { curve: c([[0.17, 0.14, -0.02], [0.18, 0.4, -0.04], [0.18, 0.62, -0.05]]), r: 0.04 },
    // Arch branches.
    { curve: c([[-0.01, 0.56, -0.1], [0.0, 0.72, -0.1]]), r: 0.018 },
    { curve: c([[-0.06, 0.57, -0.15], [-0.07, 0.72, -0.16]]), r: 0.016 },
  ]
}

/** Anatomical heart with its great vessels. */
export function Heart({ look = 'bronze' }: { look?: 'bronze' | 'porcelain' | 'glass' }) {
  const geo = useMemo(() => heartGeo(40), [])
  const tubes = useMemo(() => vessels().map((v) => new THREE.TubeGeometry(v.curve, 48, v.r, 16, false)), [])
  const mat = useMemo(() => look === 'glass'
    ? new THREE.MeshPhysicalMaterial({ color: '#f3efe6', transmission: 1, thickness: 0.6, roughness: 0.08, ior: 1.45, attenuationColor: new THREE.Color('#c99a6b'), attenuationDistance: 1.2 })
    : look === 'porcelain'
      ? new THREE.MeshPhysicalMaterial({ color: '#f1ebe1', roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.3 })
      : new THREE.MeshPhysicalMaterial({ color: '#9b6a3c', metalness: 1, roughness: 0.28, clearcoat: 0.3 }), [look])
  const g = useRef<THREE.Group>(null)
  const t = useT()
  useFrame((s) => {
    if (!g.current) return
    const p = (t(s) * 1.0) % 1, b = Math.exp(-(((p - 0.08) * 22) ** 2)) + 0.6 * Math.exp(-(((p - 0.3) * 24) ** 2))
    g.current.scale.setScalar(1 + b * 0.025)
  })
  return (
    <group ref={g}>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      {tubes.map((v, i) => <mesh key={i} geometry={v} material={mat} castShadow />)}
    </group>
  )
}

/**
 * The AXON emblem struck as a medallion: a lathed rim and a face whose relief is real
 * displaced geometry driven by the emblem artwork.
 */
export function Medallion({ radius = 1, look = 'bronze', segments = 320 }: { radius?: number; look?: 'bronze' | 'gold' | 'ivory'; segments?: number }) {
  const maps = useMemo(() => emblemMaps('assets/emblem.png', 1024), [])
  const rim = useMemo(() => {
    const r = radius, pts = [
      [0, -0.06], [r * 0.9, -0.06], [r * 1.0, -0.05], [r * 1.04, 0], [r * 1.02, 0.07], [r * 0.97, 0.09], [r * 0.95, 0.05], [r * 0.93, 0.02], [0, 0.02],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const g = new THREE.LatheGeometry(pts, 160); g.rotateX(Math.PI / 2); return g
  }, [radius])
  const face = useMemo(() => new THREE.CircleGeometry(radius * 0.93, 64), [radius])
  const relief = useMemo(() => {
    const g = new THREE.PlaneGeometry(radius * 1.86, radius * 1.86, segments, segments)
    return g
  }, [radius, segments])
  const pal = look === 'ivory' ? { c: '#ece4d6', m: 0, r: 0.5 } : look === 'gold' ? { c: '#c9a36a', m: 1, r: 0.22 } : { c: '#a2733f', m: 1, r: 0.3 }
  const base = useMemo(() => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(pal.c).multiplyScalar(look === 'ivory' ? 0.92 : 0.55), metalness: pal.m, roughness: pal.r + 0.18, clearcoat: 0.2 }), [pal.c, pal.m, pal.r, look])
  const raised = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: pal.c, metalness: pal.m, roughness: pal.r, clearcoat: 0.5, clearcoatRoughness: 0.2,
    displacementMap: maps.bump, displacementScale: radius * 0.06, alphaMap: maps.alpha, alphaTest: 0.5, bumpMap: maps.bump, bumpScale: 1.4,
  }), [maps, pal.c, pal.m, pal.r, radius])
  const rimMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: pal.c, metalness: pal.m, roughness: pal.r * 0.8, clearcoat: 0.6, clearcoatRoughness: 0.15 }), [pal.c, pal.m, pal.r])
  return (
    <group>
      <mesh geometry={rim} material={rimMat} castShadow receiveShadow />
      <mesh geometry={face} material={base} position-z={0.015} receiveShadow />
      <mesh geometry={relief} material={raised} position-z={0.016} castShadow receiveShadow />
    </group>
  )
}

/** Neural filaments with light travelling along them. */
export function Pathways({ curves, color = '#f2c48b', speed = 0.25, width = 0.006, opacity = 1 }: { curves: THREE.Curve<THREE.Vector3>[]; color?: string; speed?: number; width?: number; opacity?: number }) {
  const geos = useMemo(() => curves.map((c) => new THREE.TubeGeometry(c, 96, width, 6, false)), [curves, width])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOp: { value: opacity } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime; uniform vec3 uColor; uniform float uOp;
      void main(){
        float d = fract(vUv.x - uTime);
        float head = smoothstep(0.86, 1.0, d) * smoothstep(1.0, 0.985, d);
        float base = 0.08;
        gl_FragColor = vec4(uColor * (base + head * 3.0), (base + head) * uOp); }`,
  }), [color, opacity])
  const t = useT()
  useFrame((s) => { mat.uniforms.uTime.value = t(s) * speed })
  return <group>{geos.map((g, i) => <mesh key={i} geometry={g} material={mat} />)}</group>
}

/** Random branching curves from a point, for dendrites and axons. */
export function branches(seed: number, from: THREE.Vector3, n: number, len: number, spread = 1, down = 0) {
  let s = seed
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const out: THREE.CatmullRomCurve3[] = []
  const grow = (p0: THREE.Vector3, dir: THREE.Vector3, l: number, depth: number) => {
    const pts = [p0.clone()], p = p0.clone(), d = dir.clone()
    for (let i = 0; i < 5; i++) { d.add(new THREE.Vector3(R() - 0.5, R() - 0.5 - down, R() - 0.5).multiplyScalar(0.5 * spread)).normalize(); p.addScaledVector(d, l / 5); pts.push(p.clone()) }
    out.push(new THREE.CatmullRomCurve3(pts))
    if (depth > 0) for (let k = 0; k < 2; k++) grow(p, d.clone().add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5)).normalize(), l * 0.6, depth - 1)
  }
  for (let i = 0; i < n; i++) grow(from, new THREE.Vector3(R() - 0.5, R() - 0.5 - down, R() - 0.5).normalize(), len * (0.7 + R() * 0.5), 2)
  return out
}

/** A fluted classical column with base and capital, lathed and grooved. */
export function Column({ h = 4, r = 0.28, mat }: { h?: number; r?: number; mat: THREE.Material }) {
  const geo = useMemo(() => {
    const shaft = new THREE.CylinderGeometry(r * 0.9, r, h, 96, 48, true)
    const p = shaft.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const a = Math.atan2(v.z, v.x), k = 1 - 0.035 * Math.pow(Math.abs(Math.cos(a * 10)), 0.6)
      p.setXYZ(i, v.x * k, v.y, v.z * k)
    }
    shaft.computeVertexNormals()
    const prof = (pts: number[][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 64)
    const base = prof([[0, 0], [r * 1.5, 0], [r * 1.5, r * 0.3], [r * 1.25, r * 0.38], [r * 1.18, r * 0.55], [r * 1.05, r * 0.62], [r, r * 0.7], [0, r * 0.7]])
    const cap = prof([[0, 0], [r * 0.92, 0], [r * 1.05, r * 0.15], [r * 1.25, r * 0.35], [r * 1.55, r * 0.45], [r * 1.55, r * 0.7], [0, r * 0.7]])
    return { shaft, base, cap }
  }, [h, r])
  return (
    <group>
      <mesh geometry={geo.base} material={mat} castShadow receiveShadow />
      <mesh geometry={geo.shaft} material={mat} position-y={r * 0.7 + h / 2} castShadow receiveShadow />
      <mesh geometry={geo.cap} material={mat} position-y={r * 0.7 + h} castShadow receiveShadow />
    </group>
  )
}

/** A brass armillary globe: meridians, tropics, an ecliptic band and a turned stand. */
export function Globe({ look = 'brass' }: { look?: 'brass' | 'ivory' }) {
  const metal = useMemo(() => look === 'brass'
    ? new THREE.MeshPhysicalMaterial({ color: '#b98a4b', metalness: 1, roughness: 0.25, clearcoat: 0.3 })
    : new THREE.MeshPhysicalMaterial({ color: '#d9cdb8', metalness: 0.6, roughness: 0.3 }), [look])
  const sphere = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512
    const x = c.getContext('2d')!
    x.fillStyle = look === 'brass' ? '#1b2a33' : '#efe8dc'; x.fillRect(0, 0, 1024, 512)
    // Continents as soft noise-shaped landmasses (decorative, not a map).
    const img = x.getImageData(0, 0, 1024, 512)
    const f = (u: number, v: number) => Math.sin(u * 3.1 + Math.sin(v * 2.3) * 2) * Math.cos(v * 2.7 + Math.sin(u * 1.7)) + 0.5 * Math.sin(u * 7.3 + v * 5.1) + 0.25 * Math.sin(u * 13 - v * 11)
    for (let j = 0; j < 512; j++) for (let i = 0; i < 1024; i++) {
      const u = i / 1024 * Math.PI * 2, v = j / 512 * Math.PI
      if (f(u, v) > 0.55 && j > 40 && j < 470) { const k = (j * 1024 + i) * 4; const land = look === 'brass' ? [176, 140, 88] : [196, 170, 128]; img.data[k] = land[0]; img.data[k + 1] = land[1]; img.data[k + 2] = land[2] }
    }
    x.putImageData(img, 0, 0)
    x.strokeStyle = look === 'brass' ? 'rgba(220,190,140,.35)' : 'rgba(120,100,70,.35)'; x.lineWidth = 1
    for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(i * 1024 / 12, 0); x.lineTo(i * 1024 / 12, 512); x.stroke() }
    for (let j = 1; j < 6; j++) { x.beginPath(); x.moveTo(0, j * 512 / 6); x.lineTo(1024, j * 512 / 6); x.stroke() }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.1 })
  }, [look])
  const inner = useRef<THREE.Group>(null)
  const t = useT()
  useFrame((s) => { if (inner.current) inner.current.rotation.y = t(s) * 0.12 })
  const ring = (r: number, w = 0.022) => new THREE.TorusGeometry(r, w, 16, 160)
  return (
    <group>
      <group rotation-z={0.41}>
        <group ref={inner}><mesh material={sphere} castShadow receiveShadow><sphereGeometry args={[0.8, 96, 64]} /></mesh></group>
        <mesh geometry={ring(0.93, 0.03)} material={metal} castShadow />
        <mesh geometry={ring(0.93)} material={metal} rotation-x={Math.PI / 2} castShadow />
        <mesh geometry={ring(0.93, 0.05)} material={metal} rotation-x={Math.PI / 2 - 0.41} rotation-y={0.2} castShadow />
        <mesh material={metal} castShadow><cylinderGeometry args={[0.012, 0.012, 2.1, 12]} /></mesh>
      </group>
      <mesh material={metal} position-y={-1.12} castShadow><cylinderGeometry args={[0.05, 0.08, 0.5, 24]} /></mesh>
      <mesh material={metal} position-y={-1.4} castShadow receiveShadow><cylinderGeometry args={[0.45, 0.55, 0.08, 64]} /></mesh>
      <mesh material={metal} rotation-x={Math.PI / 2} position-y={0} castShadow><torusGeometry args={[1.0, 0.04, 16, 120, Math.PI]} /></mesh>
    </group>
  )
}

/** A Poly Haven model (CC0), cloned so the same file can appear more than once. */
export function Prop({ name, scale = 1, tint, ...rest }: { name: string; scale?: number; tint?: (m: THREE.MeshStandardMaterial) => void } & JSX.IntrinsicElements['group']) {
  const gltf = useModel(name + '.glb')
  const obj = useMemo(() => {
    const o = gltf.scene.clone(true)
    o.traverse((c) => {
      const m = c as THREE.Mesh
      if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (tint && m.material) { m.material = (m.material as THREE.MeshStandardMaterial).clone(); tint(m.material as THREE.MeshStandardMaterial) } }
    })
    return o
  }, [gltf, tint])
  return <group {...rest}><primitive object={obj} scale={scale} /></group>
}

/** Studio light rigs as procedural environments (no HDR files to fetch). */
export function Rig({ look, intensity = 1 }: { look: 'night' | 'day' | 'paper' | 'amber'; intensity?: number }) {
  if (look === 'day') return (
    <Environment resolution={256} frames={1} environmentIntensity={intensity}>
      <color attach="background" args={['#e9e2d6']} />
      <Lightformer form="rect" intensity={3} color="#fff6ea" position={[0, 6, 2]} scale={[12, 6, 1]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={2.4} color="#ffffff" position={[-6, 2, 3]} scale={[4, 8, 1]} rotation-y={Math.PI / 2} />
      <Lightformer form="rect" intensity={1.2} color="#dfe8ee" position={[6, 2, -2]} scale={[4, 8, 1]} rotation-y={-Math.PI / 2} />
    </Environment>
  )
  if (look === 'paper') return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#1a1712']} />
      <Lightformer form="rect" intensity={2} color="#ffd9a8" position={[3, 3, 4]} scale={[5, 5, 1]} />
      <Lightformer form="rect" intensity={0.8} color="#9fb6c8" position={[-5, 2, 1]} scale={[3, 6, 1]} rotation-y={Math.PI / 2} />
    </Environment>
  )
  if (look === 'amber') return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#0b0a09']} />
      <Lightformer form="rect" intensity={2.6} color="#ffb768" position={[4, 2, 3]} scale={[2, 6, 1]} rotation-y={-0.8} />
      <Lightformer form="rect" intensity={0.6} color="#7fb0b5" position={[-4, 3, 2]} scale={[2, 4, 1]} rotation-y={0.9} />
      <Lightformer form="ring" intensity={1.4} color="#ffe2b8" position={[0, 5, 0]} scale={2} rotation-x={Math.PI / 2} />
    </Environment>
  )
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#07090d']} />
      <Lightformer form="rect" intensity={4} color="#ffdcae" position={[-4, 3, 3]} scale={[1.2, 7, 1]} rotation-y={0.9} />
      <Lightformer form="rect" intensity={2.2} color="#9cc7d0" position={[5, 1.5, -1]} scale={[1, 6, 1]} rotation-y={-1.2} />
      <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 6, 0]} scale={[6, 1, 1]} rotation-x={Math.PI / 2} />
      <Lightformer form="ring" intensity={2} color="#ffd6a0" position={[2, 0.5, 5]} scale={1.5} />
    </Environment>
  )
}

/** Post-processing tuned per quality: AO only at the top tier, bloom kept selective. */
export function Post({ bloom = 0.6, threshold = 0.9, vignette = 0.55, ao = true, aoColor = 'black' }: { bloom?: number; threshold?: number; vignette?: number; ao?: boolean; aoColor?: string }) {
  const q = useAxon((s) => s.quality)
  const full = q === 'cinematic' || studio()
  return (
    <EffectComposer multisampling={full ? 4 : 0} enableNormalPass={false}>
      {ao && full ? <N8AO halfRes={!studio()} aoRadius={0.6} intensity={2.2} distanceFalloff={0.6} color={aoColor} /> : <></>}
      <Bloom mipmapBlur intensity={bloom} luminanceThreshold={threshold} luminanceSmoothing={0.2} />
      <Vignette eskil={false} offset={0.25} darkness={vignette} />
      <ToneMapping mode={ToneMappingMode.AGX} />
    </EffectComposer>
  )
}

/** Keeps shadow maps from re-rendering every frame when nothing in them moves much. */
export function ShadowCadence({ every = 2 }: { every?: number }) {
  const gl = useThree((s) => s.gl)
  const n = useRef(0)
  useEffect(() => { gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; return () => { gl.shadowMap.autoUpdate = true } }, [gl])
  useFrame(() => { if (++n.current % every === 0) gl.shadowMap.needsUpdate = true })
  return null
}

/** Marks the studio frame as finished once textures have had time to arrive. */
export function StudioDone() {
  const n = useRef(0)
  useFrame(() => { if (++n.current === 40) (window as unknown as { __done?: boolean }).__done = true })
  return null
}
