// Development-only still studio: renders one composition at its framing size with every
// quality feature on, then flags window.__done so a headless browser can capture it.
import { Suspense } from 'react'
import { useParams } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { SCENES } from './scenes'
import { StudioDone } from './three'

;(window as unknown as { __studio?: boolean }).__studio = true

export default function Studio() {
  const { key = 'a-hero' } = useParams()
  const def = SCENES[key]
  if (!def) return <p>Unknown scene {key}</p>
  const [w, h] = def.size
  return (
    <div style={{ width: w, height: h, background: '#000' }}>
      <Canvas shadows dpr={1} camera={{ fov: def.fov, position: [0, 0, 6] }} gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.AgXToneMapping }} style={{ width: w, height: h }}>
        <Suspense fallback={null}>{def.el()}<StudioDone /></Suspense>
      </Canvas>
    </div>
  )
}
