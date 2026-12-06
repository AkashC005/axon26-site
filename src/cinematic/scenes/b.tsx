// Concept B — The White Exhibition. Ivory architecture, porcelain anatomy, daylight that moves.
import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { Brain, CameraDrift, Drift, Heart, Medallion, Post, Prop, Rig, studio, useT } from '../three'
import { CRT } from './crt'

const plaster = () => new THREE.MeshStandardMaterial({ color: '#e8dfd1', roughness: 0.92 })
const stone = () => new THREE.MeshPhysicalMaterial({ color: '#ebe4d8', roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.5 })

/** A wall pierced by tall arched windows, extruded so the reveals cast real shadows. */
function ArchWall({ w = 16, h = 7, n = 4, archW = 1.5, archH = 4.6, sill = 0.6, depth = 0.5 }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0)
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + (w / n) * (i + 0.5), r = archW / 2, p = new THREE.Path()
      p.moveTo(cx - r, sill); p.lineTo(cx + r, sill); p.lineTo(cx + r, sill + archH - r); p.absarc(cx, sill + archH - r, r, 0, Math.PI, false); p.lineTo(cx - r, sill)
      s.holes.push(p)
    }
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 32 })
  }, [w, h, n, archW, archH, sill, depth])
  const m = useMemo(plaster, [])
  return <mesh geometry={geo} material={m} castShadow receiveShadow />
}

function Plinth({ w = 0.8, h = 1.1, d = 0.8 }) {
  const m = useMemo(stone, [])
  return (
    <group>
      <mesh material={m} position-y={h / 2} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
      <mesh material={m} position-y={0.03} castShadow receiveShadow><boxGeometry args={[w + 0.08, 0.06, d + 0.08]} /></mesh>
      <mesh material={m} position-y={h + 0.02} castShadow receiveShadow><boxGeometry args={[w + 0.06, 0.04, d + 0.06]} /></mesh>
    </group>
  )
}

/** Sunlight that slowly travels, so the arch shadows creep across the floor. */
function Sun({ base = [-5, 6.5, -7] as [number, number, number], swing = 1.2, intensity = 4.2 }) {
  const l = useRef<THREE.DirectionalLight>(null)
  const t = useT()
  useFrame((s) => {
    if (!l.current) return
    const k = Math.sin(t(s) * 0.035)
    l.current.position.set(base[0] + k * swing * 2, base[1], base[2] + k * swing)
  })
  return (
    <directionalLight ref={l} position={base} intensity={intensity} color="#fff1dc" castShadow
      shadow-mapSize={[studio() ? 4096 : 2048, studio() ? 4096 : 2048]} shadow-bias={-0.0002} shadow-normalBias={0.02}
      shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-camera-far={30} />
  )
}

function Hanging({ y = 3.6, children, len = 2.4 }: { y?: number; children: React.ReactNode; len?: number }) {
  return (
    <group position-y={y}>
      <mesh position-y={len / 2}><cylinderGeometry args={[0.003, 0.003, len, 6]} /><meshStandardMaterial color="#8b857b" /></mesh>
      {children}
    </group>
  )
}

function Frame({ children }: { children: React.ReactNode }) {
  const size = useThree((s) => s.size)
  const narrow = size.width / size.height < 0.85
  return <group position={narrow ? [-0.55, 0.5, 0] : [1.4, 0, 0]} scale={narrow ? 0.8 : 1}>{children}</group>
}

/** Soft light shafts falling through the arches (additive, depth-tested, very faint). */
function Shafts({ xs, from, dir, len = 9, w = 1.3 }: { xs: number[]; from: [number, number]; dir: THREE.Vector3; len?: number; w?: number }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime;
      void main(){ float a = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(0.0, 0.15, vUv.y) * (1.0 - vUv.y);
        float dust = 0.85 + 0.15 * sin(vUv.y * 40.0 + uTime * 0.3 + vUv.x * 9.0);
        gl_FragColor = vec4(vec3(1.0, 0.95, 0.86) * a * 0.09 * dust, 1.0); }`,
  }), [])
  const t = useT()
  useFrame((s) => { mat.uniforms.uTime.value = t(s) })
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize()), [dir])
  return <>{xs.map((x) => (
    <group key={x} position={[x, from[0], from[1]]} quaternion={q}>
      <mesh material={mat} position-y={-len / 2}><planeGeometry args={[w, len]} /></mesh>
    </group>
  ))}</>
}

/** A glass bell jar on a turned base. */
function BellJar({ r = 0.36, h = 0.8 }) {
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, thickness: 0.05, roughness: 0.03, ior: 1.5, clearcoat: 1, transparent: true }), [])
  const wood = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#b08a5e', roughness: 0.4, clearcoat: 0.6 }), [])
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = []
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI / 2; pts.push(new THREE.Vector2(r * Math.cos(a), h - r + r * Math.sin(a))) }
    pts.reverse(); pts.push(new THREE.Vector2(r, 0))
    return new THREE.LatheGeometry(pts.reverse(), 64)
  }, [r, h])
  return (
    <group>
      <mesh material={wood} position-y={0.03} castShadow receiveShadow><cylinderGeometry args={[r + 0.06, r + 0.09, 0.06, 64]} /></mesh>
      <mesh geometry={geo} material={glass} position-y={0.06} />
      <mesh material={glass} position-y={h + 0.09}><sphereGeometry args={[0.035, 16, 16]} /></mesh>
    </group>
  )
}

/** HERO — an ivory gallery at mid-morning: arched windows onto a pale sky, sun raking through
 *  them across the floor, a porcelain brain suspended in the light, a glass heart under a bell
 *  jar, a marble bust, and the medallion set into the wall in champagne gold. */
export function HeroB() {
  const floor = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#dcd0bc', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25 }), [])
  const sky = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vUv; void main(){ vec3 a = vec3(0.98,0.95,0.9), b = vec3(0.78,0.86,0.92); gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 0.9, vUv.y)) * 1.25, 1.0); }',
    fog: false,
  }), [])
  const sunDir = useMemo(() => new THREE.Vector3(0.55, -0.62, 0.95), [])
  return (
    <>
      <color attach="background" args={['#e6dccb']} />
      <fog attach="fog" args={['#e6dccb', 12, 28]} />
      <Rig look="day" intensity={0.55} />
      <hemisphereLight args={['#fff6ea', '#b8a68c', 0.12]} />
      <Sun base={[-6.5, 7.2, -10]} swing={1.0} intensity={11} />
      <Frame>
        <group position={[0, -1.6, 0]}>
          <mesh position={[0, 3.5, -7]} material={sky}><planeGeometry args={[40, 14]} /></mesh>
          <group position={[0, 0, -3.2]}><ArchWall /></group>
          <Shafts xs={[-6, -2, 2, 6]} from={[3.2, -3.0]} dir={sunDir} len={8} w={1.25} />
          <mesh rotation-x={-Math.PI / 2} material={floor} receiveShadow><planeGeometry args={[40, 40]} /></mesh>
          <mesh position={[-8, 3.5, 2]} rotation-y={Math.PI / 2} receiveShadow material={plaster()}><planeGeometry args={[14, 7]} /></mesh>
          <Hanging y={2.35} len={3.2}>
            <group position={[0, 0, 0]}><Drift turn={0.5} float={0.015} speed={0.06} base={-1.1}><group scale={0.62}><Brain look="porcelain" /></group></Drift></group>
          </Hanging>
          <group position={[0.9, 0, 0.5]}>
            <Plinth w={0.82} h={1.0} d={0.82} />
            <group position-y={1.02}>
              <BellJar />
              <group position-y={0.36} scale={0.5}><Drift turn={Math.PI} float={0} speed={0.05}><Heart look="porcelain" /></Drift></group>
            </group>
          </group>
          <group position={[-1.25, 0, 0.9]}>
            <Plinth w={0.55} h={1.15} d={0.55} />
            <Prop name="marble_bust_01" scale={1.6} position={[0, 1.17, 0]} rotation-y={0.75} />
          </group>
          <group position={[2.35, 2.5, -2.68]}><Medallion radius={0.6} look="gold" segments={256} /></group>
          <ContactShadows position={[0, 0.003, 0]} scale={10} blur={2.2} opacity={0.4} far={2} resolution={512} color="#5b4a36" />
        </group>
      </Frame>
      <CameraDrift from={[-0.8, 0.45, 7.6]} to={[0.4, 0.35, 7.2]} target={[0.6, 0.15, 0]} period={52} narrow={{ from: [0, 0.5, 10.6], target: [0, -0.35, 0] }} />
      <Post bloom={0.18} threshold={0.95} vignette={0.3} ao aoColor="#4a3c2c" />
    </>
  )
}

/** WORKSHOPS — the bench by the window: porcelain heart and brain, a microscope, glassware. */
export function WorkshopsB() {
  return (
    <>
      <color attach="background" args={['#efe9df']} />
      <Rig look="day" />
      <hemisphereLight args={['#fffaf2', '#d8ccb9', 0.8]} />
      <Sun base={[-4, 5, 3]} swing={0.6} intensity={3.4} />
      <group position={[0, -0.7, 0]}>
        <mesh position-y={-0.04} receiveShadow castShadow><boxGeometry args={[4, 0.08, 1.7]} /><meshPhysicalMaterial color="#f4efe7" roughness={0.45} clearcoat={0.3} /></mesh>
        <group position={[-1.05, 0.38, 0.05]} rotation-y={0.6} scale={0.5}><Brain look="porcelain" /></group>
        <Prop name="vintage_microscope" scale={2.2} position={[0.05, 0, -0.05]} rotation-y={-0.4} tint={(m) => { m.color.lerp(new THREE.Color('#ffffff'), 0.2) }} />
        <group position={[1.0, 0.42, 0.1]} scale={0.9}><Heart look="glass" /></group>
        <Prop name="magnifying_glass_01" scale={1.5} position={[0.55, 0.012, 0.55]} rotation={[-Math.PI / 2, 0, 0.6]} />
        <mesh rotation-x={-Math.PI / 2} position-y={-0.08} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#e9e2d6" roughness={0.9} /></mesh>
      </group>
      <CameraDrift from={[-0.3, 0.75, 4.2]} to={[0.3, 0.7, 4.0]} target={[0, -0.05, 0]} period={44} narrow={{ from: [0, 0.9, 6.0], target: [0, -0.05, 0] }} />
      <Post bloom={0.1} threshold={0.97} vignette={0.25} aoColor="#5a4b3a" />
    </>
  )
}

/** QUIZ — cream CRTs on white plinths, daylight and soft shadow. */
export function QuizB() {
  return (
    <>
      <color attach="background" args={['#efe9df']} />
      <Rig look="day" />
      <hemisphereLight args={['#fffaf2', '#d8ccb9', 0.8]} />
      <Sun base={[-4, 6, 4]} swing={0} intensity={3.2} />
      <group position={[0, -1.2, 0]}>
        {([[-1.3, 0.9, 0.3, 0.75, 'MEDASTRA', 'JUNIOR QUIZ'], [0, 1.15, -0.1, 1, 'QUIZARDRY', 'AXON ’26'], [1.3, 0.8, 0.25, 0.7, 'THORACIC', 'SENIOR QUIZ']] as const).map(([x, h, r, s, t1, t2]) => (
          <group key={x} position={[x, 0, x === 0 ? -0.2 : 0.1]}>
            <Plinth w={0.95 * s + 0.15} h={h} d={0.95 * s + 0.15} />
            <group position-y={h + 0.42 * s + 0.01} rotation-y={-r * Math.sign(x || 0.01)}><CRT scale={s} text={t1} sub={t2} hue="#2f6f6a" shell="#efe8da" day /></group>
          </group>
        ))}
        <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[30, 30]} /><meshPhysicalMaterial color="#ebe4d8" roughness={0.4} clearcoat={0.4} /></mesh>
        <group position={[0, 0, -2.4]}><ArchWall w={12} n={3} /></group>
      </group>
      <CameraDrift from={[0, 0.6, 5.6]} to={[0, 0.6, 5.6]} target={[0, 0.1, 0]} period={60} />
      <Post bloom={0.1} threshold={0.97} vignette={0.25} aoColor="#5a4b3a" />
    </>
  )
}

/** SHERLOCKED — case papers on a white table, the window's shadow falling across them. */
export function SherlockedB() {
  return (
    <>
      <color attach="background" args={['#ece5da']} />
      <Rig look="day" />
      <hemisphereLight args={['#fffaf2', '#cfc2ae', 0.6]} />
      <Sun base={[2.5, 4, -1.5]} swing={0} intensity={4} />
      <group position={[-0.5, 2.4, -0.6]}>
        {/* Window mullions above the table throw a cross-shaped shadow. */}
        <mesh castShadow><boxGeometry args={[0.06, 0.02, 2.4]} /><meshStandardMaterial color="#fff" /></mesh>
        <mesh castShadow><boxGeometry args={[2.4, 0.02, 0.06]} /><meshStandardMaterial color="#fff" /></mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#f2ece2" roughness={0.85} /></mesh>
      <Prop name="office_notepads" scale={1.2} rotation-y={0.25} />
      <Prop name="postcard_set_01" scale={1.1} position={[-0.6, 0.02, 0.15]} rotation={[-Math.PI / 2, 0, -0.5]} />
      <Prop name="magnifying_glass_01" scale={2.4} position={[0.25, 0.05, 0.25]} rotation={[-Math.PI / 2 + 0.25, 0, -0.7]} />
      <Prop name="round_spectacles" scale={2.2} position={[-0.45, 0.03, -0.35]} rotation-y={0.9} />
      <Prop name="seadogs_compass" scale={2.0} position={[0.75, 0, -0.35]} />
      <CameraDrift from={[0.1, 2.1, 1.7]} to={[0.1, 2.1, 1.7]} target={[0, 0, -0.05]} period={60} />
      <Post bloom={0.05} threshold={0.98} vignette={0.25} aoColor="#5a4b3a" />
    </>
  )
}

/** SCIENTIFIC — glassware and a microscope on a white bench, cool daylight. */
export function ScientificB() {
  return (
    <>
      <color attach="background" args={['#ebe7e0']} />
      <Rig look="day" />
      <hemisphereLight args={['#f6f9fb', '#d8ccb9', 0.8]} />
      <Sun base={[-3, 5, 3]} swing={0} intensity={3.2} />
      <group position={[0, -0.5, 0]}>
        <mesh position-y={-0.03} receiveShadow castShadow><boxGeometry args={[3, 0.06, 1.4]} /><meshPhysicalMaterial color="#f6f2ec" roughness={0.4} clearcoat={0.4} /></mesh>
        <Prop name="chemistry_set" scale={1.5} position={[-0.25, 0, -0.1]} />
        <Prop name="vintage_microscope" scale={2.0} position={[0.95, 0, 0.1]} rotation-y={-0.8} />
        <Prop name="office_notepads" scale={0.8} position={[0.1, 0.0, 0.5]} rotation-y={-0.2} />
        <mesh rotation-x={-Math.PI / 2} position-y={-0.06} receiveShadow><planeGeometry args={[20, 20]} /><meshStandardMaterial color="#e6e0d6" roughness={0.9} /></mesh>
      </group>
      <CameraDrift from={[0.2, 0.6, 3.4]} to={[0.2, 0.6, 3.4]} target={[0.1, -0.05, 0]} period={60} />
      <Post bloom={0.05} threshold={0.98} vignette={0.2} aoColor="#5a4b3a" />
    </>
  )
}
