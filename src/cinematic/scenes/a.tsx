// Concept A — Bronze & Anatomy. Dark, metallic, sculptural; light travels through the work.
import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { CRT } from './crt'
import { Brain, CameraDrift, Column, Drift, Globe, Heart, Medallion, Pathways, Post, Prop, Rig, branches, studio, useT } from '../three'

const blackStone = () => new THREE.MeshPhysicalMaterial({ color: '#141518', roughness: 0.18, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.08 })

function Plinth({ r = 0.75, h = 0.9, mat }: { r?: number; h?: number; mat?: THREE.Material }) {
  const geo = useMemo(() => new THREE.LatheGeometry([[0, 0], [r * 1.12, 0], [r * 1.12, 0.06], [r * 1.02, 0.1], [r, 0.14], [r, h - 0.1], [r * 1.06, h - 0.06], [r * 1.06, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 96), [r, h])
  const m = useMemo(() => mat ?? blackStone(), [mat])
  return <mesh geometry={geo} material={m} castShadow receiveShadow />
}

function Floor({ color = '#08090c', mirror = 0.6 }: { color?: string; mirror?: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <MeshReflectorMaterial resolution={studio() ? 1024 : 512} mirror={mirror} mixStrength={2.2} blur={[400, 120]} mixBlur={1} roughness={0.85} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.4} color={color} metalness={0.4} />
    </mesh>
  )
}

/** Shifts the composition right on wide screens (room for type on the left), up on tall ones. */
function Frame({ children, wide = [1.25, 0, 0], tall = [0, 0.55, 0], tallScale = 0.82 }: { children: React.ReactNode; wide?: [number, number, number]; tall?: [number, number, number]; tallScale?: number }) {
  const size = useThree((s) => s.size)
  const narrow = size.width / size.height < 0.85
  return <group position={narrow ? tall : wide} scale={narrow ? tallScale : 1}>{children}</group>
}

/** HERO — a bronze brain on black stone, light running through its folds and down into the
 *  floor along neural filaments, the AXON medallion standing behind like a sun. */
export function HeroA() {
  const axons = useMemo(() => branches(11, new THREE.Vector3(0, 0.0, -0.25), 7, 1.1, 0.7, 0.9), [])
  const med = useRef<THREE.Group>(null)
  const t = useT()
  useFrame((s) => { if (med.current) med.current.rotation.y = -0.55 + Math.sin(t(s) * 0.07) * 0.06 })
  return (
    <>
      <color attach="background" args={['#06080b']} />
      <fog attach="fog" args={['#06080b', 7, 16]} />
      <Rig look="night" />
      <ambientLight intensity={0.03} />
      <spotLight position={[-3.4, 5.2, 3.4]} angle={0.4} penumbra={0.9} intensity={110} color="#ffd6a4" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
      <spotLight position={[3.8, 2.2, 1.2]} angle={0.55} penumbra={1} intensity={60} color="#8cc6cf" />
      {/* Grazing light across the medallion so its relief reads. */}
      <spotLight position={[-2.6, 3.4, -1.4]} angle={0.5} penumbra={1} intensity={70} color="#ffcf98" target-position={[1.6, 1.1, -3.1]} />
      <Frame>
        <group position={[0, -1.15, 0]}>
          <Plinth r={0.92} h={0.62} />
          <group position={[0, 1.36, 0]}>
            <Drift turn={0.22} float={0.03} speed={0.1} base={-1.05}>
              <group scale={0.95} rotation-x={0.08}><Brain look="bronze" /></group>
              <group position={[0, -0.42, 0]}><Pathways curves={axons} color="#f4c28a" width={0.004} speed={0.16} opacity={0.75} /></group>
            </Drift>
          </group>
          <group ref={med} position={[1.6, 2.2, -3.1]}>
            <Medallion radius={1.25} look="bronze" />
          </group>
          <ContactShadows position={[0, 0.002, 0]} scale={6} blur={2.6} opacity={0.8} far={2.5} resolution={512} color="#000000" />
          <Floor mirror={0.75} />
        </group>
      </Frame>
      <CameraDrift from={[-0.5, 0.35, 6.0]} to={[0.5, 0.2, 5.6]} target={[0.45, 0.25, 0]} period={46} narrow={{ from: [0, 0.8, 7.6], target: [0, 0.55, 0] }} />
      <Post bloom={0.65} threshold={0.82} vignette={0.6} />
    </>
  )
}

/** QUIZ — a bank of CRTs in a dark study, amber phosphor and controlled light. */
export function QuizA() {
  return (
    <>
      <color attach="background" args={['#0a0908']} />
      <fog attach="fog" args={['#0a0908', 4, 11]} />
      <Rig look="amber" />
      <spotLight position={[2.5, 4, 3]} angle={0.45} penumbra={1} intensity={40} color="#ffcf98" castShadow shadow-mapSize={[1024, 1024]} />
      <spotLight position={[-3, 2.5, -1]} angle={0.6} penumbra={1} intensity={18} color="#79aeb4" />
      <group position={[0, -0.75, 0]}>
        <mesh position={[0, -0.04, 0]} receiveShadow castShadow><boxGeometry args={[4.6, 0.08, 1.8]} /><meshPhysicalMaterial color="#3a2a1d" roughness={0.45} clearcoat={0.6} clearcoatRoughness={0.3} /></mesh>
        <group position={[0, 0.42, 0]} rotation-y={-0.12}><CRT scale={1} /></group>
        <group position={[-1.25, 0.32, -0.25]} rotation-y={0.35}><CRT text="MEDASTRA" sub="JUNIOR QUIZ" scale={0.74} hue="#9fe0c8" shell="#c6bfb0" /></group>
        <group position={[1.32, 0.3, -0.3]} rotation-y={-0.42}><CRT text="THORACIC" sub="SENIOR QUIZ" scale={0.7} hue="#ffcf8a" shell="#2b2a28" /></group>
        <Prop name="seadogs_compass" scale={2.2} position={[0.8, 0, 0.55]} rotation-y={0.6} />
        <Prop name="round_spectacles" scale={2.4} position={[-0.6, 0.05, 0.62]} rotation-y={-0.3} />
        <mesh rotation-x={-Math.PI / 2} position-y={-0.08} receiveShadow><planeGeometry args={[20, 20]} /><meshStandardMaterial color="#0d0c0b" roughness={0.9} /></mesh>
      </group>
      <CameraDrift from={[-0.5, 0.35, 4.4]} to={[0.5, 0.25, 4.1]} target={[0, -0.05, 0]} period={38} narrow={{ from: [0, 0.4, 6.2], target: [0, -0.05, 0] }} />
      <Post bloom={0.9} threshold={0.6} vignette={0.65} />
    </>
  )
}

/** WORKSHOPS — the instruments of the seventeen workshops as a bronze still life. */
export function WorkshopsA() {
  return (
    <>
      <color attach="background" args={['#0a0b0d']} />
      <fog attach="fog" args={['#0a0b0d', 5, 12]} />
      <Rig look="night" />
      <spotLight position={[-2.5, 4.5, 2.5]} angle={0.5} penumbra={1} intensity={60} color="#ffdcb0" castShadow shadow-mapSize={[2048, 2048]} />
      <spotLight position={[3, 2, -2]} angle={0.6} penumbra={1} intensity={30} color="#8fc3cc" />
      <group position={[0, -0.8, 0]}>
        <mesh position-y={0.3} castShadow receiveShadow><boxGeometry args={[3.6, 0.6, 1.6]} /><primitive object={blackStone()} attach="material" /></mesh>
        <group position={[-0.95, 1.08, 0.05]} rotation-y={0.5} scale={0.62}><Brain look="bronze" glow={0.6} /></group>
        <group position={[0.15, 0.6, 0.15]}><Prop name="vintage_microscope" scale={2.3} rotation-y={-0.5} /></group>
        <group position={[1.05, 0.98, 0.0]} scale={0.95} rotation-y={-0.4}><Heart look="bronze" /></group>
        <Prop name="magnifying_glass_01" scale={1.6} position={[0.55, 0.61, 0.6]} rotation={[-Math.PI / 2, 0, 0.9]} />
        <Floor mirror={0.4} />
      </group>
      <CameraDrift from={[0.2, 0.8, 4.6]} to={[0.2, 0.8, 4.6]} target={[0, 0.0, 0]} period={60} />
      <Post bloom={0.5} threshold={0.85} />
    </>
  )
}

/** SHERLOCKED — case notes under a hard lamp, a magnifying glass and long shadows. */
export function SherlockedA() {
  return (
    <>
      <color attach="background" args={['#050505']} />
      <Rig look="amber" />
      <spotLight position={[1.6, 3.2, 0.8]} angle={0.42} penumbra={0.5} intensity={38} color="#ffd3a0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} />
      <group>
        <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[10, 10]} /><meshPhysicalMaterial color="#24170f" roughness={0.55} clearcoat={0.4} /></mesh>
        <Prop name="office_notepads" scale={1.25} position={[0, 0.001, 0]} rotation-y={0.25} />
        <Prop name="postcard_set_01" scale={1.1} position={[-0.6, 0.02, 0.15]} rotation={[-Math.PI / 2, 0, -0.5]} />
        <Prop name="magnifying_glass_01" scale={2.4} position={[0.25, 0.05, 0.25]} rotation={[-Math.PI / 2 + 0.25, 0, -0.7]} />
        <Prop name="round_spectacles" scale={2.2} position={[-0.45, 0.03, -0.35]} rotation-y={0.9} />
        <Prop name="vintage_oil_lamp" scale={1.3} position={[0.95, 0, -0.55]} />
      </group>
      <CameraDrift from={[0.1, 2.1, 1.7]} to={[0.1, 2.1, 1.7]} target={[0, 0, -0.05]} period={60} />
      <Post bloom={0.4} threshold={0.9} vignette={0.75} />
    </>
  )
}

/** SCIENTIFIC — glassware, a microscope and the research bench in cream and bronze light. */
export function ScientificA() {
  return (
    <>
      <color attach="background" args={['#0b0c0e']} />
      <Rig look="night" />
      <spotLight position={[-2, 4, 2.5]} angle={0.5} penumbra={1} intensity={45} color="#ffe2bd" castShadow shadow-mapSize={[2048, 2048]} />
      <spotLight position={[2.5, 1.5, -2]} angle={0.7} penumbra={1} intensity={25} color="#8ccbd2" />
      <group position={[0, -0.5, 0]}>
        <mesh position-y={-0.03} receiveShadow castShadow><boxGeometry args={[3, 0.06, 1.4]} /><meshPhysicalMaterial color="#d8cbb4" roughness={0.6} /></mesh>
        <Prop name="chemistry_set" scale={1.5} position={[-0.25, 0, -0.1]} />
        <Prop name="vintage_microscope" scale={2.0} position={[0.95, 0, 0.1]} rotation-y={-0.8} />
        <Prop name="office_notepads" scale={0.8} position={[0.1, 0.0, 0.5]} rotation-y={-0.2} />
        <mesh rotation-x={-Math.PI / 2} position-y={-0.06} receiveShadow><planeGeometry args={[20, 20]} /><meshStandardMaterial color="#0b0c0e" roughness={0.9} /></mesh>
      </group>
      <CameraDrift from={[0.2, 0.6, 3.4]} to={[0.2, 0.6, 3.4]} target={[0.1, -0.05, 0]} period={60} />
      <Post bloom={0.5} threshold={0.85} />
    </>
  )
}

/** CONFERENCE — a raked auditorium in section: curved tiers, a lectern, light from above. */
export function ConferenceA({ look = 'night' as 'night' | 'day' }) {
  const seats = useMemo(() => {
    const g = new THREE.BoxGeometry(0.34, 0.36, 0.34)
    const m: THREE.Matrix4[] = []
    for (let row = 0; row < 9; row++) {
      const R = 3 + row * 0.62, n = Math.floor(R * 3.2)
      for (let i = 0; i < n; i++) {
        const a = -0.75 + (i / (n - 1)) * 1.5
        const o = new THREE.Object3D(); o.position.set(Math.sin(a) * R, row * 0.26 + 0.18, -Math.cos(a) * R + 3); o.rotation.y = -a; o.updateMatrix(); m.push(o.matrix.clone())
      }
    }
    return { g, m }
  }, [])
  const tiers = useMemo(() => Array.from({ length: 9 }, (_, row) => {
    const R = 3 + row * 0.62
    const s = new THREE.Shape(); s.absarc(0, 0, R + 0.62 - 0.3, -0.85 - Math.PI / 2, 0.85 - Math.PI / 2, false); s.absarc(0, 0, R - 0.3, 0.85 - Math.PI / 2, -0.85 - Math.PI / 2, true)
    const g = new THREE.ExtrudeGeometry(s, { depth: row * 0.26 + 0.02, bevelEnabled: false, curveSegments: 64 }); g.rotateX(-Math.PI / 2); g.translate(0, 0, 3); return g
  }), [])
  const inst = useRef<THREE.InstancedMesh>(null)
  useMemo(() => { setTimeout(() => { if (inst.current) { seats.m.forEach((m, i) => inst.current!.setMatrixAt(i, m)); inst.current.instanceMatrix.needsUpdate = true } }, 0) }, [seats])
  const day = look === 'day'
  const wood = new THREE.MeshPhysicalMaterial({ color: day ? '#e8e1d4' : '#2a1d14', roughness: 0.55, clearcoat: day ? 0 : 0.4 })
  const seat = new THREE.MeshPhysicalMaterial({ color: day ? '#c9b89c' : '#5b2f22', roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color(day ? '#fff' : '#d08a6a') })
  return (
    <>
      <color attach="background" args={[day ? '#ebe5da' : '#060608']} />
      <fog attach="fog" args={[day ? '#ebe5da' : '#060608', 8, 22]} />
      <Rig look={day ? 'day' : 'night'} />
      <spotLight position={[0, 9, 4]} angle={0.5} penumbra={1} intensity={day ? 60 : 120} color={day ? '#fffaf0' : '#ffd9a8'} castShadow shadow-mapSize={[2048, 2048]} />
      <spotLight position={[0, 4, 6]} angle={0.15} penumbra={0.6} intensity={day ? 30 : 90} color="#fff1dc" target-position={[0, 0.8, 0]} />
      {day && <directionalLight position={[-6, 8, 2]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} />}
      <group position={[0, -1.2, -1]}>
        {tiers.map((g, i) => <mesh key={i} geometry={g} material={wood} castShadow receiveShadow />)}
        <instancedMesh ref={inst} args={[seats.g, seat, seats.m.length]} castShadow receiveShadow />
        <mesh position={[0, 0.5, 0.2]} castShadow receiveShadow><boxGeometry args={[0.6, 1.0, 0.45]} /><meshPhysicalMaterial color={day ? '#d9cbb3' : '#6b4a2c'} roughness={0.4} metalness={day ? 0 : 0.6} /></mesh>
        <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[40, 40]} /><meshStandardMaterial color={day ? '#e6dfd2' : '#0b0a0a'} roughness={0.7} /></mesh>
        {[-3.2, 3.2].map((x) => <group key={x} position={[x, 0, -0.6]}><Column h={3.6} r={0.22} mat={wood} /></group>)}
      </group>
      <CameraDrift from={[-0.6, 1.9, 9]} to={[0.6, 1.7, 8.6]} target={[0, 0.2, 0]} period={50} />
      <Post bloom={day ? 0.2 : 0.6} threshold={0.85} vignette={day ? 0.3 : 0.6} />
    </>
  )
}

/** ORATORY — a brass globe between columns, a podium in raking light. */
export function OratoryA({ look = 'night' as 'night' | 'day' }) {
  const day = look === 'day'
  const stone = useMemo(() => new THREE.MeshPhysicalMaterial({ color: day ? '#efe8dc' : '#2a2724', roughness: day ? 0.6 : 0.4, clearcoat: day ? 0 : 0.3 }), [day])
  return (
    <>
      <color attach="background" args={[day ? '#ece6dc' : '#07080a']} />
      <fog attach="fog" args={[day ? '#ece6dc' : '#07080a', 5, 14]} />
      <Rig look={day ? 'day' : 'night'} />
      <directionalLight position={[-4, 6, 3]} intensity={day ? 3 : 0.4} color={day ? '#fff4e2' : '#ffd8a8'} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
      {!day && <spotLight position={[-1.5, 4, 2.5]} angle={0.45} penumbra={1} intensity={70} color="#ffd6a2" castShadow shadow-mapSize={[2048, 2048]} />}
      <spotLight position={[3, 2, -2]} angle={0.6} penumbra={1} intensity={day ? 5 : 30} color="#8ccbd2" />
      <group position={[0, -1.4, 0]}>
        {[-2.1, -1.0, 1.0, 2.1].map((x, i) => <group key={x} position={[x, 0, -1.6 - (i % 2) * 0.3]}><Column h={3.4} r={0.24} mat={stone} /></group>)}
        <mesh position={[0, 4.15, -1.75]} castShadow receiveShadow material={stone}><boxGeometry args={[5.4, 0.35, 0.9]} /></mesh>
        <group position={[-0.35, 1.45, 0]} scale={0.95}><Globe look={day ? 'ivory' : 'brass'} /></group>
        <mesh position={[1.1, 0.55, 0.4]} castShadow receiveShadow material={stone}><boxGeometry args={[0.7, 1.1, 0.5]} /></mesh>
        <mesh position={[1.1, 1.13, 0.37]} rotation-x={-0.35} castShadow receiveShadow><boxGeometry args={[0.8, 0.05, 0.55]} /><meshPhysicalMaterial color={day ? '#c9b48e' : '#6b4a2c'} metalness={day ? 0 : 0.5} roughness={0.35} /></mesh>
        <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial color={day ? '#e5ddcf' : '#0a0a0b'} roughness={0.6} /></mesh>
      </group>
      <CameraDrift from={[-0.4, 0.5, 5.6]} to={[0.4, 0.4, 5.4]} target={[0, 0.2, 0]} period={48} />
      <Post bloom={day ? 0.15 : 0.5} threshold={0.88} vignette={day ? 0.3 : 0.6} />
    </>
  )
}
