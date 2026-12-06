// Schedule — a desk calendar that turns its pages as the timetable passes from one day to the next.
// The date numbers stand off each page in relief. `prog` here is the day being read: 0, 1 or 2
// (continuous in between), worked out from the timetable's position on screen.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera, Text3D, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { DAYS } from '../../data/axon'
import { useClock, useNarrow, type Prog } from '../../xp/kit'
import { XA } from '../../xp/kit'
import { FONT, io3, seg, useCanvasTexture } from '../util3d'

const PW = 1.7, PH = 1.95

function Page({ i, map }: { i: number; map: THREE.Texture }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map, roughness: 0.8, side: THREE.DoubleSide }), [map])
  const num = useMemo(() => new THREE.MeshPhysicalMaterial({ color: i === 0 ? '#7d4a22' : i === 1 ? '#93401f' : '#1a140f', roughness: 0.35, clearcoat: 0.6 }), [i])
  const d = DAYS[i].date.split(' ')[1]
  return (
    <group>
      <mesh position={[0, -PH / 2, 0]} material={mat} castShadow receiveShadow><planeGeometry args={[PW, PH]} /></mesh>
      <Text3D font={`${XA}bodoni.typeface.json`} size={0.82} height={0.07} curveSegments={10} bevelEnabled bevelSize={0.008} bevelThickness={0.01} position={[-0.47, -1.48, 0.002]} material={num} castShadow>{d}</Text3D>
    </group>
  )
}

export function Calendar({ prog }: { prog: Prog }) {
  const narrow = useNarrow()
  const clock = useClock()
  const maps = [0, 1, 2].map((i) => useCanvasTexture(680, 780, (c, w, h) => { // eslint-disable-line react-hooks/rules-of-hooks
    c.fillStyle = '#fbf7f0'; c.fillRect(0, 0, w, h)
    c.fillStyle = '#93401f'; c.fillRect(0, 0, w, 120)
    c.fillStyle = '#fbf1e4'; c.font = `500 30px ${FONT.body}`; c.textAlign = 'center'; c.fillText('MAY 2026', w / 2, 76)
    c.fillStyle = '#5e5246'; c.font = `26px ${FONT.mono}`; c.fillText(`DAY ${i + 1} · ${DAYS[i].label.toUpperCase()}`, w / 2, 190)
    c.fillStyle = 'rgba(26,20,15,.5)'; c.font = `italic 30px ${FONT.display}`; c.fillText('AXON ’26', w / 2, h - 60)
    for (let k = 0; k < 9; k++) { c.fillStyle = '#d9cfc2'; c.beginPath(); c.arc(70 + k * 67, 18, 9, 0, Math.PI * 2); c.fill() }
  }, [i]))
  const pages = useRef<(THREE.Group | null)[]>([]), root = useRef<THREE.Group>(null)
  const shown = useRef(0)

  useFrame((s, dt) => {
    const t = clock(s)
    shown.current = THREE.MathUtils.damp(shown.current, prog.current, 4, Math.min(dt, 0.05))
    const ks = [0, 1, 2].map((i) => (i < 2 ? io3(seg(i + 0.72, i + 1.02, shown.current)) : 0))
    const top = ks.findIndex((k) => k < 0.97)
    // only the page on top and the one it uncovers are drawn, so raised numbers never show through
    pages.current.forEach((g, i) => { if (g) { g.rotation.x = -ks[i] * Math.PI * 0.94; g.position.z = 0.004 * (2 - i); g.visible = i === top || (i === top + 1 && ks[top] > 0.01) } })
    if (root.current) { root.current.rotation.y = -0.38 + Math.sin(t * 0.25) * 0.04; root.current.rotation.x = 0.08 + Math.sin(t * 0.2) * 0.015 }
  })

  return (
    <>
      <PerspectiveCamera makeDefault fov={narrow ? 38 : 30} position={[0, 0.2, narrow ? 6.2 : 5.4]} />
      <Environment resolution={64} frames={1}><Lightformer form="rect" intensity={2} color="#fff3e2" position={[2, 3, 4]} scale={[5, 3, 1]} /></Environment>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <group ref={root} position={[0, 0.9, 0]}>
        {/* stand */}
        <mesh position={[0, -1.08, -0.42]} rotation-x={0.22} castShadow receiveShadow><boxGeometry args={[PW + 0.1, PH + 0.25, 0.04]} /><meshStandardMaterial color="#2a1a12" roughness={0.6} /></mesh>
        {/* rings */}
        {Array.from({ length: 9 }, (_, k) => <mesh key={k} position={[-0.74 + k * 0.185, 0.02, -0.02]} rotation-y={Math.PI / 2}><torusGeometry args={[0.07, 0.01, 8, 20]} /><meshStandardMaterial color="#c9a77c" metalness={0.9} roughness={0.25} /></mesh>)}
        {[2, 1, 0].map((i) => <group key={i} ref={(r) => { pages.current[i] = r }}><Page i={i} map={maps[i]} /></group>)}
      </group>
    </>
  )
}
