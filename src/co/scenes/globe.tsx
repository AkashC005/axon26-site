// Oratory — a globe for the Model United Nations, two podiums for the debate. The Earth turns
// while the line between day and night sweeps over it; columns rise around it; two banners
// unroll and move in a light wind (a small cloth simulation). Earth imagery: NASA Blue Marble.
import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { ORATORY } from '../../data/axon'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { FONT, io3, mix, out5, seg, ss, useCanvasTexture } from '../util3d'

function Earth({ sun }: { sun: THREE.Vector3 }) {
  const [day, water] = useLoader(THREE.TextureLoader, ['assets/co/earth.webp', 'assets/co/earth-water.webp'])
  day.colorSpace = THREE.SRGBColorSpace; day.anisotropy = 8
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uDay: { value: day }, uWater: { value: water }, uSun: { value: sun } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`uniform sampler2D uDay, uWater; uniform vec3 uSun; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 N = normalize(vN), L = normalize(uSun), V = normalize(cameraPosition - vW);
        float d = dot(N, L), lit = smoothstep(-0.12, 0.25, d);
        vec3 c = texture2D(uDay, vUv).rgb;
        float w = texture2D(uWater, vUv).r;
        vec3 col = c * (0.04 + 1.15 * lit);
        col += vec3(1.0, 0.9, 0.75) * pow(max(dot(reflect(-L, N), V), 0.0), 40.0) * w * lit * 0.9;      // sun glint on the sea
        col += vec3(1.0, 0.55, 0.3) * exp(-pow(d * 6.0, 2.0)) * 0.18;                                   // warm terminator
        col += vec3(0.35, 0.6, 1.0) * pow(1.0 - max(dot(N, V), 0.0), 3.0) * (0.25 + 0.75 * lit);         // atmosphere at the rim
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), [day, water, sun])
  return <mesh material={mat}><sphereGeometry args={[1, 96, 64]} /></mesh>
}

/** Verlet cloth hung from a rod: pinned top row, gravity, a soft travelling wind. */
function useCloth(cols: number, rows: number, w: number, h: number) {
  return useMemo(() => {
    const geo = new THREE.PlaneGeometry(w, h, cols - 1, rows - 1)
    const n = cols * rows, pos = new Float32Array(n * 3), prev = new Float32Array(n * 3)
    const p0 = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < n; i++) { pos[i * 3] = p0.getX(i); pos[i * 3 + 1] = p0.getY(i) - h / 2; pos[i * 3 + 2] = 0 }
    prev.set(pos)
    const step = (t: number, dt: number, rest: number, wind: number) => {
      const g = -3.2, dd = dt * dt
      for (let i = cols; i < n; i++) {
        const k = i * 3
        const x = pos[k], y = pos[k + 1], z = pos[k + 2]
        const fz = wind * (0.6 + 0.4 * Math.sin(t * 1.3 + x * 2 + y * 1.5)) * (1 + Math.sin(t * 0.7) * 0.4)
        pos[k] += (x - prev[k]) * 0.985; pos[k + 1] += (y - prev[k + 1]) * 0.985 + g * dd; pos[k + 2] += (z - prev[k + 2]) * 0.985 + fz * dd
        prev[k] = x; prev[k + 1] = y; prev[k + 2] = z
      }
      const rx = w / (cols - 1)
      for (let it = 0; it < 4; it++) {
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const i = r * cols + c
          if (c < cols - 1) link(i, i + 1, rx)
          if (r < rows - 1) link(i, i + cols, rest)
        }
        for (let c = 0; c < cols; c++) { pos[c * 3] = -w / 2 + c * rx; pos[c * 3 + 1] = 0; pos[c * 3 + 2] = 0 } // pinned to the rod
      }
      for (let i = 0; i < n; i++) p0.setXYZ(i, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
      p0.needsUpdate = true; geo.computeVertexNormals()
    }
    const link = (a: number, b: number, L: number) => {
      const ax = a * 3, bx = b * 3, dx = pos[bx] - pos[ax], dy = pos[bx + 1] - pos[ax + 1], dz = pos[bx + 2] - pos[ax + 2]
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = (d - L) / d * 0.5
      const pa = a < cols ? 0 : 1, pb = b < cols ? 0 : 1, s = pa + pb || 1
      pos[ax] += dx * f * pa * 2 / s; pos[ax + 1] += dy * f * pa * 2 / s; pos[ax + 2] += dz * f * pa * 2 / s
      pos[bx] -= dx * f * pb * 2 / s; pos[bx + 1] -= dy * f * pb * 2 / s; pos[bx + 2] -= dz * f * pb * 2 / s
    }
    return { geo, step, rowH: h / (rows - 1) }
  }, [cols, rows, w, h])
}

function Banner({ e, x, unfurl, clock, flip }: { e: typeof ORATORY[number]; x: number; unfurl: { current: number }; clock: (s: { clock: THREE.Clock }) => number; flip: number }) {
  const cloth = useCloth(14, 22, 1.2, 2.6)
  const tex = useCanvasTexture(512, 1110, (c, w, h) => {
    c.fillStyle = flip > 0 ? '#5b1d1a' : '#123a3a'; c.fillRect(0, 0, w, h)
    c.strokeStyle = '#e2b07a'; c.lineWidth = 6; c.strokeRect(24, 24, w - 48, h - 48)
    c.fillStyle = '#e2b07a'; c.textAlign = 'center'; c.font = `22px ${FONT.mono}`; c.fillText(e.kind.toUpperCase(), w / 2, 130)
    c.fillStyle = '#f2ebe1'; c.font = `68px ${FONT.display}`
    e.name.split(' ').forEach((wd, i) => c.fillText(wd, w / 2, 320 + i * 86))
    c.font = `italic 30px ${FONT.display}`; c.fillStyle = 'rgba(242,235,225,.75)'; c.fillText((e.tagline || '').split(',')[0], w / 2, 760)
    c.beginPath(); c.moveTo(w / 2 - 60, 900); c.lineTo(w / 2, 960); c.lineTo(w / 2 + 60, 900); c.strokeStyle = '#e2b07a'; c.stroke()
  })
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#ffe2c0') }), [tex])
  const last = useRef(0)
  useFrame((s, dt) => {
    const t = clock(s), d = Math.min(dt, 1 / 30)
    if (t === last.current) return; last.current = t
    for (let k = 0; k < 2; k++) cloth.step(t, d / 2, mix(0.004, cloth.rowH, unfurl.current), 1.6 * flip)
  })
  return (
    <group position={[x, 3.1, -1.2]}>
      <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.03, 0.03, 1.5, 12]} /><meshStandardMaterial color="#c9a77c" metalness={0.8} roughness={0.25} /></mesh>
      <mesh geometry={cloth.geo} material={mat} castShadow />
    </group>
  )
}

export function Oratory({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3)
  const narrow = useNarrow()
  const clock = useClock()
  const sun = useMemo(() => new THREE.Vector3(1, 0.2, 0.4), [])
  const earth = useRef<THREE.Group>(null), cols = useRef<(THREE.Group | null)[]>([]), pods = useRef<(THREE.Group | null)[]>([])
  const cam = useRef<THREE.PerspectiveCamera>(null), key = useRef<THREE.DirectionalLight>(null)
  const unfurl = useRef(0)
  const column = useMemo(() => {
    const prof: THREE.Vector2[] = [[0.0, 0], [0.34, 0], [0.34, 0.12], [0.28, 0.18], [0.24, 0.3], [0.22, 2.8], [0.26, 2.92], [0.34, 3.02], [0.34, 3.12], [0, 3.12]].map(([x, y]) => new THREE.Vector2(x, y))
    const g = new THREE.LatheGeometry(prof, 24)
    const pos = g.attributes.position as THREE.BufferAttribute // flutes
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y > 0.35 && y < 2.75) { const a = Math.atan2(pos.getZ(i), pos.getX(i)), f = 1 - 0.06 * Math.max(0, Math.cos(a * 12)); pos.setX(i, pos.getX(i) * f); pos.setZ(i, pos.getZ(i) * f) } }
    g.computeVertexNormals(); return g
  }, [])
  const marble = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e9e2d6', roughness: 0.38 }), [])
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a2c1c', roughness: 0.45 }), [])
  const brass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c9a77c', metalness: 0.85, roughness: 0.25 }), [])

  useFrame((s) => {
    const v = p.current, t = clock(s)
    // the terminator sweeps as the visitor scrolls; the Earth also turns slowly on its own
    const sa = mix(-2.2, 0.9, ss(0, 0.45, v))
    sun.set(Math.cos(sa), 0.25, Math.sin(sa))
    if (earth.current) { earth.current.rotation.y = t * 0.05 + v * 1.4; earth.current.position.y = mix(1.6, 2.2, ss(0.3, 0.7, v)); earth.current.scale.setScalar(mix(1.1, 0.85, io3(seg(0.25, 0.6, v)))) }
    cols.current.forEach((c, i) => { if (c) { const k = out5(seg(0.3 + i * 0.03, 0.5 + i * 0.03, v)); c.position.y = mix(-3.4, 0, k) } })
    pods.current.forEach((g, i) => { if (g) { const k = io3(seg(0.42, 0.62, v)); g.position.x = (i ? 1 : -1) * mix(4.5, 1.7, k); g.rotation.y = (i ? -1 : 1) * 0.5 } })
    unfurl.current = io3(seg(0.62, 0.86, v))
    if (key.current) { key.current.position.copy(sun).multiplyScalar(8); key.current.color.setHSL(mix(0.08, 0.1, v), 0.6, mix(0.55, 0.7, v)); key.current.intensity = mix(0.6, 2.4, ss(0.1, 0.6, v)) }
    if (cam.current) {
      const k = io3(v), a = mix(0.2, -0.25, k) + Math.sin(t * 0.08) * 0.03, r = mix(narrow ? 9 : 6.6, narrow ? 12 : 9.6, ss(0.2, 0.7, v))
      cam.current.position.set(Math.sin(a) * r, mix(2.1, 2.6, k), Math.cos(a) * r)
      cam.current.lookAt(narrow ? 0 : mix(-0.9, -2.2, ss(0.2, 0.7, v)), mix(1.9, 1.8, k), 0)
    }
  })

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={narrow ? 52 : 36} position={[0, 2, 5]} />
      <ambientLight intensity={0.06} />
      <hemisphereLight args={['#bcd0e0', '#2a1a12', 0.25]} />
      <directionalLight ref={key} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
      <group ref={earth}><Earth sun={sun} /></group>
      {[-1, 1].flatMap((side) => [0, 1].map((j) => ({ side, j }))).map(({ side, j }, i) => (
        <group key={i} ref={(r) => { cols.current[i] = r }} position={[side * (2.6 + j * 1.4), 0, -1.6 - j * 1.2]}>
          <mesh geometry={column} material={marble} castShadow receiveShadow />
        </group>
      ))}
      {ORATORY.map((e, i) => (
        <group key={e.id} ref={(r) => { pods.current[i] = r }} position={[0, 0, 1.0]}>
          <mesh position={[0, 0.6, 0]} material={wood} castShadow><cylinderGeometry args={[0.32, 0.42, 1.2, 6]} /></mesh>
          <mesh position={[0, 1.24, 0.06]} rotation-x={-0.3} material={brass} castShadow><boxGeometry args={[0.75, 0.05, 0.5]} /></mesh>
        </group>
      ))}
      <Banner e={ORATORY[0]} x={-1.6} unfurl={unfurl} clock={clock} flip={1} />
      <Banner e={ORATORY[1]} x={1.6} unfurl={unfurl} clock={clock} flip={-1} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[12, 48]} /><shadowMaterial transparent opacity={0.3} /></mesh>
    </>
  )
}
