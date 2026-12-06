// Workshops — four acts on one stage, each standing for a workshop family in the brochure:
//   I   Neurologic: a brain turns; its tissue thins to glass and the wiring inside lights up.
//   II  Hemostasis / Decrypt & Diagnose: a heart assembles from its parts and begins to beat.
//   III Stitch Perfect: a bundle of surgical instruments unfolds into a laid-out tray.
//   IV  Bone Apetit / Raydiant Repairs: a spine and ribcage separate into layers, then turn to X-ray.
// One object hands over to the next through a burning dissolve; the light changes with each act.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { makeNoise } from '../../xp/noise'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { dissolve, io3, mix, out5, rng, seg, ss } from '../util3d'

const nz = makeNoise(5)

/* ---------------- Brain ---------------- */
function useBrain() {
  return useMemo(() => {
    const half = (side: number) => {
      const g = new THREE.IcosahedronGeometry(1, 40); g.deleteAttribute('uv'); g.deleteAttribute('normal')
      const m = mergeVertices(g), p = m.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3()
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i)
        const w = 1.2 * nz(v.x * 2.0 + side * 9, v.y * 2.0, v.z * 2.0)
        const n = Math.abs(nz(v.x * 3.8 + w, v.y * 3.8, v.z * 3.8 + side * 4)), ridge = n < 0.32 ? Math.sin((n / 0.32) * Math.PI / 2) : 1 // gyri: rounded plateaus, sulci: narrow creases
        const r = 1 + 0.09 * ridge - 0.05
        v.multiplyScalar(r)
        v.set(v.x * 0.52, v.y * 0.66, v.z * 0.98)
        if (v.x * side < 0.0) v.x *= 0.2 // flat medial wall
        v.x += side * 0.115
        if (v.y < -0.2) v.y = -0.2 - (v.y + 0.2) * 0.6 // flatter base
        v.z += v.y < -0.1 ? 0 : -0.06 * v.y // frontal lobe sits a little lower
        p.setXYZ(i, v.x, v.y, v.z)
      }
      m.computeVertexNormals(); return m
    }
    const shell = mergeGeometries([half(1), half(-1)])!
    // wiring inside: points in the volume joined to near neighbours
    const R = rng(3), pts: THREE.Vector3[] = []
    while (pts.length < 70) { const q = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); if (q.length() < 0.9) pts.push(q.set(q.x * 1.1, q.y * 0.6, q.z * 0.95)) }
    const curves: THREE.CatmullRomCurve3[] = []
    pts.forEach((a, i) => {
      const near = pts.map((b, j) => ({ j, d: a.distanceTo(b) })).filter((x) => x.j > i).sort((x, y) => x.d - y.d).slice(0, 2)
      for (const { j } of near) { const b = pts[j], mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.25)); curves.push(new THREE.CatmullRomCurve3([a, mid, b])) }
    })
    const wires = mergeGeometries(curves.map((c, i) => {
      const t = new THREE.TubeGeometry(c, 16, 0.012, 4, false)
      t.setAttribute('aPh', new THREE.BufferAttribute(new Float32Array(t.attributes.position.count).fill((i * 0.618) % 1), 1)); t.deleteAttribute('normal'); return t
    }))!
    return { shell, wires, nodes: pts }
  }, [])
}

const pulseMat = (color: string) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uT: { value: 0 }, uL: { value: 0 }, uC: { value: new THREE.Color(color) } },
  vertexShader: 'attribute float aPh; varying vec2 vUv; varying float vP; void main(){ vUv = uv; vP = aPh; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec2 vUv; varying float vP; uniform float uT, uL; uniform vec3 uC;
    void main(){ float x = fract(vUv.x - uT * 0.45 - vP * 5.0); float pulse = smoothstep(0.0, 0.04, x) * (1.0 - smoothstep(0.04, 0.3, x));
      float base = 0.18; gl_FragColor = vec4(uC * (base + pulse * 2.4) * uL, 0.0); }`,
})

/* ---------------- Heart ---------------- */
function useHeart() {
  return useMemo(() => {
    const blob = (sx: number, sy: number, sz: number, taper: number, seed: number) => {
      const g = new THREE.IcosahedronGeometry(1, 20); g.deleteAttribute('uv'); g.deleteAttribute('normal')
      const m = mergeVertices(g), p = m.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3()
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i)
        const k = v.y < 0 ? 1 - taper * Math.pow(-v.y, 1.4) : 1
        v.set(v.x * sx * k, v.y * sy, v.z * sz * k)
        v.multiplyScalar(1 + 0.025 * nz(v.x * 4 + seed, v.y * 4, v.z * 4))
        p.setXYZ(i, v.x, v.y, v.z)
      }
      m.computeVertexNormals(); return m
    }
    const tube = (pts: [number, number, number][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 40, r, 14, false)
    // parts and the place each one flies in from
    const parts: { geo: THREE.BufferGeometry; from: THREE.Vector3; mat: 'muscle' | 'vessel' | 'vein' | 'fat' }[] = [
      { geo: blob(0.62, 0.95, 0.58, 0.55, 1).translate(0.18, -0.25, 0), from: new THREE.Vector3(2.4, -1.6, 1), mat: 'muscle' },      // left ventricle
      { geo: blob(0.55, 0.78, 0.5, 0.45, 2).translate(-0.3, -0.12, 0.18), from: new THREE.Vector3(-2.6, -1.2, 1.4), mat: 'muscle' }, // right ventricle
      { geo: blob(0.42, 0.36, 0.4, 0, 3).translate(0.38, 0.62, -0.1), from: new THREE.Vector3(2.2, 2.2, -1), mat: 'muscle' },          // left atrium
      { geo: blob(0.44, 0.4, 0.42, 0, 4).translate(-0.42, 0.55, 0.05), from: new THREE.Vector3(-2.4, 2, -0.6), mat: 'muscle' },       // right atrium
      { geo: tube([[0.05, 0.45, 0.05], [0.05, 1.05, 0.1], [0.3, 1.45, 0], [0.75, 1.35, -0.15], [0.95, 0.85, -0.3], [0.95, 0.1, -0.35]], 0.17), from: new THREE.Vector3(0, 3.2, 0), mat: 'vessel' },   // aorta
      { geo: tube([[-0.12, 0.5, 0.3], [-0.15, 1.0, 0.35], [0.1, 1.3, 0.25], [0.45, 1.25, 0.25]], 0.13), from: new THREE.Vector3(-1.5, 3, 1.5), mat: 'vein' },  // pulmonary trunk
      { geo: tube([[-0.62, 0.7, -0.05], [-0.66, 1.2, -0.05], [-0.66, 1.65, -0.02]], 0.12), from: new THREE.Vector3(-3, 2.6, 0), mat: 'vein' },               // superior vena cava
      { geo: mergeGeometries([0, 1, 2].map((i) => tube([[0.35 + i * 0.12, 1.42, 0], [0.38 + i * 0.16, 1.85, 0.02]], 0.05)))!, from: new THREE.Vector3(1, 3.6, 0), mat: 'vessel' }, // arch branches
      { geo: mergeGeometries([
        tube([[0.05, 0.35, 0.5], [0.1, 0.0, 0.62], [0.12, -0.5, 0.55], [0.18, -1.0, 0.32]], 0.025),
        tube([[0.4, 0.4, 0.35], [0.65, 0.0, 0.3], [0.7, -0.5, 0.1], [0.55, -0.95, -0.05]], 0.022),
        tube([[-0.3, 0.3, 0.55], [-0.55, -0.1, 0.48], [-0.6, -0.5, 0.25]], 0.02),
      ])!, from: new THREE.Vector3(0.5, -2.8, 2), mat: 'fat' },                                                                         // coronary vessels
    ]
    return parts
  }, [])
}

/* ---------------- Instruments ---------------- */
function useInstruments() {
  return useMemo(() => {
    const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d, 1, 1, 1).translate(x, y, z)
    const blade = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.12, 0.05, 0.42, 0.0); s.lineTo(0.5, -0.02); s.quadraticCurveTo(0.2, -0.12, 0, -0.08); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }) }
    const ring = (x: number, y: number) => new THREE.TorusGeometry(0.11, 0.022, 10, 28).translate(x, y, 0)
    const scalpel = mergeGeometries([box(1.1, 0.07, 0.025, -0.55, 0, 0), box(0.18, 0.05, 0.03, -0.02, 0, 0), blade().translate(0.02, 0.02, -0.004)].map((g) => g.toNonIndexed()))!
    const arm = (sgn: number) => mergeGeometries([box(1.25, 0.035, 0.03, -0.62, 0, 0).rotateZ(sgn * 0.035), ring(-1.32, sgn * 0.09)].map((g) => g.toNonIndexed()))!
    const scissors = mergeGeometries([arm(1), arm(-1), new THREE.CylinderGeometry(0.03, 0.03, 0.06, 12).rotateX(Math.PI / 2).toNonIndexed()])!
    const forceps = mergeGeometries([box(1.3, 0.03, 0.02, -0.65, 0.05, 0).rotateZ(0.04), box(1.3, 0.03, 0.02, -0.65, -0.05, 0).rotateZ(-0.04), box(0.12, 0.13, 0.03, -1.3, 0, 0)].map((g) => g.toNonIndexed()))!
    const needle = mergeGeometries([arm(1), arm(-1)].map((g) => g.scale(0.85, 1, 1)))!
    const hook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-1.3, 0, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.18, -0.05, 0), new THREE.Vector3(0.22, -0.25, 0)]), 40, 0.025, 8, false)
    const probe = mergeGeometries([new THREE.CylinderGeometry(0.018, 0.018, 1.4, 10).rotateZ(Math.PI / 2).translate(-0.6, 0, 0).toNonIndexed(), new THREE.SphereGeometry(0.035, 12, 8).translate(0.1, 0, 0).toNonIndexed()])!
    return [scalpel, scissors, forceps, needle, hook, probe]
  }, [])
}

/* ---------------- Skeleton ---------------- */
function useSpine() {
  return useMemo(() => {
    const verts: THREE.BufferGeometry[] = [], discs: THREE.BufferGeometry[] = [], ribs: { geo: THREE.BufferGeometry; y: number; side: number }[] = []
    const N = 13
    for (let i = 0; i < N; i++) {
      const y = 1.6 - i * 0.27, s = 0.8 + i * 0.025, z = -0.25 * Math.sin((i / N) * Math.PI) // gentle thoracic curve
      const v = mergeGeometries([
        new THREE.CylinderGeometry(0.17 * s, 0.18 * s, 0.17, 18).toNonIndexed(),
        new THREE.BoxGeometry(0.06, 0.08, 0.36).translate(0, -0.02, -0.28).rotateX(-0.45).toNonIndexed(),
        new THREE.BoxGeometry(0.5 * s, 0.06, 0.07).translate(0, 0.01, -0.12).toNonIndexed(),
        new THREE.TorusGeometry(0.09, 0.03, 8, 16, Math.PI).rotateX(Math.PI / 2).translate(0, 0, -0.14).toNonIndexed(),
      ])!.translate(0, y, z)
      verts.push(v)
      if (i < N - 1) discs.push(new THREE.CylinderGeometry(0.15 * s, 0.15 * s, 0.07, 18).translate(0, y - 0.135, z))
      if (i >= 1 && i <= 10) for (const side of [1, -1]) {
        const w = 0.55 + Math.sin(((i - 1) / 9) * Math.PI * 0.85) * 0.42, d = 0.42 + Math.sin(((i - 1) / 9) * Math.PI * 0.85) * 0.2
        const cz = z - 0.12 + d, end = i <= 7 ? 0.93 : 0.8 - (i - 7) * 0.08
        const pts = Array.from({ length: 12 }, (_, k) => { const a = (k / 11) * Math.PI * end; return new THREE.Vector3(side * (Math.sin(a) * w + 0.12 * (1 - Math.cos(a)) * 0), y - Math.sin(a * 0.5) * 0.42, cz - Math.cos(a) * d) })
        ribs.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.028, 8, false), y, side })
      }
    }
    const sternum = new THREE.BoxGeometry(0.14, 1.5, 0.05).translate(0, 0.65, 0.55).rotateX(0.18)
    return { verts, discs, ribs, sternum }
  }, [])
}

/* ---------------- Stage ---------------- */
export function Anatomy({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3.2)
  const narrow = useNarrow()
  const clock = useClock()
  const drape = useMemo(() => { const g = new THREE.PlaneGeometry(2.8, 2.0, 60, 40), q = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setZ(i, 0.025 * Math.sin(x * 7 + y * 2) + 0.018 * nz(x * 3, y * 3, 2) - 0.12 * Math.pow(Math.max(0, Math.abs(x) - 1.1), 2) * 6) } g.computeVertexNormals(); return g }, [])
  const brain = useBrain(), heart = useHeart(), tools = useInstruments(), spine = useSpine()

  const m = useMemo(() => {
    const tissue = dissolve(new THREE.MeshPhysicalMaterial({ color: '#d9a99a', roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#ffd2c4'), sheenRoughness: 0.5, transparent: true, clearcoat: 0.3 }), '#7ff5e3', 3)
    const glass = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; uniform float uO; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(vec3(0.55,0.95,0.9) * f * uO, 0.0); }',
    })
    const muscle = dissolve(new THREE.MeshPhysicalMaterial({ color: '#8f1f22', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.25, sheen: 0.6, sheenColor: new THREE.Color('#ff7a6a') }), '#ffb38a', 2.6)
    const vessel = dissolve(new THREE.MeshPhysicalMaterial({ color: '#b3262a', roughness: 0.3, clearcoat: 1 }), '#ffb38a', 2.6)
    const vein = dissolve(new THREE.MeshPhysicalMaterial({ color: '#3a3f7a', roughness: 0.35, clearcoat: 1 }), '#ffb38a', 2.6)
    const fat = dissolve(new THREE.MeshPhysicalMaterial({ color: '#e8c77a', roughness: 0.4, clearcoat: 0.6 }), '#ffb38a', 2.6)
    const steel = dissolve(new THREE.MeshStandardMaterial({ color: '#e9edf0', metalness: 1, roughness: 0.14 }), '#bfe8ff', 4)
    const bone = dissolve(new THREE.MeshPhysicalMaterial({ color: '#efe4cf', roughness: 0.62, sheen: 0.5, sheenColor: new THREE.Color('#fff6e0'), transparent: true }), '#8fe3d6', 3)
    const disc = dissolve(new THREE.MeshPhysicalMaterial({ color: '#9cc7d4', roughness: 0.3, transmission: 0, clearcoat: 1, transparent: true }), '#8fe3d6', 3)
    const xray = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; uniform float uO; void main(){ float f = 0.18 + pow(1.0 - abs(dot(vN, vV)), 1.6); gl_FragColor = vec4(vec3(0.62,0.9,1.0) * f * uO, 0.0); }',
    })
    const tray = dissolve(new THREE.MeshStandardMaterial({ color: '#2f6a5f', metalness: 0, roughness: 0.92 }), '#bfe8ff', 4)
    return { tray, tissue, glass, wires: pulseMat('#8ff7e6'), muscle, vessel, vein, fat, steel, bone, disc, xray }
  }, [])

  const root = useRef<THREE.Group>(null)
  const gBrain = useRef<THREE.Group>(null), gHeart = useRef<THREE.Group>(null), gTools = useRef<THREE.Group>(null), gSpine = useRef<THREE.Group>(null)
  const heartParts = useRef<(THREE.Mesh | null)[]>([]), toolRefs = useRef<(THREE.Mesh | null)[]>([])
  const vertRefs = useRef<(THREE.Mesh | null)[]>([]), discRefs = useRef<(THREE.Mesh | null)[]>([]), ribRefs = useRef<(THREE.Mesh | null)[]>([])
  const sternRef = useRef<THREE.Group | null>(null)
  const key = useRef<THREE.SpotLight>(null), rim = useRef<THREE.PointLight>(null)
  const cols = useMemo(() => ({ a: new THREE.Color('#9fe8de'), b: new THREE.Color('#ff8a6a'), c: new THREE.Color('#e8f1ff'), d: new THREE.Color('#8fd8ff'), t: new THREE.Color() }), [])

  useFrame((s) => {
    const v = p.current, t = clock(s)
    if (root.current) { root.current.position.set(narrow ? 0 : 1.7, narrow ? 0.9 : 0, 0); root.current.scale.setScalar(narrow ? 0.72 : 1) }

    // Act I — brain
    const b = gBrain.current!
    const bIn = ss(0.0, 0.07, v), bOut = seg(0.24, 0.31, v)
    b.visible = bOut < 1
    b.rotation.y = -0.9 + v * 6 + t * 0.12
    b.rotation.x = 0.25 + Math.sin(t * 0.3) * 0.05
    b.position.y = Math.sin(t * 0.6) * 0.05
    b.scale.setScalar(1.25 * (0.85 + 0.15 * out5(bIn)))
    const glassy = ss(0.13, 0.22, v)
    m.tissue.opacity = mix(1, 0.14, glassy); m.tissue.depthWrite = glassy < 0.5
    m.tissue.userData.u.uDis.value = Math.max(1 - bIn, bOut)
    m.glass.uniforms.uO.value = glassy * (1 - bOut) * 0.9
    m.wires.uniforms.uT.value = t; m.wires.uniforms.uL.value = ss(0.1, 0.2, v) * (1 - bOut)

    // Act II — heart
    const h = gHeart.current!
    const hIn = seg(0.26, 0.42, v), hOut = seg(0.5, 0.57, v)
    h.visible = hIn > 0 && hOut < 1
    const beatOn = ss(0.38, 0.44, v)
    const ph = (t * 1.15) % 1, beat = Math.exp(-Math.pow((ph - 0.1) / 0.05, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.28) / 0.06, 2))
    h.rotation.y = -0.5 + seg(0.26, 0.5, v) * 1.2 + Math.sin(t * 0.25) * 0.08
    h.rotation.z = 0.32
    h.scale.setScalar(1.05 * (1 + beat * 0.045 * beatOn))
    heartParts.current.forEach((mesh, i) => {
      if (!mesh) return
      const part = heart[i], k = io3(seg(0.26 + i * 0.012, 0.4 + i * 0.006, v))
      mesh.position.copy(part.from).multiplyScalar(1 - k)
      mesh.rotation.set((1 - k) * (i % 2 ? 1.2 : -1), (1 - k) * 2, 0)
      if (i < 4) mesh.scale.setScalar(1 + (i < 2 ? beat * 0.05 : beat * -0.03) * beatOn)
    })
    for (const mat of [m.muscle, m.vessel, m.vein, m.fat]) mat.userData.u.uDis.value = Math.max(1 - ss(0.26, 0.31, v), hOut)

    // Act III — instruments
    const tg = gTools.current!
    const tIn = seg(0.52, 0.58, v), unfold = io3(seg(0.56, 0.7, v)), tOut = seg(0.74, 0.8, v)
    tg.visible = tIn > 0 && tOut < 1
    tg.rotation.x = mix(0.2, -0.95, unfold) + Math.sin(t * 0.3) * 0.02
    tg.rotation.y = mix(-0.6, 0, unfold)
    tg.position.x = -tOut * (narrow ? 6 : 9) // the tray slides out of frame like a dolly move
    m.steel.userData.u.uDis.value = 1 - out5(tIn); m.tray.userData.u.uDis.value = Math.max(1 - out5(seg(0.6, 0.7, v)), 0)
    toolRefs.current.forEach((mesh, i) => {
      if (!mesh) return
      const n = tools.length, fan = (i - (n - 1) / 2) * 0.55
      const k = io3(seg(0.56 + i * 0.018, 0.66 + i * 0.012, v))
      const lay = new THREE.Vector3((i - (n - 1) / 2) * 0.36, 0.62, 0)
      mesh.position.set(mix(0.4, lay.x, k), mix(0, lay.y, k), mix(i * 0.04, 0.03, k))
      mesh.rotation.set(0, 0, mix(fan, Math.PI / 2, k) + (1 - k) * Math.sin(t * 0.8 + i) * 0.05)
    })

    // Act IV — skeleton
    const sp = gSpine.current!
    const sIn = seg(0.76, 0.84, v), sep = io3(seg(0.84, 0.95, v)), xr = ss(0.9, 1.0, v)
    sp.visible = sIn > 0
    sp.rotation.y = 0.6 - v * 2.2 + t * 0.1
    sp.position.y = -0.1
    m.bone.userData.u.uDis.value = 1 - out5(sIn); m.disc.userData.u.uDis.value = 1 - out5(sIn)
    m.bone.opacity = 1 - xr * 0.85; m.disc.opacity = 1 - xr * 0.7; m.bone.depthWrite = xr < 0.5
    m.xray.uniforms.uO.value = xr
    vertRefs.current.forEach((mesh, i) => { if (mesh) mesh.position.y = (6 - i) * 0.12 * sep })
    if (sternRef.current) sternRef.current.position.set(0, 0.2 * sep, sep * 0.9)
    discRefs.current.forEach((mesh, i) => { if (mesh) { mesh.position.y = (6 - i - 0.5) * 0.12 * sep; mesh.position.x = sep * 0.35 * (i % 2 ? 1 : -1) } })
    ribRefs.current.forEach((mesh, i) => { if (mesh) { const r = spine.ribs[i]; mesh.position.set(r.side * sep * 0.55, (6 - Math.floor(i / 2) - 1) * 0.12 * sep, -sep * (0.3 + (i % 4) * 0.15)) } })

    // light: each act has its own colour and direction
    const c = v < 0.27 ? cols.a : v < 0.53 ? cols.b : v < 0.78 ? cols.c : cols.d
    cols.t.lerp(c, 0.06)
    if (key.current) { key.current.color.copy(cols.t); key.current.position.set(Math.sin(t * 0.2) * 3 + 2, 4, 5) }
    if (rim.current) { rim.current.color.copy(cols.t); rim.current.intensity = 30 + Math.sin(t * 1.3) * 4 }
  })

  return (
    <>
      <PerspectiveCamera makeDefault fov={32} position={[0, 0.2, 9]} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} color="#ffffff" position={[3, 3, 4]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#9fe8de" position={[-5, 1, 2]} scale={[3, 6, 1]} />
        <Lightformer form="ring" intensity={2} color="#ffd2a8" position={[0, -3, 4]} scale={3} />
      </Environment>
      <ambientLight intensity={0.15} />
      <spotLight ref={key} intensity={60} angle={0.6} penumbra={0.9} position={[2, 4, 5]} />
      <pointLight ref={rim} position={[-3, 1, -3]} intensity={30} distance={12} />
      <group ref={root}>
        <group ref={gBrain}>
          <mesh geometry={brain.shell} material={m.tissue} />
          <mesh geometry={brain.shell} material={m.glass} scale={1.01} />
          <mesh geometry={brain.wires} material={m.wires} />
        </group>
        <group ref={gHeart} visible={false}>
          {heart.map((part, i) => <mesh key={i} ref={(r) => { heartParts.current[i] = r }} geometry={part.geo} material={m[part.mat]} />)}
        </group>
        <group ref={gTools} visible={false} scale={1.45}>
          <mesh position={[0, 0, -0.03]} material={m.tray} geometry={drape} />
          {tools.map((g, i) => <mesh key={i} ref={(r) => { toolRefs.current[i] = r }} geometry={g} material={m.steel} />)}
        </group>
        <group ref={gSpine} visible={false} scale={1.05}>
          {spine.verts.map((g, i) => <group key={i} ref={(r) => { vertRefs.current[i] = r as unknown as THREE.Mesh }}><mesh geometry={g} material={m.bone} /><mesh geometry={g} material={m.xray} /></group>)}
          <group ref={(r) => { sternRef.current = r }}><mesh geometry={spine.sternum} material={m.bone} /><mesh geometry={spine.sternum} material={m.xray} /></group>
          {spine.discs.map((g, i) => <mesh key={i} ref={(r) => { discRefs.current[i] = r }} geometry={g} material={m.disc} />)}
          {spine.ribs.map((r, i) => <group key={i} ref={(x) => { ribRefs.current[i] = x as unknown as THREE.Mesh }}><mesh geometry={r.geo} material={m.bone} /><mesh geometry={r.geo} material={m.xray} /></group>)}
        </group>
      </group>
    </>
  )
}
