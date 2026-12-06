// Prototype A — "Cortex". The cerebral cortex as a landscape at golden hour; monumental bronze
// letters stand in it. Scrolling flies between the letters and down into the longitudinal
// fissure, where night falls and a forest of neurons carries light.
import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Text3D } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, ToneMapping, N8AO } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { makeNoise, glslNoise } from '../noise'
import { isStudio, mix, smooth, useClock, useNarrow, useSmoothProg, XA, type Prog } from '../kit'
import { useAxon } from '../../store'

const n = makeNoise(11)
const fx = (z: number) => 3 * Math.sin(z * 0.025)
/** Height of the cortex landscape. Gyri are rounded ridges; sulci are the zero lines of warped noise. */
export function cortexH(x: number, z: number) {
  const wx = x + 5 * n(x * 0.025, z * 0.025, 1.3), wz = z + 5 * n(x * 0.025 + 5, z * 0.025, 2.1)
  const f = 0.085
  const v = n(wx * f, wz * f, 0.5) + 0.35 * n(wx * f * 2.3, wz * f * 2.3, 3.3)
  const a = Math.min(1, Math.abs(v) / 0.3)
  const gyr = Math.sqrt(1 - (1 - a) * (1 - a)) // circular profile: rounded crowns, narrow deep sulci
  let h = gyr * 2.8 + 1.6 * n(x * 0.012, z * 0.012, 9) + 6 * smooth(70, 160, Math.abs(x))
  const d = Math.abs(x - fx(z))
  const wall = 1 / (1 + (d / 6.2) ** 4)
  h -= wall * 26 * smooth(14, -6, z)
  return { h, gyr }
}

function useCortexGeometry() {
  return useMemo(() => {
    const W = 260, D = 270, SX = 560, SZ = 600
    const g = new THREE.PlaneGeometry(W, D, SX, SZ)
    g.rotateX(-Math.PI / 2); g.translate(0, 0, -45)
    const p = g.attributes.position as THREE.BufferAttribute
    const col = new Float32Array(p.count * 3)
    const groove = new THREE.Color('#4a1f18'), crown = new THREE.Color('#e2b9a0'), deep = new THREE.Color('#1c1716'), c = new THREE.Color()
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), { h, gyr } = cortexH(x, z)
      p.setY(i, h)
      c.copy(groove).lerp(crown, Math.pow(gyr, 2.2)).lerp(deep, smooth(-4, -20, h))
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  }, [])
}

function Sky({ night }: { night: { current: number } }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: new THREE.Vector3(-0.2, 0.045, -0.98).normalize() }, uNight: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: /* glsl */`varying vec3 vDir; uniform vec3 uSun; uniform float uNight;
      void main(){
        float y = clamp(vDir.y, -0.2, 1.0);
        vec3 dayH = vec3(1.0, 0.62, 0.32), dayM = vec3(0.78, 0.46, 0.36), dayZ = vec3(0.16, 0.25, 0.36);
        vec3 nH = vec3(0.03, 0.06, 0.07), nZ = vec3(0.006, 0.012, 0.016);
        vec3 day = mix(dayH, dayM, smoothstep(0.0, 0.12, y)); day = mix(day, dayZ, smoothstep(0.1, 0.7, y));
        vec3 nig = mix(nH, nZ, smoothstep(0.0, 0.5, y));
        float s = max(dot(normalize(vDir), uSun), 0.0);
        vec3 glow = vec3(1.0, 0.62, 0.32) * (pow(s, 6.0) * 0.9 + pow(s, 60.0) * 1.6) + vec3(1.0, 0.9, 0.7) * smoothstep(0.9993, 0.9997, s) * 6.0;
        vec3 col = mix(day + glow, nig + glow * 0.05, uNight);
        gl_FragColor = vec4(col, 1.0);
      }`,
  }), [])
  useFrame(() => { mat.uniforms.uNight.value = night.current })
  return <mesh material={mat} scale={480}><sphereGeometry args={[1, 48, 24]} /></mesh>
}

/** Procedural neurons: bumpy somata, branching dendrites and a long axon each, merged into one mesh. */
function useNeurons() {
  return useMemo(() => {
    let s = 4
    const R = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const parts: THREE.BufferGeometry[] = [], curves: THREE.CatmullRomCurve3[] = [], somata: THREE.Vector3[] = []
    for (let i = 0; i < 34; i++) {
      const z = -18 - i * 2.9 - R() * 2, c = new THREE.Vector3(fx(z) + (R() - 0.5) * 9, -23 + R() * 13, z)
      if (Math.abs(c.x - fx(z)) < 3 && Math.abs(c.y + 17) < 3.5) c.x += (c.x > fx(z) ? 1 : -1) * 3.5
      somata.push(c)
      const soma = new THREE.IcosahedronGeometry(0.26 + R() * 0.14, 3), sp = soma.attributes.position as THREE.BufferAttribute
      for (let k = 0; k < sp.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(sp, k), m = 1 + 0.28 * n(v.x * 3 + i, v.y * 3, v.z * 3); sp.setXYZ(k, v.x * m + c.x, v.y * m * 0.85 + c.y, v.z * m + c.z) }
      soma.deleteAttribute('uv'); soma.deleteAttribute('normal'); const sm = mergeVertices(soma); sm.computeVertexNormals(); parts.push(sm)
      const den = branchesFrom(c, 5, 2.6 + R() * 1.6, R)
      den.forEach((cv, k) => { const t = new THREE.TubeGeometry(cv, 14, k < 5 ? 0.04 : 0.018, 5, false); t.deleteAttribute('uv'); parts.push(t) })
      curves.push(...den.filter((_, k) => k % 2 === 0))
      const ax = new THREE.CatmullRomCurve3(Array.from({ length: 6 }, (_, k) => c.clone().add(new THREE.Vector3((R() - 0.5) * 2 * k, -k * 1.1 + (R() - 0.5), -k * 1.6))))
      const at = new THREE.TubeGeometry(ax, 30, 0.03, 5, false); at.deleteAttribute('uv'); parts.push(at); curves.push(ax)
    }
    return { geo: mergeGeometries(parts, false)!, curves, somata }
  }, [])
}
function branchesFrom(c: THREE.Vector3, k: number, len: number, R: () => number) {
  const out: THREE.CatmullRomCurve3[] = []
  const grow = (p0: THREE.Vector3, dir: THREE.Vector3, l: number, depth: number) => {
    const pts = [p0.clone()], p = p0.clone(), d = dir.clone()
    for (let i = 0; i < 4; i++) { d.add(new THREE.Vector3(R() - 0.5, R() - 0.4, R() - 0.5).multiplyScalar(0.7)).normalize(); p.addScaledVector(d, l / 4); pts.push(p.clone()) }
    out.push(new THREE.CatmullRomCurve3(pts))
    if (depth > 0) for (let j = 0; j < 2; j++) grow(p, d.clone().add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5)).normalize(), l * 0.62, depth - 1)
  }
  for (let i = 0; i < k; i++) grow(c, new THREE.Vector3(R() - 0.5, R() * 0.8, R() - 0.5).normalize(), len, 2)
  // breadth-first-ish order: first k curves are the primary dendrites
  return out.sort((a, b) => a.getLength() > b.getLength() ? -1 : 1)
}

/** Light travelling along the dendrites and axons. */
function Impulses({ curves, level }: { curves: THREE.Curve<THREE.Vector3>[]; level: { current: number } }) {
  const geo = useMemo(() => mergeGeometries(curves.map((c, i) => {
    const t = new THREE.TubeGeometry(c, 40, 0.032, 4, false)
    const ph = new Float32Array((t.attributes.position as THREE.BufferAttribute).count).fill(i * 0.37 % 1)
    t.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1)); t.deleteAttribute('normal'); return t
  }), false)!, [curves])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uL: { value: 0 } },
    vertexShader: 'attribute float aPhase; varying vec2 vUv; varying float vP; void main(){ vUv = uv; vP = aPhase; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; varying float vP; uniform float uT; uniform float uL;
      void main(){ float x = fract(vUv.x - uT * 0.35 - vP * 3.0); float pulse = smoothstep(0.0, 0.03, x) * (1.0 - smoothstep(0.03, 0.22, x));
        gl_FragColor = vec4(vec3(1.0, 0.78, 0.45) * pulse * 2.2 * uL, pulse * uL); }`,
  }), [])
  const clock = useClock()
  useFrame((s) => { mat.uniforms.uT.value = clock(s); mat.uniforms.uL.value = level.current })
  return <mesh geometry={geo} material={mat} frustumCulled={false} />
}

/** One bronze letter standing in the landscape, partly sunk into the cortex. */
function Monolith({ ch, x, z, ry, size = 11, mat }: { ch: string; x: number; z: number; ry: number; size?: number; mat: THREE.Material }) {
  const y = cortexH(x, z).h - 1.6
  return (
    <group position={[x, y, z]} rotation-y={ry}>
      <Text3D font={`${XA}bodoni.typeface.json`} size={size} height={3.2} curveSegments={20} bevelEnabled bevelSize={0.1} bevelThickness={0.18} bevelSegments={4} position={[-size * 0.36, 0, -1.2]} castShadow receiveShadow material={mat}>{ch}</Text3D>
    </group>
  )
}

// camera path: [progress, position, target]
const KEYS: [number, [number, number, number], [number, number, number]][] = [
  [0.0, [1, 11, 78], [2, 6.5, 0]],
  [0.16, [1.2, 6, 38], [0.8, 6, -10]],
  [0.3, [1.5, 6, 14], [2, -1, -30]],
  [0.44, [fx(-4), -2.5, -4], [fx(-40), -15, -42]],
  [0.6, [fx(-30), -15.5, -30], [fx(-60), -17.5, -62]],
  [0.8, [fx(-62), -17, -62], [fx(-92), -18, -92]],
  [1.0, [fx(-90), -17.5, -88], [fx(-118), -19.5, -112]],
]
const curveP = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, 'centripetal')
const curveT = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[2])), false, 'centripetal')
const at = (p: number) => { // map progress to curve parameter through the key spacing
  for (let i = 0; i < KEYS.length - 1; i++) if (p <= KEYS[i + 1][0]) return (i + (p - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])) / (KEYS.length - 1)
  return 1
}

export function Cortex({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3.2)
  const narrow = useNarrow()
  const q = useAxon((s) => s.quality)
  const full = q === 'cinematic' || isStudio()
  const terrain = useCortexGeometry()
  const neurons = useNeurons()
  const clock = useClock()
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const scene = useThree((s) => s.scene)
  const night = useRef(0), glow = useRef(0)
  const sun = useRef<THREE.DirectionalLight>(null), hemi = useRef<THREE.HemisphereLight>(null)
  const fog = useMemo(() => new THREE.FogExp2('#d98b5c', 0.0042), [])
  const cortexMat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.58, sheen: 0.7, sheenColor: new THREE.Color('#ffb48c'), sheenRoughness: 0.55 })
    m.onBeforeCompile = (sh) => { // fine organic grain on the surface
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed,1.0)).xyz;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + glslNoise)
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.92 + 0.08 * snoise(vW * 1.7) + 0.04 * snoise(vW * 7.0);')
    }
    return m
  }, [])
  const bronze = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#b98252', metalness: 1, roughness: 0.26, clearcoat: 0.5, clearcoatRoughness: 0.2 }), [])
  const neuronMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#141a1b', roughness: 0.3, metalness: 0.2, emissive: new THREE.Color('#1f8f86'), emissiveIntensity: 0 }), [])
  const cellLights = useMemo(() => neurons.somata.filter((_, i) => i % 5 === 0), [neurons])
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), day: new THREE.Color('#d98b5c'), deep: new THREE.Color('#030a0b') }), [])

  useFrame((s) => {
    const v = p.current, t = clock(s)
    camera.fov = narrow ? 58 : 36; camera.updateProjectionMatrix()
    const u = at(v)
    curveP.getPoint(u, tmp.pos); curveT.getPoint(u, tmp.tgt)
    // a slow breathing drift so the frame is never frozen
    tmp.pos.x += Math.sin(t * 0.13) * 0.35; tmp.pos.y += Math.sin(t * 0.17) * 0.18
    if (v < 0.4) tmp.pos.y = Math.max(tmp.pos.y, cortexH(tmp.pos.x, tmp.pos.z).h + 2.6)
    camera.position.copy(tmp.pos); camera.lookAt(tmp.tgt)
    night.current = smooth(0.22, 0.56, v)
    glow.current = smooth(0.42, 0.62, v)
    scene.fog = fog
    fog.color.copy(tmp.day).lerp(tmp.deep, night.current)
    fog.density = mix(0.0042, 0.05, smooth(0.38, 0.6, v))
    scene.environmentIntensity = mix(1, 0.05, night.current)
    if (sun.current) sun.current.intensity = mix(7, 0, smooth(0.2, 0.5, v))
    if (hemi.current) hemi.current.intensity = mix(0.45, 0.0, night.current)
    neuronMat.emissiveIntensity = glow.current * (0.22 + 0.06 * Math.sin(t * 0.7))
  })

  return (
    <>
      <Sky night={night} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#2a1c16']} />
        <Lightformer form="rect" intensity={4} color="#ffb070" position={[-30, 6, -40]} scale={[60, 10, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#9fbcd0" position={[0, 40, 0]} rotation-x={Math.PI / 2} scale={[80, 80, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#ffd9b8" position={[20, 5, 40]} scale={[40, 10, 1]} />
      </Environment>
      <hemisphereLight ref={hemi} args={['#ffd7b5', '#4a2a22', 0.55]} />
      <directionalLight ref={sun} position={[-80, 7, -60]} intensity={7} color="#ffbe86" castShadow
        shadow-mapSize={[full ? 4096 : 2048, full ? 4096 : 2048]} shadow-bias={-0.0003} shadow-normalBias={0.04}
        shadow-camera-left={-45} shadow-camera-right={45} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-near={10} shadow-camera-far={200} />
      <mesh geometry={terrain} material={cortexMat} receiveShadow castShadow />
      <Monolith ch="A" x={-22} z={22} ry={0.36} size={15} mat={bronze} />
      <Monolith ch="X" x={-9} z={10} ry={0.14} size={15} mat={bronze} />
      <Monolith ch="O" x={12} z={6} ry={-0.12} size={15.5} mat={bronze} />
      <Monolith ch="N" x={26} z={18} ry={-0.38} size={15} mat={bronze} />
      <mesh geometry={neurons.geo} material={neuronMat} />
      <Impulses curves={neurons.curves} level={glow} />
      {cellLights.map((c, i) => <CellLight key={i} at={c} level={glow} />)}
      <EffectComposer multisampling={full ? 4 : 0} enableNormalPass={false}>
        {full ? <N8AO halfRes aoRadius={2} intensity={1.6} distanceFalloff={1} /> : <></>}
        <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.92} luminanceSmoothing={0.2} />
        <Vignette eskil={false} offset={0.22} darkness={0.55} />
        <ToneMapping mode={ToneMappingMode.AGX} />
      </EffectComposer>
    </>
  )
}
function CellLight({ at: c, level }: { at: THREE.Vector3; level: { current: number } }) {
  const l = useRef<THREE.PointLight>(null)
  useFrame(() => { if (l.current) l.current.intensity = level.current * 40 })
  return <pointLight ref={l} position={c} color="#3fd2bf" distance={16} decay={2} intensity={0} />
}
