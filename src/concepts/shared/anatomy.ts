// Procedural anatomy and shader snippets shared by the concepts. Adapted from the V1 lab
// (src/world/rooms/Lab.tsx), copied here so V1 stays untouched.
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { T } from './Stage'

export const NOISE = /* glsl */ `
vec3 h3(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))); return -1.0 + 2.0*fract(sin(p)*43758.5453123); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); vec3 u = f*f*(3.0-2.0*f);
  return mix(mix(mix(dot(h3(i),f), dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x), mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)), dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
             mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)), dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x), mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)), dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y), u.z); }
float fbm3(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n3(p); p *= 2.03; a *= 0.5; } return s; }`

export const BEAT = /* glsl */ `float beat(float t){ float p = fract(t * 1.15); return exp(-pow((p - 0.08) * 22.0, 2.0)) + 0.6 * exp(-pow((p - 0.3) * 24.0, 2.0)); }`

export function sculpt(g: THREE.BufferGeometry, fn: (v: THREE.Vector3) => void) {
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g)
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals(); return g
}
const ridge = (x: number, y: number, z: number) => {
  let s = 0, a = 1, f = 1
  for (let o = 0; o < 4; o++) { s += a * (1 - Math.abs(Math.sin(x * 9 * f + Math.sin(z * 6 * f) * 1.3) * Math.sin(y * 8 * f + Math.cos(x * 5 * f)) + Math.sin(z * 11 * f + y * 3) * 0.5)); a *= 0.5; f *= 1.9 }
  return s
}
export function brainParts(detail = 48) {
  const hemi = (s: number) => sculpt(new THREE.IcosahedronGeometry(1, detail), (v) => {
    v.x = Math.abs(v.x) * s
    const g = ridge(v.x, v.y, v.z)
    v.multiplyScalar(1 + g * 0.035)
    v.set(v.x * 0.52 + s * 0.035, v.y * 0.62, v.z * 0.92)
    if (v.y < -0.35 && v.z < -0.2) v.y = -0.35 + (v.y + 0.35) * 0.4
  })
  const cere = sculpt(new THREE.IcosahedronGeometry(1, Math.round(detail * 0.66)), (v) => { v.multiplyScalar(1 + Math.sin(v.y * 70) * 0.012); v.set(v.x * 0.55, v.y * 0.28, v.z * 0.36) })
  cere.translate(0, -0.42, -0.62)
  const stem = new THREE.CylinderGeometry(0.11, 0.16, 0.7, 24, 6); stem.translate(0, -0.72, -0.28); stem.rotateX(0.25)
  return { L: hemi(-1), R: hemi(1), cere, stem }
}

export function heartGeo(detail = 40) {
  const g = sculpt(new THREE.IcosahedronGeometry(1, detail), (v) => {
    const apex = THREE.MathUtils.smoothstep(-v.y, -0.2, 1)
    v.x *= 1 - apex * 0.55; v.z *= 1 - apex * 0.6
    v.y *= 1.18
    v.x += Math.exp(-((v.x - 0.35) ** 2 + (v.y - 0.25) ** 2) * 4) * 0.12
    const groove = Math.exp(-Math.pow((v.x * 0.8 + v.y * 0.45 - 0.05) * 9, 2)) * (v.z > 0 ? 1 : 0)
    v.multiplyScalar(1 - groove * 0.05)
    v.applyAxisAngle(new THREE.Vector3(0, 0, 1), -0.42)
  })
  g.scale(0.36, 0.36, 0.33)
  return g
}
export function vesselCurves() {
  const c = (pts: number[][]) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)))
  return [
    { curve: c([[0.02, 0.18, 0.02], [0.06, 0.42, 0.05], [0.0, 0.6, 0.0], [-0.18, 0.62, -0.06], [-0.24, 0.42, -0.1], [-0.24, 0.0, -0.12]]), r: 0.075 },
    { curve: c([[-0.08, 0.2, 0.12], [-0.12, 0.45, 0.14], [-0.02, 0.56, 0.08], [0.2, 0.55, 0.0]]), r: 0.065 },
    { curve: c([[0.18, 0.12, -0.05], [0.22, 0.4, -0.06], [0.22, 0.72, -0.05]]), r: 0.05 },
  ]
}

// A physical material with a small shader patch. `frag` runs after emissive maps and can
// add to totalEmissiveRadiance; `vert` runs after begin_vertex. Both see vOP (object
// position), vU (uv), uTime and the noise functions.
export function patched(params: THREE.MeshPhysicalMaterialParameters, key: string, opts: { vert?: string; frag?: string; head?: string; uniforms?: Record<string, { value: unknown }> }) {
  const m = new THREE.MeshPhysicalMaterial(params)
  m.customProgramCacheKey = () => key
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = T
    Object.assign(s.uniforms, opts.uniforms || {})
    const head = `\nvarying vec3 vOP; varying vec2 vU; uniform float uTime;\n${NOISE}\n${BEAT}\n${opts.head || ''}\n`
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + head)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvOP = position;\n#ifdef USE_UV\nvU = uv;\n#else\nvU = vec2(0.0);\n#endif\n${opts.vert || ''}`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + head)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${opts.frag || ''}`)
  }
  return m
}

// Neuron-like branching curves: a soma with dendrites that fork, returned as curves.
export function neuronCurves(seed: number, origin: THREE.Vector3, size = 1, branches = 5) {
  let s = seed
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const out: { curve: THREE.CatmullRomCurve3; r: number }[] = []
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, r: number, depth: number) => {
    const pts = [from.clone()]
    const d = dir.clone(), p = from.clone()
    for (let i = 0; i < 4; i++) {
      d.add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.7)).normalize()
      p.addScaledVector(d, len / 4); pts.push(p.clone())
    }
    out.push({ curve: new THREE.CatmullRomCurve3(pts), r })
    if (depth > 0) for (let k = 0; k < 2; k++) grow(p, d.clone().add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5)).normalize(), len * 0.62, r * 0.6, depth - 1)
  }
  for (let b = 0; b < branches; b++) {
    const dir = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize()
    grow(origin.clone().addScaledVector(dir, 0.06 * size), dir, size * (0.6 + R() * 0.5), 0.022 * size, 2)
  }
  return out
}
