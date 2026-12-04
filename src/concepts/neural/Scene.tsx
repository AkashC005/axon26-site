import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, Noise, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { brainParts, heartGeo, vesselCurves, neuronCurves, patched, NOISE } from '../shared/anatomy'
import { CameraPath, T, clickable, useFocus, type Pose } from '../shared/Stage'
import { scroll } from '../shared/scroll'
import type { ChapterId } from '../shared/content'
import { useModel } from '../../world/model'
import { useAxon } from '../../store'

// The journey: each scale of the body sits at its own place in a dark, foggy volume.
// The camera dives from one to the next as the visitor scrolls.
const P = {
  brain: new THREE.Vector3(0, 0, 0),
  axon: new THREE.Vector3(7, 1.5, -12),
  heart: new THREE.Vector3(0, -3, -26),
  cells: new THREE.Vector3(-7, -6, -40),
  dna: new THREE.Vector3(0, -8, -55),
  scope: new THREE.Vector3(7, -11, -70),
  villi: new THREE.Vector3(0, -16, -86),
}
const v = (p: THREE.Vector3, x: number, y: number, z: number): [number, number, number] => [p.x + x, p.y + y, p.z + z]
const L = (p: THREE.Vector3, y = 0): [number, number, number] => [p.x, p.y + y, p.z]

export const POSES: Pose[] = [
  { pos: v(P.brain, 0.6, 0.3, 6.6), look: v(P.brain, -1.5, 0.1, 0), fov: 32 }, // hero
  { pos: v(P.brain, -3.2, 0.8, 4.2), look: L(P.brain), fov: 34 }, // workshops: the brain
  { pos: v(P.axon, -2.8, 0.6, 3.2), look: L(P.axon), fov: 36 }, // quiz: the impulse
  { pos: v(P.heart, 2.6, 0.4, 3.4), look: L(P.heart, 0.2), fov: 34 }, // sherlocked: the heart
  { pos: v(P.cells, 0, 1.2, 6), look: L(P.cells), fov: 38 }, // conference: cells
  { pos: v(P.dna, -3.5, 0.5, 2.5), look: L(P.dna), fov: 36 }, // scientific: molecules
  { pos: v(P.scope, 2.6, 1.6, 3.4), look: L(P.scope, 0.6), fov: 32 }, // oratory: the instrument
  { pos: v(P.villi, 0, 2.2, 7), look: L(P.villi, 0.3), fov: 40 }, // meraki: the landscape
  { pos: v(P.brain, 0, 9, 26), look: L(P.brain, -6), fov: 42 }, // visit: pull back
]
export const ORDER: ChapterId[] = ['workshop', 'quiz', 'sherlocked', 'conference', 'scientific', 'oratory', 'meraki', 'visit']
const FOCUS_RAW: Partial<Record<ChapterId, Pose>> = {
  workshop: { pos: v(P.brain, -1.4, 0.4, 2.2), look: v(P.brain, 0.6, 0, 0), fov: 32 },
  quiz: { pos: v(P.axon, -1.2, 0.3, 1.4), look: v(P.axon, 0.7, 0, 0), fov: 34 },
  sherlocked: { pos: v(P.heart, 1.1, 0.3, 1.5), look: v(P.heart, -0.5, 0.2, 0), fov: 32 },
  conference: { pos: v(P.cells, 0.6, 0.6, 3), look: v(P.cells, 1.4, 0, 0), fov: 36 },
  scientific: { pos: v(P.dna, -1.6, 0.3, 1.2), look: v(P.dna, 0.7, 0, 0), fov: 34 },
  oratory: { pos: v(P.scope, 1.2, 1.2, 1.8), look: v(P.scope, -0.4, 0.6, 0), fov: 30 },
  meraki: { pos: v(P.villi, 0.4, 1, 3.5), look: v(P.villi, 1.6, 0.2, 0), fov: 38 },
  visit: { pos: v(P.brain, 3, 5, 16), look: v(P.brain, 4, -4, -10), fov: 40 },
}

// Pull every focus pose back a little so the subject stays whole beside the info panel.
const FOCUS = Object.fromEntries(Object.entries(FOCUS_RAW).map(([k, f]) => [k, { ...f!, pos: f!.pos.map((x, i) => f!.look[i] + (x - f!.look[i]) * 1.6) as [number, number, number] }])) as Partial<Record<ChapterId, Pose>>

const open = (id: ChapterId) => (e: { stopPropagation: () => void }) => { e.stopPropagation(); useFocus.getState().open(id) }

// ---------------------------------------------------------------------------------------
function Brain() {
  const parts = useMemo(() => brainParts(useAxon.getState().quality === 'light' ? 28 : 48), [])
  const mat = useMemo(() => patched({ color: '#d9b3a6', roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: new THREE.Color('#ffd9cf'), emissive: '#ffffff', emissiveIntensity: 1 }, 'n2-brain', {
    frag: `
      float path = pow(1.0 - abs(n3(vOP * 3.2)), 14.0);
      float wave = fract(n3(vOP * 0.9 + 3.0) * 2.0 + uTime * 0.35);
      float pulse = smoothstep(0.0, 0.05, wave) * smoothstep(0.18, 0.05, wave);
      totalEmissiveRadiance = vec3(0.3, 0.85, 1.0) * path * (pulse * 3.5 + 0.06);`,
  }), [])
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.12 })
  return (
    <group position={P.brain} scale={1.5}>
      <group ref={g} onClick={open('workshop')} {...clickable}>
        <mesh geometry={parts.L} material={mat} />
        <mesh geometry={parts.R} material={mat} />
        <mesh geometry={parts.cere} material={mat} />
        <mesh geometry={parts.stem} material={mat} />
      </group>
    </group>
  )
}

// Real tubes for every dendrite and axon. A shader sends impulses down their length.
function impulseMat(color: string, speed = 0.6, key = 'n2-imp') {
  return patched({ color: '#2a3442', roughness: 0.4, metalness: 0.1, emissive: color, transparent: true, opacity: 0.95 }, key, {
    frag: `
      float ph = fract(vU.x * 1.0 - uTime * ${speed.toFixed(2)} + n3(vOP * 0.35) * 3.0);
      float spike = smoothstep(0.0, 0.03, ph) * smoothstep(0.12, 0.03, ph);
      totalEmissiveRadiance *= 0.05 + spike * 4.0;`,
  })
}
function tubes(curves: { curve: THREE.Curve<THREE.Vector3>; r: number }[], seg = 24, radial = 6) {
  return mergeGeometries(curves.map((c) => new THREE.TubeGeometry(c.curve, seg, c.r, radial, false)))
}
function Network() {
  const geo = useMemo(() => {
    const curves: { curve: THREE.CatmullRomCurve3; r: number }[] = []
    const somas: THREE.Vector3[] = []
    const n = useAxon.getState().quality === 'light' ? 22 : 44
    for (let i = 0; i < n; i++) {
      const a = i * 2.399, y = 1 - (i / (n - 1)) * 2, rr = Math.sqrt(1 - y * y)
      const r = 5.5 + (i % 5) * 1.1
      const o = new THREE.Vector3(Math.cos(a) * rr * r, y * r * 0.7, Math.sin(a) * rr * r)
      if (o.z > 2.5 && Math.abs(o.x) < 5) continue // keep the view onto the brain clear
      somas.push(o)
      curves.push(...neuronCurves(i * 97 + 13, o, 0.9, 4))
    }
    // connections toward the brain
    somas.forEach((o, i) => { if (i % 2 === 0) curves.push({ curve: new THREE.CatmullRomCurve3([o, o.clone().multiplyScalar(0.7).add(new THREE.Vector3(0, Math.sin(i) * 0.6, 0)), o.clone().multiplyScalar(0.42)]), r: 0.01 }) })
    return { tubes: tubes(curves), somas }
  }, [])
  const mat = useMemo(() => impulseMat('#7fe0ff'), [])
  const soma = useMemo(() => patched({ color: '#9fb4c8', roughness: 0.3, emissive: '#7fe0ff' }, 'n2-soma', { frag: 'totalEmissiveRadiance *= 0.25 + 0.75 * pow(max(0.0, sin(uTime * 2.0 + vOP.x * 9.0)), 8.0);' }), [])
  return (
    <group position={P.brain}>
      <mesh geometry={geo.tubes} material={mat} />
      {geo.somas.map((p, i) => <mesh key={i} position={p} material={soma}><icosahedronGeometry args={[0.07, 2]} /></mesh>)}
    </group>
  )
}

// A single myelinated axon: sheath segments with nodes of Ranvier and an action potential
// that jumps from node to node.
function Axon() {
  const { core, sheath, curve } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([[-6, -0.6, 1], [-3, 0.2, 0.2], [0, 0, 0], [3, 0.5, -0.6], [6, -0.2, -1.5], [9, 0.4, -3]].map((p) => new THREE.Vector3(...p)))
    const core = new THREE.TubeGeometry(curve, 240, 0.06, 10, false)
    const segs: THREE.BufferGeometry[] = []
    for (let i = 0; i < 26; i++) {
      const t0 = i / 26 + 0.004, t1 = (i + 1) / 26 - 0.004
      const sub = new THREE.CatmullRomCurve3(Array.from({ length: 6 }, (_, k) => curve.getPointAt(t0 + (t1 - t0) * (k / 5))))
      const g = new THREE.TubeGeometry(sub, 16, 0.17, 18, false)
      const uv = g.attributes.uv as THREE.BufferAttribute
      for (let k = 0; k < uv.count; k++) uv.setX(k, t0 + (t1 - t0) * uv.getX(k))
      segs.push(g)
    }
    return { core, sheath: mergeGeometries(segs), curve }
  }, [])
  const coreMat = useMemo(() => impulseMat('#ffd27a', 0.35, 'n2-core'), [])
  const sheathMat = useMemo(() => patched({ color: '#e9dfd2', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2, transmission: 0.35, thickness: 0.3, emissive: '#ffb36b' }, 'n2-sheath', {
    vert: 'transformed += normal * 0.012 * sin(uv.y * 6.2831 * 3.0 + uTime);',
    frag: `float ph = fract(uTime * 0.35); float d = abs(vU.x - ph); totalEmissiveRadiance *= smoothstep(0.05, 0.0, d) * 1.4;`,
  }), [])
  const spark = useRef<THREE.PointLight>(null)
  useFrame(() => { if (spark.current) spark.current.position.copy(curve.getPointAt(T.value * 0.35 % 1)) })
  return (
    <group position={P.axon} onClick={open('quiz')} {...clickable}>
      <mesh geometry={core} material={coreMat} />
      <mesh geometry={sheath} material={sheathMat} />
      <pointLight ref={spark} color="#ffc070" intensity={6} distance={3.5} decay={2} />
    </group>
  )
}

// The heart with its great vessels and red cells flowing out along the aorta.
function Heart() {
  const geo = useMemo(() => heartGeo(40), [])
  const vc = useMemo(vesselCurves, [])
  const ves = useMemo(() => tubes(vc, 48, 14), [vc])
  const muscle = useMemo(() => patched({ color: '#8e2a2a', roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.25, sheen: 0.6, sheenColor: new THREE.Color('#ff9a8a') }, 'n2-heart', {
    vert: 'float b = beat(uTime); transformed += normal * b * 0.022; transformed *= 1.0 - b * 0.035;',
  }), [])
  const flow = useMemo(() => patched({ color: '#7a1f24', roughness: 0.35, clearcoat: 1, emissive: '#ff3b2f' }, 'n2-flow', {
    frag: 'float ph = fract(uTime * 1.15); totalEmissiveRadiance *= smoothstep(0.08, 0.0, abs(vU.x - ph * 1.4)) * 1.8 + beat(uTime) * 0.12;',
  }), [])
  // red blood cells: biconcave discs carried along a long arterial curve
  const rbc = useMemo(() => {
    const prof = [[0, -0.05], [0.35, -0.11], [0.62, -0.16], [0.78, -0.1], [0.8, 0], [0.78, 0.1], [0.62, 0.16], [0.35, 0.11], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(prof, 24)
  }, [])
  const artery = useMemo(() => new THREE.CatmullRomCurve3([[-0.3, 0.3, -0.1], [-1.5, 1.2, -1], [-3.5, 0.5, -2], [-5, -1.5, -1], [-3, -3, 1], [1, -2.5, 2], [4, -1, 0], [5, 1.5, -2]].map((p) => new THREE.Vector3(...p)), true), [])
  const arteryGeo = useMemo(() => new THREE.TubeGeometry(artery, 200, 0.45, 20, true), [artery])
  const wall = useMemo(() => patched({ color: '#c24c48', roughness: 0.5, transmission: 0.6, thickness: 0.4, transparent: true, opacity: 0.55, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color('#ffb0a0') }, 'n2-wall', {}), [])
  const N = 220
  const inst = useRef<THREE.InstancedMesh>(null)
  const seeds = useMemo(() => Array.from({ length: N }, (_, i) => ({ t: i / N, r: Math.random() * 0.3, a: Math.random() * 6.28, s: 0.09 + Math.random() * 0.03, spin: Math.random() * 6.28 })), [])
  const o = useMemo(() => new THREE.Object3D(), [])
  const fr = useMemo(() => artery.computeFrenetFrames(400, true), [artery])
  useFrame(() => {
    const m = inst.current; if (!m) return
    seeds.forEach((s, i) => {
      const t = (s.t + T.value * 0.018) % 1
      const k = Math.floor(t * 400) % 400
      const p = artery.getPointAt(t)
      p.addScaledVector(fr.normals[k], Math.cos(s.a) * s.r).addScaledVector(fr.binormals[k], Math.sin(s.a) * s.r)
      o.position.copy(p); o.rotation.set(s.spin + T.value * 0.6, s.a, T.value * 0.3); o.scale.setScalar(s.s); o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.15 })
  return (
    <group position={P.heart}>
      <group ref={g} scale={2.2} onClick={open('sherlocked')} {...clickable}>
        <mesh geometry={geo} material={muscle} />
        <mesh geometry={ves} material={flow} />
      </group>
      <mesh geometry={arteryGeo} material={wall} />
      <instancedMesh ref={inst} args={[rbc, undefined, N]}><meshPhysicalMaterial color="#b3191f" roughness={0.45} clearcoat={0.6} sheen={1} sheenColor="#ff8a7a" /></instancedMesh>
      <pointLight position={[1.5, 1.5, 2]} intensity={14} distance={9} color="#ffcbb0" />
    </group>
  )
}

// Cells: membranes are fresnel shells that breathe; nuclei and organelles sit inside.
function Cells() {
  const membrane = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: T, uColor: { value: new THREE.Color('#9fe8ff') } },
    vertexShader: `uniform float uTime; varying vec3 vN; varying vec3 vV; ${NOISE}
      void main(){ vec3 p = position + normal * n3(position * 2.0 + uTime * 0.25) * 0.12;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(uColor * (f * 1.4 + 0.03), f * 0.9 + 0.02); }`,
  }), [])
  const nucleus = useMemo(() => patched({ color: '#5b6fb8', roughness: 0.3, clearcoat: 1, emissive: '#7f9cff' }, 'n2-nuc', {
    vert: 'transformed += normal * n3(position * 4.0 + uTime * 0.3) * 0.05;',
    frag: 'totalEmissiveRadiance *= 0.15 + pow(max(0.0, n3(vOP * 6.0 + uTime * 0.4)), 3.0) * 1.5;',
  }), [])
  const cells = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    p: new THREE.Vector3(Math.sin(i * 2.1) * (2 + (i % 4)), Math.cos(i * 1.7) * 1.8, Math.cos(i * 2.1) * (2 + (i % 3)) - 1), s: 0.7 + (i % 5) * 0.18, r: i,
  })), [])
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.04 })
  return (
    <group ref={g} position={P.cells} onClick={open('conference')} {...clickable}>
      {cells.map((c, i) => (
        <group key={i} position={c.p} scale={c.s}>
          <mesh material={membrane}><icosahedronGeometry args={[1, 24]} /></mesh>
          <mesh material={nucleus} position={[0.15, 0.05, 0]}><icosahedronGeometry args={[0.36, 16]} /></mesh>
          {[0, 1, 2].map((k) => <mesh key={k} position={[Math.cos(k * 2 + i) * 0.55, Math.sin(k * 3 + i) * 0.4, Math.sin(k * 2 + i) * 0.4]} rotation={[k, i, 0]}><capsuleGeometry args={[0.05, 0.22, 4, 10]} /><meshPhysicalMaterial color="#e8a35a" roughness={0.4} emissive="#ff8a3a" emissiveIntensity={0.4} /></mesh>)}
        </group>
      ))}
      <pointLight intensity={10} distance={10} color="#a8d8ff" position={[0, 2, 3]} />
    </group>
  )
}

// DNA: two backbones and coloured base pairs, built from instanced geometry.
function DNA() {
  const n = 90
  const { a, b, rungs } = useMemo(() => {
    const a: THREE.Matrix4[] = [], b: THREE.Matrix4[] = [], rungs: { m: THREE.Matrix4; c: THREE.Color }[] = []
    const o = new THREE.Object3D(), cols = ['#ff8a6a', '#7fe0ff', '#ffd27a', '#b79cff'].map((c) => new THREE.Color(c))
    for (let i = 0; i < n; i++) {
      const y = (i - n / 2) * 0.16, t = i * 0.35
      const pa = new THREE.Vector3(Math.cos(t) * 0.7, y, Math.sin(t) * 0.7), pb = new THREE.Vector3(Math.cos(t + Math.PI) * 0.7, y, Math.sin(t + Math.PI) * 0.7)
      o.position.copy(pa); o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.updateMatrix(); a.push(o.matrix.clone())
      o.position.copy(pb); o.updateMatrix(); b.push(o.matrix.clone())
      o.position.copy(pa).add(pb).multiplyScalar(0.5); o.lookAt(pb); o.rotateX(Math.PI / 2); o.scale.set(1, pa.distanceTo(pb), 1); o.updateMatrix()
      rungs.push({ m: o.matrix.clone(), c: cols[i % 4] })
    }
    return { a, b, rungs }
  }, [])
  const ia = useRef<THREE.InstancedMesh>(null), ib = useRef<THREE.InstancedMesh>(null), ir = useRef<THREE.InstancedMesh>(null)
  const set = (m: THREE.InstancedMesh | null, ms: THREE.Matrix4[]) => { if (!m) return; ms.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true }
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.3
    if (ir.current && !ir.current.userData.done) { rungs.forEach((r, i) => { ir.current!.setMatrixAt(i, r.m); ir.current!.setColorAt(i, r.c) }); ir.current.instanceMatrix.needsUpdate = true; if (ir.current.instanceColor) ir.current.instanceColor.needsUpdate = true; ir.current.userData.done = true; set(ia.current, a); set(ib.current, b) }
  })
  const back = useMemo(() => patched({ color: '#cfd8e3', roughness: 0.2, metalness: 0.3, clearcoat: 1, emissive: '#7fe0ff' }, 'n2-dna', { frag: 'totalEmissiveRadiance *= smoothstep(0.06, 0.0, abs(fract(vOP.y * 0.0 + uTime * 0.2) - 0.5)) * 0.0 + 0.08;' }), [])
  return (
    <group position={P.dna} rotation={[0, 0, 0.5]} onClick={open('scientific')} {...clickable}>
      <group ref={g}>
        <instancedMesh ref={ia} args={[undefined, undefined, n]} material={back}><sphereGeometry args={[0.11, 16, 12]} /></instancedMesh>
        <instancedMesh ref={ib} args={[undefined, undefined, n]} material={back}><sphereGeometry args={[0.11, 16, 12]} /></instancedMesh>
        <instancedMesh ref={ir} args={[undefined, undefined, n]}><cylinderGeometry args={[0.035, 0.035, 1, 8]} /><meshPhysicalMaterial roughness={0.3} emissive="#ffffff" emissiveIntensity={0.15} /></instancedMesh>
      </group>
      <pointLight intensity={8} distance={8} color="#bfe8ff" position={[2, 1, 2]} />
    </group>
  )
}

// A Poly Haven microscope with a beam of light through its stage.
function Scope() {
  const { scene } = useModel('vintage_microscope.glb')
  const obj = useMemo(() => {
    const c = scene.clone(true)
    const b = new THREE.Box3().setFromObject(c), s = new THREE.Vector3(); b.getSize(s)
    c.scale.setScalar(2.4 / s.y)
    const b2 = new THREE.Box3().setFromObject(c), ctr = new THREE.Vector3(); b2.getCenter(ctr)
    c.position.set(-ctr.x, -b2.min.y, -ctr.z)
    return c
  }, [scene])
  const beam = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: T },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime; varying vec2 vU; void main(){ float a = (1.0 - vU.y) * 0.35 * (0.8 + 0.2 * sin(uTime * 3.0 + vU.y * 20.0)); gl_FragColor = vec4(vec3(0.75, 0.92, 1.0) * a, a); }',
  }), [])
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.08 })
  return (
    <group position={P.scope}>
      <group ref={g} onClick={open('oratory')} {...clickable}><primitive object={obj} /></group>
      <mesh material={beam} position={[0, 2.6, 0]}><coneGeometry args={[1.4, 4, 40, 1, true]} /></mesh>
      <spotLight position={[0, 5, 0]} angle={0.4} penumbra={0.8} intensity={60} distance={9} color="#d8f0ff" />
      <pointLight position={[2, 1.5, 2]} intensity={6} distance={6} color="#ffd9b0" />
    </group>
  )
}

// A microscopic landscape: intestinal villi that sway like a meadow.
function Villi() {
  const q = useAxon((s) => s.quality)
  const n = q === 'light' ? 500 : 1600
  const geo = useMemo(() => { const g = new THREE.CapsuleGeometry(0.12, 0.9, 4, 10); g.translate(0, 0.55, 0); return g }, [])
  const mat = useMemo(() => patched({ color: '#d77a7a', roughness: 0.45, sheen: 1, sheenColor: new THREE.Color('#ffc2b0'), clearcoat: 0.5, emissive: '#ff6a5a' }, 'n2-villi', {
    vert: `#ifdef USE_INSTANCING
      vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
      float sway = n3(ip * 0.4 + vec3(uTime * 0.3, 0.0, 0.0));
      transformed.x += sway * position.y * position.y * 0.25; transformed.z += n3(ip * 0.4 + 9.0 + uTime * 0.25) * position.y * position.y * 0.2;
      #endif`,
    frag: 'totalEmissiveRadiance *= smoothstep(0.9, 1.4, vOP.y) * 0.35;',
  }), [])
  const inst = useRef<THREE.InstancedMesh>(null)
  useMemo(() => {
    queueMicrotask(() => {
      const m = inst.current; if (!m) return
      const o = new THREE.Object3D()
      for (let i = 0; i < n; i++) {
        const r = Math.sqrt(Math.random()) * 9, a = Math.random() * Math.PI * 2
        o.position.set(Math.cos(a) * r, Math.sin(Math.cos(a) * r * 0.6) * 0.3, Math.sin(a) * r)
        o.scale.set(1, 0.6 + Math.random() * 0.8, 1); o.rotation.set((Math.random() - 0.5) * 0.3, Math.random() * 6, (Math.random() - 0.5) * 0.3); o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
      }
      m.instanceMatrix.needsUpdate = true
    })
  }, [n])
  return (
    <group position={P.villi} onClick={open('meraki')} {...clickable}>
      <instancedMesh key={n} ref={inst} args={[geo, mat, n]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[10, 64]} /><meshPhysicalMaterial color="#8a3a3e" roughness={0.6} sheen={1} sheenColor="#ff9a8a" /></mesh>
      <spotLight position={[2, 8, 3]} angle={0.7} penumbra={1} intensity={80} distance={20} color="#ffe2cc" />
      <pointLight position={[-3, 2, 2]} intensity={6} distance={10} color="#7fc8ff" />
    </group>
  )
}

// Drifting motes through the whole volume; they stream past the camera as it moves.
function Motes() {
  const q = useAxon((s) => s.quality)
  const n = q === 'light' ? 1500 : 5000
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n)
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 30; p[i * 3 + 1] = 4 - Math.random() * 26; p[i * 3 + 2] = 10 - Math.random() * 105; s[i] = Math.random() }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1)); return g
  }, [n])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: T, uPx: { value: Math.min(devicePixelRatio, 2) } },
    vertexShader: `uniform float uTime; uniform float uPx; attribute float seed; varying float vA;
      void main(){ vec3 p = position + vec3(sin(uTime * 0.2 + seed * 40.0), cos(uTime * 0.17 + seed * 30.0), 0.0) * 0.3;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.0 + seed * 2.5) * uPx * (12.0 / -mv.z); vA = smoothstep(40.0, 2.0, -mv.z) * (0.3 + seed * 0.7); }`,
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.6, 0.85, 1.0), smoothstep(0.5, 0.0, d) * vA); }',
  }), [])
  return <points geometry={geo} material={mat} />
}

// Fog thins out on the final pull-back so the whole journey is visible at once.
function Atmos() {
  const { scene } = useThree()
  useMemo(() => { scene.fog = new THREE.FogExp2('#04060c', 0.055) }, [scene])
  useFrame(() => { const f = scene.fog as THREE.FogExp2; const end = THREE.MathUtils.smoothstep(scroll.p, 0.86, 1); f.density = THREE.MathUtils.lerp(0.055, 0.012, end) })
  return null
}

export default function NeuralScene() {
  const q = useAxon((s) => s.quality)
  return (
    <>
      <Atmos />
      <ambientLight intensity={0.25} color="#8fb0ff" />
      <directionalLight position={[4, 6, 5]} intensity={1.6} color="#ffe6d0" />
      <directionalLight position={[-5, -2, -4]} intensity={0.8} color="#5fa8ff" />
      <CameraPath poses={POSES} focus={FOCUS} parallax={0.35} />
      <Brain />
      <Network />
      <Axon />
      <Heart />
      <Cells />
      <DNA />
      <Scope />
      <Villi />
      <Motes />
      {q !== 'light' && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom mipmapBlur intensity={1.1} luminanceThreshold={0.55} luminanceSmoothing={0.25} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Noise opacity={0.035} premultiply />
          <Vignette offset={0.25} darkness={0.7} />
        </EffectComposer>
      )}
    </>
  )
}
