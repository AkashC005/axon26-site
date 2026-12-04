import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import { useModel } from '../model'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { box, M, pbr } from '../materials'
import { useAxon } from '../../store'
import { useWorld, type RoomId } from '../state'

// A Poly Haven model scaled to a target height (or width) and set on the floor.
export function Model({ url, h, w, position = [0, 0, 0], rotation = [0, 0, 0], shadow = true, onClick, tint }: {
  url: string; h?: number; w?: number; position?: [number, number, number]; rotation?: [number, number, number]; shadow?: boolean; onClick?: (e: ThreeEvent<MouseEvent>) => void; tint?: string
}) {
  const { scene } = useModel(url)
  const obj = useMemo(() => {
    const c = scene.clone(true)
    const b = new THREE.Box3().setFromObject(c), s = new THREE.Vector3(); b.getSize(s)
    const k = h ? h / s.y : w ? w / Math.max(s.x, s.z) : 1
    c.scale.setScalar(k)
    const b2 = new THREE.Box3().setFromObject(c), ctr = new THREE.Vector3(); b2.getCenter(ctr)
    c.position.set(-ctr.x, -b2.min.y, -ctr.z)
    c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = shadow; m.receiveShadow = true; if (tint) { m.material = (m.material as THREE.MeshStandardMaterial).clone(); (m.material as THREE.MeshStandardMaterial).color.set(tint) } } })
    return c
  }, [scene, h, w, shadow, tint])
  return <group position={position} rotation={rotation} onClick={onClick}><primitive object={obj} /></group>
}

// The shell of a room: floor, walls, ceiling, with a doorway in the +Z wall leading back out.
export function Shell({ w, d, h, floor = 'terrazzo', wall = '#efe6da', reflect = true, ceiling = '#e9e1d6', children }: {
  w: number; d: number; h: number; floor?: 'terrazzo' | 'wood' | 'marble' | 'dark'; wall?: string; reflect?: boolean; ceiling?: string; children?: React.ReactNode
}) {
  const q = useAxon((s) => s.quality)
  const mt = M()
  const wallMat = useMemo(() => { const m = pbr('painted_plaster_wall', { color: wall, roughness: 0.95, normal: 0.5 }); return m }, [wall])
  const ceil = useMemo(() => new THREE.MeshStandardMaterial({ color: ceiling, roughness: 0.95 }), [ceiling])
  const fm = floor === 'wood' ? mt.wood : floor === 'marble' ? mt.marble : mt.terrazzo
  const floorMap = useMemo(() => { const t = fm.map!.clone(); t.repeat.set(w / 3, d / 3); t.needsUpdate = true; return t }, [fm, w, d])
  const request = useWorld((s) => s.request)
  const plainGeo = useMemo(() => { const g = new THREE.PlaneGeometry(w, d); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 3, uv.getY(i) * d / 3); return g }, [w, d])
  const darkMat = useMemo(() => { const m = mt.wood.clone(); m.color.set('#4a3020'); return m }, [mt])
  return (
    <group>
      {reflect && q !== 'light' && floor !== 'dark'
        ? <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[w, d]} />
            <MeshReflectorMaterial map={floorMap} color={fm.color} resolution={q === 'cinematic' ? 1024 : 512} mixStrength={0.9} mirror={0.4} roughness={0.32} metalness={0.05} blur={[300, 80]} mixBlur={1} depthScale={0.6} minDepthThreshold={0.6} maxDepthThreshold={1.2} />
          </mesh>
        : <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow geometry={plainGeo} material={floor === 'dark' ? darkMat : fm} />}
      <mesh geometry={box(w, 0.3, d)} material={ceil} position={[0, h + 0.15, 0]} />
      <mesh geometry={box(w, h, 0.3, 3)} material={wallMat} position={[0, h / 2, -d / 2 - 0.15]} receiveShadow />
      <mesh geometry={box(0.3, h, d, 3)} material={wallMat} position={[-w / 2 - 0.15, h / 2, 0]} receiveShadow />
      <mesh geometry={box(0.3, h, d, 3)} material={wallMat} position={[w / 2 + 0.15, h / 2, 0]} receiveShadow />
      {/* front wall with the doorway */}
      <mesh geometry={box((w - 3.2) / 2, h, 0.3, 3)} material={wallMat} position={[-(w + 3.2) / 4, h / 2, d / 2 + 0.15]} />
      <mesh geometry={box((w - 3.2) / 2, h, 0.3, 3)} material={wallMat} position={[(w + 3.2) / 4, h / 2, d / 2 + 0.15]} />
      <mesh geometry={box(3.2, h - 3.4, 0.3, 3)} material={wallMat} position={[0, 3.4 + (h - 3.4) / 2, d / 2 + 0.15]} />
      <mesh position={[0, 1.7, d / 2 + 0.6]} onClick={(e) => { e.stopPropagation(); request('out') }}>
        <planeGeometry args={[3.2, 3.4]} /><meshBasicMaterial color="#f6d7a6" toneMapped={false} />
      </mesh>
      {/* skirting */}
      <mesh geometry={box(w, 0.12, 0.04)} material={mt.timber} position={[0, 0.06, -d / 2 + 0.02]} />
      {children}
    </group>
  )
}

// A canvas drawn every few frames and used as an emissive screen.
export function useCanvasTex(wpx: number, hpx: number, draw: (x: CanvasRenderingContext2D, t: number, w: number, h: number) => void, fps = 24) {
  const { canvas, ctx, tex } = useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = wpx; canvas.height = hpx
    const ctx = canvas.getContext('2d')!; const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4
    return { canvas, ctx, tex }
  }, [wpx, hpx])
  const acc = useRef(1)
  const t = useRef(0)
  useFrame((_, dt) => {
    t.current += useAxon.getState().reducedMotion ? dt * 0.15 : dt
    acc.current += dt
    if (acc.current < 1 / fps) return
    acc.current = 0
    draw(ctx, t.current, canvas.width, canvas.height); tex.needsUpdate = true
  })
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

export function Screen({ tex, w, h, position, rotation, glow = 1.3, onClick }: { tex: THREE.Texture; w: number; h: number; position: [number, number, number]; rotation?: [number, number, number]; glow?: number; onClick?: () => void }) {
  const mt = M()
  return (
    <group position={position} rotation={rotation} onClick={onClick ? (e) => { e.stopPropagation(); onClick() } : undefined}>
      <mesh geometry={box(w + 0.16, h + 0.16, 0.08)} material={mt.darkMetal} position={[0, 0, -0.05]} />
      <mesh><planeGeometry args={[w, h]} /><meshStandardMaterial color="#000" emissive="#ffffff" emissiveMap={tex} emissiveIntensity={glow} roughness={0.25} metalness={0.2} /></mesh>
    </group>
  )
}

// A physical rocker switch. Its state is the room's main lighting.
export function LightSwitch({ on, set, position, rotation }: { on: boolean; set: (v: boolean) => void; position: [number, number, number]; rotation?: [number, number, number] }) {
  const lever = useRef<THREE.Mesh>(null)
  const mt = M()
  useFrame((_, dt) => { if (lever.current) lever.current.rotation.x = THREE.MathUtils.damp(lever.current.rotation.x, on ? -0.32 : 0.32, 14, dt) })
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={box(0.16, 0.24, 0.03)}><meshStandardMaterial color="#efe8dc" roughness={0.4} /></mesh>
      <mesh ref={lever} position={[0, 0, 0.03]} onClick={(e) => { e.stopPropagation(); set(!on) }}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}>
        <boxGeometry args={[0.07, 0.12, 0.04]} /><meshStandardMaterial color={on ? '#f5efe5' : '#d9cdb9'} roughness={0.35} />
      </mesh>
      <mesh material={mt.bronze} position={[0, -0.16, 0.01]}><boxGeometry args={[0.1, 0.02, 0.01]} /></mesh>
    </group>
  )
}

export function useLights(initial = true) { return useState(initial) }

// Spring helper: critically damped spring towards a target (believable inertia).
export function spring(cur: { x: number; v: number }, target: number, k: number, dt: number, damp = 2 * Math.sqrt(k)) {
  const a = (target - cur.x) * k - cur.v * damp
  cur.v += a * dt; cur.x += cur.v * dt
  return cur.x
}

export const hover = { onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }, onPointerOut: () => { document.body.style.cursor = '' } }

export function focusTo(room: RoomId, id: string | null) { const s = useWorld.getState(); if (s.room === room) s.setFocus(s.focus === id ? null : id) }
