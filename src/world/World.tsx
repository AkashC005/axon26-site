import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor, useProgress, AdaptiveDpr } from '@react-three/drei'
import { EffectComposer, Bloom, N8AO, SMAA, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { lazy, Suspense, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { configureTextBuilder } from 'troika-three-text'
import { patchFog } from './materials'
import { LightDirector, Haze, Stars, Clouds, Mist } from './Atmosphere'
import { Terrain, Lake, Vegetation, GroundCover } from './Landscape'
import Campus from './Campus'
import CameraRig, { ARRIVAL_SECONDS } from './CameraRig'
import { useWorld, type RoomId } from './state'
import { useAxon, type Quality } from '../store'

patchFog()
// Build 3D text on the main thread: some hosts block the blob workers troika uses by default.
configureTextBuilder({ useWorker: false })

const Lab = lazy(() => import('./rooms/Lab'))
const R = {
  hall: lazy(() => import('./rooms/Others').then((m) => ({ default: m.Hall }))),
  arcade: lazy(() => import('./rooms/Others').then((m) => ({ default: m.Arcade }))),
  noir: lazy(() => import('./rooms/Others').then((m) => ({ default: m.Noir }))),
  auditorium: lazy(() => import('./rooms/Others').then((m) => ({ default: m.Auditorium }))),
  museum: lazy(() => import('./rooms/Others').then((m) => ({ default: m.Museum }))),
  chamber: lazy(() => import('./rooms/Others').then((m) => ({ default: m.Chamber }))),
  gallery: lazy(() => import('./rooms/Others').then((m) => ({ default: m.Gallery }))),
  pavilion: lazy(() => import('./rooms/Others').then((m) => ({ default: m.Pavilion }))),
}

// The arrival clock. The flight only advances once the visitor has chosen to start it.
export const arrivalClock = { playing: false }
function ArrivalClock() {
  useFrame((_, dt) => {
    const W = useWorld.getState()
    if (W.mode !== 'arrival' || !arrivalClock.playing || W.arrival >= 1) return
    W.setArrival(Math.min(1, W.arrival + Math.min(dt, 0.05) / ARRIVAL_SECONDS))
  })
  return null
}

function Room({ id }: { id: RoomId }) {
  if (id === 'lab') return <Lab />
  const C = R[id]
  return <C />
}

const SPEC: Record<Quality, { dpr: [number, number]; shadows: number; terrain: number; veg: number; ground: number; stars: number; clouds: number }> = {
  cinematic: { dpr: [1, 2], shadows: 3, terrain: 420, veg: 1, ground: 1, stars: 2600, clouds: 46 },
  balanced: { dpr: [1, 1.5], shadows: 2, terrain: 300, veg: 0.6, ground: 0.6, stars: 1800, clouds: 34 },
  light: { dpr: [0.75, 1], shadows: 0, terrain: 180, veg: 0.3, ground: 0.25, stars: 900, clouds: 20 },
}

function Outdoors({ q }: { q: Quality }) {
  const room = useWorld((s) => s.room)
  const s = SPEC[q]
  return (
    <group visible={!room}>
      <Haze />
      <Stars count={s.stars} />
      <Clouds count={s.clouds} />
      {q !== 'light' && <Mist />}
      <Terrain seg={s.terrain} />
      <Lake reflect={q === 'cinematic'} />
      <Vegetation density={s.veg} shadows={s.shadows > 0} />
      <GroundCover density={s.ground} />
      <Campus />
    </group>
  )
}

export const camInfo = { x: 0, z: 0, yaw: 0 }
const eul = new THREE.Euler()
function SceneSetup() {
  const { scene, camera } = useThree()
  useEffect(() => { scene.add(camera); return () => { scene.remove(camera) } }, [scene, camera])
  useFrame(() => { camInfo.x = camera.position.x; camInfo.z = camera.position.z; eul.setFromQuaternion(camera.quaternion, 'YXZ'); camInfo.yaw = eul.y })
  return null
}

// Reports load progress to the page (the HUD shows it).
export function useLoad() { return useProgress() }

function Post({ q }: { q: Quality }) {
  const room = useWorld((s) => s.room)
  if (q === 'light') return null
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {q === 'cinematic' ? <N8AO aoRadius={room ? 1.2 : 6} intensity={room ? 2.2 : 1.6} distanceFalloff={1} halfRes /> : <></>}
      <Bloom mipmapBlur intensity={room ? 0.35 : 0.55} luminanceThreshold={0.85} luminanceSmoothing={0.2} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.3} darkness={0.45} />
      <SMAA />
    </EffectComposer>
  )
}

export default function World() {
  const q = useAxon((s) => s.quality)
  const setQuality = useAxon((s) => s.setQuality)
  const room = useWorld((s) => s.room)
  const s = SPEC[q]
  const drops = useRef(0)
  return (
    <Canvas
      className="world-canvas"
      dpr={s.dpr}
      shadows={s.shadows > 0 ? { type: THREE.PCFSoftShadowMap } : false}
      gl={{ antialias: q === 'light', powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 42, near: 0.5, far: 9000, position: [980, 360, 560] }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.outputColorSpace = THREE.SRGBColorSpace }}
      aria-hidden="true"
      tabIndex={-1}
    >
      <PerformanceMonitor flipflops={2} onDecline={() => {
        drops.current++
        // step down once per sustained drop; never step back up on its own
        if (q === 'cinematic') setQuality('balanced', true)
        else if (q === 'balanced' && drops.current > 1) setQuality('light', true)
      }} />
      <AdaptiveDpr pixelated={false} />
      <SceneSetup />
      <ArrivalClock />
      <LightDirector shadows={s.shadows} />
      <Suspense fallback={null}>
        <Outdoors q={q} />
        {room && <Suspense fallback={null}><group key={room}><Room id={room} /></group></Suspense>}
      </Suspense>
      <CameraRig />
      <Post q={q} />
    </Canvas>
  )
}

// test hook: lets automated checks drive the world without simulating a long flight
if (typeof window !== 'undefined') (window as unknown as { __world: typeof useWorld }).__world = useWorld
