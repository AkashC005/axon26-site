import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useAxon } from '../store'

// A draggable diplomatic globe for the MUN chamber: graticule lines, a brass meridian ring,
// and two markers for the two committees named in the brochure.
function World() {
  const g = useRef<THREE.Group>(null)
  const lines = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let lat = -75; lat <= 75; lat += 15) {
      const r = Math.cos(THREE.MathUtils.degToRad(lat)), y = Math.sin(THREE.MathUtils.degToRad(lat))
      for (let i = 0; i < 96; i++) { const a0 = (i / 96) * Math.PI * 2, a1 = ((i + 1) / 96) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a0) * r, y, Math.sin(a0) * r), new THREE.Vector3(Math.cos(a1) * r, y, Math.sin(a1) * r)) }
    }
    for (let lon = 0; lon < 180; lon += 15) {
      for (let i = 0; i < 96; i++) {
        const t0 = (i / 96) * Math.PI * 2, t1 = ((i + 1) / 96) * Math.PI * 2, a = THREE.MathUtils.degToRad(lon)
        pts.push(new THREE.Vector3(Math.cos(t0) * Math.cos(a), Math.sin(t0), Math.cos(t0) * Math.sin(a)), new THREE.Vector3(Math.cos(t1) * Math.cos(a), Math.sin(t1), Math.cos(t1) * Math.sin(a)))
      }
    }
    return new THREE.BufferGeometry().setFromPoints(pts)
  }, [])
  const marker = (lat: number, lon: number) => {
    const la = THREE.MathUtils.degToRad(lat), lo = THREE.MathUtils.degToRad(lon)
    return new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)).multiplyScalar(1.01)
  }
  useFrame((_, dt) => { if (g.current && !useAxon.getState().reducedMotion) g.current.rotation.y += dt * 0.08 })
  return (
    <group ref={g}>
      <mesh>
        <sphereGeometry args={[0.99, 64, 48]} />
        <meshStandardMaterial color="#1c2a4a" roughness={0.8} metalness={0.1} />
      </mesh>
      <lineSegments geometry={lines}>
        <lineBasicMaterial color="#e9dcc0" transparent opacity={0.28} />
      </lineSegments>
      {/* New York (UNSC) and Vienna (UNODC) */}
      <mesh position={marker(40.7, -74)}><sphereGeometry args={[0.035, 16, 16]} /><meshBasicMaterial color="#f0b45e" /></mesh>
      <mesh position={marker(48.2, 16.4)}><sphereGeometry args={[0.035, 16, 16]} /><meshBasicMaterial color="#7aa6a0" /></mesh>
      <mesh rotation={[0, 0, 0.41]}>
        <torusGeometry args={[1.12, 0.018, 12, 160]} />
        <meshStandardMaterial color="#b48b57" metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  )
}

export default function Globe() {
  const q = useAxon((s) => s.quality)
  return (
    <div className="globe" role="img" aria-label="A globe you can drag to turn. Gold marks New York, home of the UN Security Council; green marks Vienna, home of UNODC.">
      <Canvas dpr={q === 'light' ? 1 : [1, 1.75]} camera={{ position: [0, 0, 3.4], fov: 40 }} gl={{ alpha: true }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 2, 3]} intensity={1.6} color="#ffe8c4" />
        <World />
        <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={0.7} />
      </Canvas>
    </div>
  )
}
