import { useFrame } from '@react-three/fiber'
import { useModel } from './model'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Water } from 'three/examples/jsm/objects/Water.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { fbm, height, LAKE, normalAt, PLATEAU, RING, WATER_Y, DESTS } from './terrain'
import { tex } from './materials'
import { live, liveSunDir, U } from './state'

// Seeded random so every visit grows the same forest.
export function rng(seed = 1) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

// ---------------------------------------------------------------------------------------
// Terrain. Vertices crowd towards the campus (spacing grows with distance), so the
// foreground carries detail while the far range still reaches the horizon.
export function Terrain({ seg = 320 }: { seg?: number }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(2, 2, seg, seg); g.rotateX(-Math.PI / 2)
    const p = g.attributes.position as THREE.BufferAttribute
    const col = new Float32Array(p.count * 3)
    const C = (h: string) => new THREE.Color(h)
    const lawn = C('#6d8a3c'), dry = C('#a39a58'), grass = C('#7d8b46'), soil = C('#9b5b3d'), forest = C('#34502c'), forestD = C('#243b22'), rock = C('#7c7368'), sand = C('#b8a07a'), tmp = new THREE.Color()
    const n = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getZ(i)
      const x = Math.sign(u) * Math.pow(Math.abs(u), 1.75) * 4200, z = Math.sign(v) * Math.pow(Math.abs(v), 1.75) * 4200
      const h = height(x, z)
      p.setXYZ(i, x, h, z)
      normalAt(x, z, n)
      const slope = 1 - n.y
      const r = Math.hypot(x, z)
      const k = fbm(x * 0.01, z * 0.01, 3) * 0.5 + 0.5
      tmp.copy(grass).lerp(dry, THREE.MathUtils.smoothstep(k, 0.35, 0.75))
      // red laterite soil shows through in patches, as it does around Coimbatore
      tmp.lerp(soil, THREE.MathUtils.smoothstep(fbm(x * 0.006 + 4, z * 0.006, 3), 0.25, 0.5) * 0.55)
      // the forested Ghats
      const wood = THREE.MathUtils.smoothstep(h, 25, 90) * (1 - THREE.MathUtils.smoothstep(slope, 0.55, 0.85))
      tmp.lerp(forest.clone().lerp(forestD, k), wood)
      tmp.lerp(rock, THREE.MathUtils.smoothstep(slope, 0.5, 0.8) * THREE.MathUtils.smoothstep(h, 60, 220))
      // shore
      tmp.lerp(sand, 1 - THREE.MathUtils.smoothstep(h, WATER_Y + 0.2, WATER_Y + 2.2))
      // irrigated campus lawns
      tmp.lerp(lawn, 1 - THREE.MathUtils.smoothstep(r, PLATEAU - 20, PLATEAU + 40))
      col.set([tmp.r, tmp.g, tmp.b], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  }, [seg])
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })
    const detail = tex('leafy_grass_diff', true), dnor = tex('aerial_grass_rock_nor')
    m.onBeforeCompile = (s) => {
      s.uniforms.uDetail = { value: detail }; s.uniforms.uDNor = { value: dnor }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed,1.0)).xyz;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D uDetail; uniform sampler2D uDNor;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float dd = length(vWP - cameraPosition);
          float near = 1.0 - smoothstep(60.0, 260.0, dd);
          vec3 dt = texture2D(uDetail, vWP.xz / 5.0).rgb / vec3(0.28, 0.3, 0.16);
          vec3 dt2 = texture2D(uDetail, vWP.xz / 41.0).rgb / vec3(0.28, 0.3, 0.16);
          diffuseColor.rgb *= mix(vec3(1.0), clamp(mix(dt, dt2, 0.5), 0.55, 1.5), near * 0.6 + 0.15);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 tn = texture2D(uDNor, vWP.xz / 9.0).xyz * 2.0 - 1.0; float w = (1.0 - smoothstep(40.0, 200.0, length(vWP - cameraPosition))) * 0.6;
            normal = normalize(normal + (tn.x * vec3(1,0,0) + tn.y * vec3(0,0,-1)) * w * 0.35); }`)
    }
    return m
  }, [])
  return <mesh geometry={geo} material={mat} receiveShadow />
}

// ---------------------------------------------------------------------------------------
// Lake: three's planar-reflection water, with a generated ripple normal map.
function waterNormals() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N
  const x = c.getContext('2d')!, img = x.createImageData(N, N)
  const H = (i: number, j: number) => {
    let v = 0
    for (let k = 1; k <= 5; k++) {
      const a = k * 1.7, f = (2 * Math.PI * k) / N * (k + 1)
      v += Math.sin(i * f * Math.cos(a) + j * f * Math.sin(a) + k * 2.1) / (k * 1.3)
    }
    return v
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dx = H(i + 1, j) - H(i - 1, j), dy = H(i, j + 1) - H(i, j - 1)
    const n = new THREE.Vector3(-dx, -dy, 1.2).normalize(), k = (j * N + i) * 4
    img.data[k] = (n.x * 0.5 + 0.5) * 255; img.data[k + 1] = (n.y * 0.5 + 0.5) * 255; img.data[k + 2] = (n.z * 0.5 + 0.5) * 255; img.data[k + 3] = 255
  }
  x.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t
}
export function Lake({ reflect }: { reflect: boolean }) {
  const normals = useMemo(waterNormals, [])
  const water = useMemo(() => {
    const g = new THREE.CircleGeometry(LAKE.r * 1.35, 96)
    if (!reflect) {
      const m = new THREE.MeshStandardMaterial({ color: '#3f6e86', roughness: 0.08, metalness: 0.2, normalMap: normals, envMapIntensity: 1.2 })
      m.normalMap!.repeat.set(10, 10)
      const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; return mesh
    }
    const w = new Water(g, { textureWidth: 768, textureHeight: 768, waterNormals: normals, sunDirection: liveSunDir.clone(), sunColor: 0xffffff, waterColor: 0x3f6e86, distortionScale: 1.2, fog: true })
    w.rotation.x = -Math.PI / 2
    ;(w.material as THREE.ShaderMaterial).uniforms.size.value = 3
    return w
  }, [reflect, normals])
  useFrame((_, dt) => {
    if (water instanceof Water) {
      const u = (water.material as THREE.ShaderMaterial).uniforms
      u.time.value += dt * 0.6 * U.uWind.value
      u.sunDirection.value.copy(liveSunDir)
      u.sunColor.value.copy(live.sun).multiplyScalar(Math.min(1, live.sunI / 2))
      u.waterColor.value.copy(live.water)
    } else {
      const m = water.material as THREE.MeshStandardMaterial
      m.color.copy(live.water); m.normalMap!.offset.x += dt * 0.01
    }
  })
  return <primitive object={water} position={[LAKE.x, WATER_Y, LAKE.z]} />
}

// ---------------------------------------------------------------------------------------
// Vegetation. Tree geometry is generated once (trunk, limbs and a noise-sculpted crown with
// baked occlusion in its vertex colours) and drawn thousands of times with instancing.
// Wind bends each tree by the square of its height with a phase taken from its position.

function windMaterial(o: THREE.MeshStandardMaterialParameters, stiff = 1) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o })
  m.customProgramCacheKey = () => 'wind' + stiff
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.uTime; s.uniforms.uWind = U.uWind
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        vec3 ip = vec3(0.0);
        #ifdef USE_INSTANCING
          ip = instanceMatrix[3].xyz;
        #endif
        float ph = dot(ip.xz, vec2(0.071, 0.053));
        float hh = max(position.y - 1.2, 0.0);
        float g = sin(uTime * 0.9 + ph) * 0.6 + sin(uTime * 2.3 + ph * 1.7) * 0.25 + sin(uTime*0.27 + ip.x*0.01)*0.4;
        transformed.x += g * hh * hh * ${(0.0035 / stiff).toFixed(5)} * uWind;
        transformed.z += cos(uTime * 0.8 + ph * 1.3) * hh * hh * ${(0.0022 / stiff).toFixed(5)} * uWind;
        transformed += normal * sin(uTime * 5.0 + dot(position, vec3(3.1, 2.3, 4.7))) * 0.035 * step(2.0, position.y) * uWind;
      }`)
  }
  return m
}

function paint(g: THREE.BufferGeometry, fn: (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color) {
  const p = g.attributes.position as THREE.BufferAttribute, nn = g.attributes.normal as THREE.BufferAttribute
  const col = new Float32Array(p.count * 3), v = new THREE.Vector3(), n = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); n.fromBufferAttribute(nn, i); const c = fn(v, n); col.set([c.r, c.g, c.b], i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g
}
function blob(r: number, detail: number, seed: number) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(r, detail)
  g.deleteAttribute('uv'); g = mergeVertices(g)
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const d = 1 + fbm(v.x * 0.9 + seed, v.y * 0.9 + v.z * 0.7, 3) * 0.32 + Math.sin(v.x * 3 + v.z * 2 + seed) * 0.04
    v.multiplyScalar(d); p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals(); return g
}

function rainTree(seed: number) {
  const R = rng(seed * 97 + 3)
  const parts: THREE.BufferGeometry[] = []
  const bark = new THREE.Color('#4a3a2e')
  const trunk = new THREE.CylinderGeometry(0.28, 0.5, 5, 9, 4); trunk.translate(0, 2.5, 0)
  parts.push(paint(trunk, () => bark))
  for (let i = 0; i < 4; i++) {
    const l = new THREE.CylinderGeometry(0.1, 0.22, 4, 6); l.translate(0, 2, 0)
    l.rotateZ(0.7 + R() * 0.3); l.rotateY((i / 4) * Math.PI * 2 + R()); l.translate(0, 4.2, 0)
    parts.push(paint(l, () => bark))
  }
  const leafA = new THREE.Color('#3f5f2b'), leafB = new THREE.Color('#7f9a45'), dark = new THREE.Color('#203318')
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + R(), rr = i === 0 ? 0 : 2.6 + R() * 1.4
    const b = blob(2.3 + R() * 1.1, 3, seed + i * 3.1)
    b.scale(1.25, 0.62, 1.25); b.translate(Math.cos(a) * rr, 7.4 + R() * 1.2 + (i === 0 ? 0.8 : 0), Math.sin(a) * rr)
    parts.push(paint(b, (p, n) => {
      const up = THREE.MathUtils.smoothstep(p.y, 5.8, 9.4)
      const c = leafA.clone().lerp(leafB, up * 0.85 + n.y * 0.15)
      return c.lerp(dark, (1 - up) * 0.55 * (n.y < 0 ? 1 : 0.4))
    }))
  }
  return mergeGeometries(parts.map((p) => { p.deleteAttribute('uv'); return p.index ? p.toNonIndexed() : p }))
}

function palm(seed: number) {
  const R = rng(seed * 31 + 7)
  const parts: THREE.BufferGeometry[] = []
  const lean = 0.6 + R() * 0.8, H = 9 + R() * 3
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 0.2, H * 0.35, 0), new THREE.Vector3(lean * 0.7, H * 0.7, 0), new THREE.Vector3(lean, H, 0)])
  const trunk = new THREE.TubeGeometry(curve, 16, 0.2, 8, false)
  const p = trunk.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); const s = 1.25 - y / H * 0.35 + Math.sin(y * 9) * 0.04; const c = curve.getPoint(THREE.MathUtils.clamp(y / H, 0, 1)); p.setX(i, c.x + (p.getX(i) - c.x) * s); p.setZ(i, p.getZ(i) * s) }
  trunk.computeVertexNormals()
  const barkA = new THREE.Color('#6b5a48'), barkB = new THREE.Color('#8c7a64')
  parts.push(paint(trunk, (v) => barkA.clone().lerp(barkB, (Math.sin(v.y * 9) * 0.5 + 0.5) * 0.6)))
  const top = curve.getPoint(1)
  const fA = new THREE.Color('#4d6b2c'), fB = new THREE.Color('#9aa851')
  for (let f = 0; f < 11; f++) {
    const az = (f / 11) * Math.PI * 2 + R() * 0.3, droop = 0.25 + R() * 0.55, len = 4.2 + R() * 1.4
    const pos: number[] = []
    const pt = (t: number) => new THREE.Vector3(Math.cos(az) * t * len, Math.sin(t * 1.8) * 1.3 - t * t * len * droop, Math.sin(az) * t * len)
    const steps = 14
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps, t1 = (s + 1) / steps, a = pt(t0), b = pt(t1)
      const side = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az))
      const w = Math.sin(Math.PI * t0) * 1.25 + 0.15
      for (const sg of [-1, 1]) {
        const tip = a.clone().addScaledVector(side, sg * w).add(new THREE.Vector3(0, -0.45 * w, 0)).addScaledVector(b.clone().sub(a), 1.4)
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z, tip.x, tip.y, tip.z)
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals()
    g.translate(top.x, top.y, top.z)
    parts.push(paint(g, (v) => fA.clone().lerp(fB, THREE.MathUtils.smoothstep(v.y, top.y - 2.5, top.y + 1))))
  }
  return mergeGeometries(parts.map((q) => { q.deleteAttribute('uv'); return q.index ? q.toNonIndexed() : q }))
}

function hillTree(seed: number) {
  const g = blob(2.2, 1, seed); g.scale(1, 1.5, 1); g.translate(0, 3.2, 0)
  const a = new THREE.Color('#2c4726'), b = new THREE.Color('#4f6a33'), d = new THREE.Color('#1b2c18')
  paint(g, (p, n) => a.clone().lerp(b, THREE.MathUtils.smoothstep(p.y, 1.5, 6) * 0.7 + n.y * 0.2).lerp(d, n.y < -0.2 ? 0.4 : 0))
  const t = new THREE.CylinderGeometry(0.15, 0.25, 2, 5); t.translate(0, 1, 0); paint(t, () => new THREE.Color('#3a2e24'))
  return mergeGeometries([g.toNonIndexed(), t.toNonIndexed()].map((q) => { q.deleteAttribute('uv'); return q }))
}

function free(x: number, z: number) {
  const r = Math.hypot(x, z)
  if (r < RING.outer + 26) return false
  for (const d of DESTS) if (Math.hypot(x - d.x, z - d.z) < 32) return false
  if (Math.abs(z) < 16 && x > 30 && x < 720) return false // the avenue
  for (const d of DESTS) { // spokes
    const t = (x * Math.cos(d.angle) - z * Math.sin(d.angle)); const off = Math.abs(x * Math.sin(d.angle) + z * Math.cos(d.angle))
    if (t > 30 && t < d.r && off < 6) return false
  }
  return true
}

type Inst = { geo: THREE.BufferGeometry; mat: THREE.Material; mats: THREE.Matrix4[]; shadow: boolean }

export function Vegetation({ density = 1, shadows = true }: { density?: number; shadows?: boolean }) {
  const sets = useMemo<Inst[]>(() => {
    const R = rng(42)
    const tmp = new THREE.Object3D()
    const put = (arr: THREE.Matrix4[], x: number, z: number, s: number, yoff = 0) => {
      tmp.position.set(x, height(x, z) + yoff, z); tmp.rotation.set(0, R() * Math.PI * 2, 0); tmp.scale.setScalar(s); tmp.updateMatrix(); arr.push(tmp.matrix.clone())
    }
    const rain: THREE.Matrix4[][] = [[], []], palms: THREE.Matrix4[] = [], hills: THREE.Matrix4[] = []
    // avenue of coconut palms leading to the concourse
    for (let x = 60; x < 640; x += 15) for (const side of [-1, 1]) put(palms, x + R() * 3, side * (13 + R() * 2), 0.95 + R() * 0.2)
    // palms ringing the concourse lawn
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2 + 0.05; if (Math.abs(Math.sin(a)) < 0.12 && Math.cos(a) > 0) continue; put(palms, Math.cos(a) * 64, -Math.sin(a) * 64, 0.85 + R() * 0.25) }
    // rain trees across the lawns and foothills
    let tries = 0
    while (rain[0].length + rain[1].length < 900 * density && tries++ < 40000) {
      const a = R() * Math.PI * 2, r = 60 + Math.pow(R(), 0.7) * 900
      const x = Math.cos(a) * r, z = Math.sin(a) * r
      if (!free(x, z) || height(x, z) < WATER_Y + 1.5) continue
      const n = normalAt(x, z); if (n.y < 0.9) continue
      const cluster = fbm(x * 0.008, z * 0.008, 3)
      if (r > 200 && cluster < -0.05) continue
      put(rain[R() < 0.5 ? 0 : 1], x, z, 0.8 + R() * 0.6)
    }
    // the Ghats forest
    tries = 0
    while (hills.length < 7000 * density && tries++ < 90000) {
      const x = -300 - R() * 2600, z = (R() - 0.5) * 4400
      const h = height(x, z); if (h < 12) continue
      const n = normalAt(x, z); if (n.y < 0.62) continue
      if (fbm(x * 0.004, z * 0.004, 3) < -0.2) continue
      put(hills, x, z, 1.6 + R() * 2.2 + h * 0.006, -0.4)
    }
    // a scatter on the eastern and southern hills
    tries = 0
    while (hills.length < 9500 * density && tries++ < 60000) {
      const a = R() * Math.PI * 2, r = 700 + R() * 1800, x = Math.cos(a) * r, z = Math.sin(a) * r
      if (x < -300 || !free(x, z)) continue
      const h = height(x, z); if (h < WATER_Y + 2 || fbm(x * 0.005, z * 0.005, 3) < 0) continue
      put(hills, x, z, 1.4 + R() * 1.8)
    }
    const leaf = windMaterial({})
    const palmMat = windMaterial({ side: THREE.DoubleSide, roughness: 0.75 }, 0.7)
    const hillMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })
    return [
      { geo: rainTree(1), mat: leaf, mats: rain[0], shadow: shadows },
      { geo: rainTree(2), mat: leaf, mats: rain[1], shadow: shadows },
      { geo: palm(3), mat: palmMat, mats: palms, shadow: shadows },
      { geo: hillTree(5), mat: hillMat, mats: hills, shadow: false },
    ]
  }, [density, shadows])
  return <>{sets.map((s, i) => <InstancedSet key={i} {...s} />)}</>
}

function InstancedSet({ geo, mat, mats, shadow }: Inst) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const m = ref.current; if (!m) return
    mats.forEach((mm, i) => m.setMatrixAt(i, mm)); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere()
  }, [mats])
  return <instancedMesh ref={ref} args={[geo, mat, mats.length]} castShadow={shadow} receiveShadow />
}

// ---------------------------------------------------------------------------------------
// Poly Haven shrubs, ferns and boulders, instanced from their glTF meshes.
export function InstancedGLB({ url, mats, shadow = false }: { url: string; mats: THREE.Matrix4[]; shadow?: boolean }) {
  const { scene } = useModel(url)
  const parts = useMemo(() => {
    const out: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = []
    scene.updateMatrixWorld(true)
    scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); out.push({ geo: g, mat: m.material as THREE.Material }) } })
    return out
  }, [scene])
  return <>{parts.map((p, i) => <InstancedSet key={i} geo={p.geo} mat={p.mat} mats={mats} shadow={shadow} />)}</>
}

export function GroundCover({ density = 1 }: { density?: number }) {
  const { shrubs, ferns, rocks } = useMemo(() => {
    const R = rng(7), tmp = new THREE.Object3D()
    const shrubs: THREE.Matrix4[] = [], ferns: THREE.Matrix4[] = [], rocks: THREE.Matrix4[] = []
    const put = (arr: THREE.Matrix4[], x: number, z: number, s: number, sink = 0) => { tmp.position.set(x, height(x, z) - sink, z); tmp.rotation.set(0, R() * 6.28, 0); tmp.scale.setScalar(s); tmp.updateMatrix(); arr.push(tmp.matrix.clone()) }
    // planting beds around each pavilion and along the concourse
    for (const d of DESTS) for (let i = 0; i < 26 * density; i++) {
      const a = R() * Math.PI * 2, r = 22 + R() * 9
      const x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r
      if (Math.hypot(x, z) < RING.outer + 8) continue
      put(R() < 0.6 ? shrubs : ferns, x, z, 0.9 + R() * 0.9)
    }
    for (let i = 0; i < 90 * density; i++) { const a = R() * Math.PI * 2, r = RING.outer + 4 + R() * 6; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > 0 && Math.abs(z) < 12) continue; put(R() < 0.5 ? ferns : shrubs, x, z, 0.8 + R() * 0.7) }
    // boulders on the lake shore and foothills
    for (let i = 0; i < 70 * density; i++) {
      const a = R() * Math.PI * 2, near = R() < 0.6
      const x = near ? LAKE.x + Math.cos(a) * (LAKE.r * (1 + R() * 0.25)) : Math.cos(a) * (220 + R() * 500)
      const z = near ? LAKE.z + Math.sin(a) * (LAKE.r * (1 + R() * 0.25)) : Math.sin(a) * (220 + R() * 500)
      if (!free(x, z)) continue
      put(rocks, x, z, 1.5 + R() * 3.5, 0.6)
    }
    return { shrubs, ferns, rocks }
  }, [density])
  return (
    <>
      <InstancedGLB url="shrub_02.glb" mats={shrubs} />
      <InstancedGLB url="fern_02.glb" mats={ferns} />
      <InstancedGLB url="boulder_01.glb" mats={rocks} shadow />
    </>
  )
}
