import { Canvas, useFrame, useLoader } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useAxon } from '../store'

// The brochure's Concourse (p9) is a radial wheel of eight sections. Here it is a physical
// dial of eight extruded segments; the chosen segment rises and the dial turns to face you.

export type Seg = { id: string; title: string; color: string }

function segmentShape(a0: number, a1: number, r0: number, r1: number) {
  const s = new THREE.Shape()
  const steps = 24
  for (let i = 0; i <= steps; i++) { const a = a0 + (a1 - a0) * (i / steps); const x = Math.cos(a) * r1, y = Math.sin(a) * r1; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y) }
  for (let i = steps; i >= 0; i--) { const a = a0 + (a1 - a0) * (i / steps); s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0) }
  return s
}

function Hub() {
  const tex = useLoader(THREE.TextureLoader, 'assets/medallion.png')
  tex.colorSpace = THREE.SRGBColorSpace; tex.center.set(0.5, 0.5); tex.rotation = Math.PI / 2
  const mats = useMemo(() => [
    new THREE.MeshStandardMaterial({ color: '#7d5f37', metalness: 0.8, roughness: 0.4 }),
    new THREE.MeshStandardMaterial({ map: tex, metalness: 0.3, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: '#2a2016' }),
  ], [tex])
  const ref = useRef<THREE.Mesh>(null)
  // the hub stays upright while the dial turns around it
  useFrame(() => { const p = ref.current?.parent; if (ref.current && p) ref.current.rotation.y = p.rotation.z })
  return <mesh ref={ref} position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]} material={mats}><cylinderGeometry args={[0.5, 0.5, 0.12, 96]} /></mesh>
}

function Dial({ segs, active, onPick, onHover }: { segs: Seg[]; active: number; onPick: (i: number) => void; onHover: (i: number) => void }) {
  const g = useRef<THREE.Group>(null)
  const meshes = useRef<(THREE.Mesh | null)[]>([])
  const n = segs.length
  const gap = 0.035
  const geos = useMemo(() => segs.map((_, i) => {
    const a0 = (i / n) * Math.PI * 2 + gap, a1 = ((i + 1) / n) * Math.PI * 2 - gap
    const geo = new THREE.ExtrudeGeometry(segmentShape(a0, a1, 0.55, 1.45), { depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 })
    return geo
  }), [segs, n])
  const mats = useMemo(() => segs.map((s) => new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.55, metalness: 0.15 })), [segs])
  useFrame((_, dt) => {
    const reduced = useAxon.getState().reducedMotion
    if (g.current) {
      const target = -((active + 0.5) / n) * Math.PI * 2 + Math.PI / 2
      let cur = g.current.rotation.z
      const d = Math.atan2(Math.sin(target - cur), Math.cos(target - cur))
      cur += reduced ? d : d * Math.min(1, dt * 5)
      g.current.rotation.z = cur
    }
    meshes.current.forEach((m, i) => { if (m) m.position.z = THREE.MathUtils.damp(m.position.z, i === active ? 0.16 : 0, 8, dt) })
  })
  return (
    <group rotation={[-0.55, 0, 0]}>
      <group ref={g}>
        {geos.map((geo, i) => (
          <mesh key={i} ref={(el) => { meshes.current[i] = el }} geometry={geo} material={mats[i]}
            onPointerOver={(e) => { e.stopPropagation(); onHover(i); document.body.style.cursor = 'pointer' }}
            onPointerOut={() => { document.body.style.cursor = '' }}
            onClick={(e) => { e.stopPropagation(); onPick(i) }} />
        ))}
        <Hub />
      </group>
    </group>
  )
}

export default function Concourse3D({ segs, active, onPick, onHover }: { segs: Seg[]; active: number; onPick: (i: number) => void; onHover: (i: number) => void }) {
  const q = useAxon((s) => s.quality)
  const [ready, setReady] = useState(false)
  return (
    <div className={`concourse-canvas ${ready ? 'is-ready' : ''}`} aria-hidden="true">
      <Canvas dpr={q === 'light' ? 1 : [1, 1.75]} camera={{ position: [0, -0.3, 5.4], fov: 36 }} onCreated={() => setReady(true)} shadows={q === 'cinematic'}>
        <ambientLight intensity={0.5} />
        <spotLight position={[2, 3, 4]} angle={0.5} penumbra={0.8} intensity={30} color="#ffe2b8" />
        <pointLight position={[-3, -1, 2]} intensity={6} color="#7aa6a0" />
        <Dial segs={segs} active={active} onPick={onPick} onHover={onHover} />
      </Canvas>
    </div>
  )
}
