import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { box, M } from '../materials'
import { SANS, SERIF, Banner, medallion } from '../Campus'
import { Model, Shell, LightSwitch, Screen, useCanvasTex, spring, hover, focusTo } from './common'
import { CASES } from './views'
import { U, useWorld, type RoomId } from '../state'
import { DESTS } from '../terrain'
import { QUIZZES, SHERLOCKED, CONFERENCE, SCIENTIFIC, ORATORY, MERAKI, HOSPITALITY, DAYS, fmt, feeText, type AxonEvent } from '../../data/axon'
import { useAxon } from '../../store'

// ---------------------------------------------------------------------------------------
// Shared bits
const whenText = (e: AxonEvent) => e.sessions.length ? e.sessions.map((s) => `${DAYS[s.day - 1].date} ${fmt(s.start)}–${fmt(s.end)}${s.label ? ' · ' + s.label : ''}`).join('\n') : (e.deadline || 'Online')

function wrap(x: CanvasRenderingContext2D, text: string, X: number, Y: number, maxW: number, lh: number) {
  let y = Y
  for (const para of text.split('\n')) {
    let line = ''
    for (const w of para.split(' ')) {
      const t = line ? line + ' ' + w : w
      if (x.measureText(t).width > maxW && line) { x.fillText(line, X, y); y += lh; line = w } else line = t
    }
    x.fillText(line, X, y); y += lh
  }
  return y
}

// A static canvas texture, drawn once.
function useCard(w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void, deps: unknown[] = []) {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = w; c.height = h
    draw(c.getContext('2d')!, w, h)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
function eventCard(x: CanvasRenderingContext2D, W: number, H: number, e: AxonEvent, ink = '#2a2018', paper = '#f3ead9', accent = '#8a3b2c') {
  x.fillStyle = paper; x.fillRect(0, 0, W, H)
  x.fillStyle = accent; x.font = '600 22px sans-serif'; x.fillText(e.kind.toUpperCase(), 36, 56)
  x.fillStyle = ink; x.font = '600 52px Georgia, serif'; let y = wrap(x, e.name, 36, 118, W - 72, 56)
  if (e.tagline) { x.font = 'italic 26px Georgia, serif'; x.fillStyle = '#5a4a3a'; y = wrap(x, e.tagline, 36, y + 8, W - 72, 32) }
  x.font = '24px sans-serif'; x.fillStyle = ink
  y = wrap(x, whenText(e), 36, y + 26, W - 72, 32)
  y = wrap(x, feeText(e) + (e.prize ? ' · Prize ' + e.prize : ''), 36, y + 10, W - 72, 32)
  if (e.team) y = wrap(x, e.team, 36, y + 6, W - 72, 32)
  x.fillStyle = '#7a6a5a'; x.font = '20px sans-serif'; x.fillText(`Brochure p${e.page}`, 36, H - 30)
}

// ---------------------------------------------------------------------------------------
// The concourse hall: a rotunda with eight glass portals, one per destination.
function Portal({ d, angle }: { d: typeof DESTS[number]; angle: number }) {
  const mt = M()
  const q = useAxon((s) => s.quality)
  const r = 10.5, x = Math.sin(angle) * r, z = -Math.cos(angle) * r
  const face = useCard(512, 768, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, d.color); g.addColorStop(1, '#1a1410')
    c.fillStyle = g; c.fillRect(0, 0, W, H)
    c.fillStyle = 'rgba(255,240,215,0.92)'; c.font = '600 58px Georgia, serif'; c.textAlign = 'center'; c.fillText(d.title, W / 2, H * 0.42)
    c.font = '26px sans-serif'; c.fillStyle = 'rgba(255,240,215,0.75)'; c.fillText(d.world, W / 2, H * 0.42 + 48)
  }, [d.id])
  const glass = useMemo(() => q === 'light'
    ? new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0.05 })
    : new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: 0.12, thickness: 0.6, ior: 1.35, envMapIntensity: 1.1 }), [q])
  const lift = useRef({ x: 0, v: 0 }), g = useRef<THREE.Group>(null), [hot, setHot] = useState(false)
  useFrame((_, dt) => { const t = spring(lift.current, hot ? 1 : 0, 80, Math.min(dt, 0.05), 12); if (g.current) g.current.position.z = t * 0.25 })
  return (
    <group position={[x, 0, z]} rotation={[0, -angle, 0]}>
      <group ref={g} onClick={(e) => { e.stopPropagation(); useWorld.getState().request(d.room as RoomId) }}
        onPointerOver={(e) => { e.stopPropagation(); setHot(true); document.body.style.cursor = 'pointer' }} onPointerOut={() => { setHot(false); document.body.style.cursor = '' }}>
        <mesh position={[0, 2.1, -0.18]}><planeGeometry args={[2.3, 3.6]} /><meshBasicMaterial map={face} toneMapped={false} /></mesh>
        <mesh material={glass} position={[0, 2.1, 0]}><boxGeometry args={[2.3, 3.6, 0.08]} /></mesh>
      </group>
      {[-1.3, 1.3].map((px) => <mesh key={px} material={mt.bronze} position={[px, 2.1, 0]} castShadow><boxGeometry args={[0.16, 4.2, 0.24]} /></mesh>)}
      <mesh material={mt.bronze} position={[0, 4.25, 0]}><boxGeometry args={[2.76, 0.18, 0.26]} /></mesh>
      <mesh geometry={box(2.9, 0.12, 0.9)} material={mt.marble} position={[0, 0.06, 0.2]} receiveShadow />
      <Text font={SANS} fontSize={0.13} color="#d8c7a8" position={[0, 4.55, 0.02]} anchorX="center" letterSpacing={0.2}>{d.title.toUpperCase()}</Text>
    </group>
  )
}
export function Hall() {
  const mt = M()
  const disc = useMemo(() => new THREE.MeshStandardMaterial({ map: medallion(), transparent: true, roughness: 0.4, metalness: 0.3 }), [])
  const ring = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => { if (ring.current && !useAxon.getState().reducedMotion) ring.current.rotation.z += dt * 0.05 })
  const angles = DESTS.map((_, i) => -Math.PI * 0.78 + (i / 7) * Math.PI * 1.56)
  return (
    <Shell w={30} d={30} h={10} floor="marble" wall="#efe6d6">
      {/* the dial floor: a bronze compass that names the destinations */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} ref={ring}><ringGeometry args={[7.6, 7.75, 128]} /><meshStandardMaterial color="#8a6a3e" metalness={0.85} roughness={0.35} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, 0]}><ringGeometry args={[3.4, 3.48, 96]} /><meshStandardMaterial color="#8a6a3e" metalness={0.85} roughness={0.35} /></mesh>
      {angles.map((a, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, -a]} position={[Math.sin(a) * 5.5, 0.013, -Math.cos(a) * 5.5]}><planeGeometry args={[0.06, 4]} /><meshStandardMaterial color="#8a6a3e" metalness={0.85} roughness={0.35} /></mesh>)}
      {DESTS.map((d, i) => <Portal key={d.id} d={d} angle={angles[i]} />)}
      {/* pedestal with the emblem */}
      <group onClick={(e) => { e.stopPropagation(); focusTo('hall', 'pedestal') }}>
        <mesh material={mt.marble} position={[0, 0.55, 0]} castShadow receiveShadow><cylinderGeometry args={[0.9, 1.05, 1.1, 64]} /></mesh>
        <mesh material={mt.bronze} position={[0, 1.13, 0]}><cylinderGeometry args={[0.95, 0.95, 0.06, 64]} /></mesh>
        <mesh material={disc} position={[0, 1.95, 0]} castShadow><circleGeometry args={[0.72, 64]} /></mesh>
        <mesh material={mt.bronze} position={[0, 1.95, -0.03]}><cylinderGeometry args={[0.76, 0.76, 0.05, 64]} /></mesh>
      </group>
      <Text font={SERIF} fontSize={0.42} color="#3b2c1f" position={[0, 7.6, -14.83]} anchorX="center">The Concourse</Text>
      <Text font={SANS} fontSize={0.15} color="#5a4a3a" position={[0, 7.1, -14.83]} anchorX="center" maxWidth={12} textAlign="center">Eight destinations. Step through a portal, or use the panel below.</Text>
      {/* oculus */}
      <mesh position={[0, 10.12, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[2.4, 64]} /><meshBasicMaterial color="#fff4de" toneMapped={false} /></mesh>
      <spotLight position={[0, 9.9, 0]} target-position={[0, 0, 0]} angle={0.5} penumbra={0.8} intensity={120} color="#ffe6c4" castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[0, 6, 6]} intensity={30} distance={22} color="#ffe2bd" />
    </Shell>
  )
}

// ---------------------------------------------------------------------------------------
// The retro arcade: two quiz cabinets with live CRT screens and sprung buttons.
const CRT = /* glsl */ `
  uniform sampler2D map; uniform float uTime; varying vec2 vUv;
  void main(){ vec2 uv = vUv - 0.5; float r = dot(uv, uv); uv *= 1.0 + r * 0.18; uv += 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { gl_FragColor = vec4(0.0,0.0,0.0,1.0); return; }
    vec3 c = texture2D(map, uv).rgb; float scan = 0.82 + 0.18 * sin(uv.y * 900.0); float roll = 0.96 + 0.04 * sin(uv.y * 8.0 - uTime * 3.0);
    float vig = smoothstep(0.75, 0.25, length(vUv - 0.5));
    gl_FragColor = vec4(c * scan * roll * vig * 1.5, 1.0); }`
function Cabinet({ e, x, focusId }: { e: AxonEvent; x: number; focusId: string }) {
  const mt = M()
  const [page, setPage] = useState(0)
  const tex = useCanvasTex(512, 384, (c, t, W, H) => {
    c.fillStyle = '#05070a'; c.fillRect(0, 0, W, H)
    c.fillStyle = '#ffb347'; c.font = 'bold 30px monospace'; c.fillText(e.name.toUpperCase(), 24, 50)
    c.fillStyle = '#9fd3c7'; c.font = '20px monospace'; c.fillText(e.kind, 24, 82)
    const pages = [
      whenText(e).split('\n'),
      [feeText(e), 'PRIZE ' + (e.prize || '—'), e.team || ''],
      [(e.eligibility || ''), ...(e.rules || []).slice(0, 2)],
    ]
    c.fillStyle = '#e8e2d0'; c.font = '20px monospace'
    let y = 130; for (const l of pages[page % 3]) { y = wrap(c, l, 24, y, W - 48, 28) + 6 }
    if (Math.floor(t * 2) % 2) { c.fillStyle = '#ffb347'; c.fillText('PRESS A ▸ NEXT', 24, H - 26) }
    c.fillStyle = '#4a5560'; c.fillText(`${page % 3 + 1}/3`, W - 70, H - 26)
  }, 12)
  const mat = useMemo(() => new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, uTime: U.uTime }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: CRT }), [tex])
  const body = useMemo(() => new THREE.MeshStandardMaterial({ color: x < 0 ? '#5b2a22' : '#22384a', roughness: 0.5 }), [x])
  const btn = useRef({ x: 0, v: 0 }), btnM = useRef<THREE.Mesh>(null), pressed = useRef(0)
  useFrame((_, dt) => { pressed.current = Math.max(0, pressed.current - dt * 6); const y = spring(btn.current, pressed.current > 0 ? -0.025 : 0, 900, Math.min(dt, 0.03), 18); if (btnM.current) btnM.current.position.y = 1.04 + y })
  const press = (ev: ThreeEvent<MouseEvent>) => { ev.stopPropagation(); pressed.current = 1; setPage((p) => p + 1); if (useWorld.getState().focus !== focusId) focusTo('arcade', focusId) }
  return (
    <group position={[x, 0, -4.8]}>
      <mesh geometry={box(1.1, 1.0, 0.9)} material={body} position={[0, 0.5, 0]} castShadow receiveShadow />
      <mesh material={body} position={[0, 1.05, 0.12]} rotation={[-0.35, 0, 0]} castShadow><boxGeometry args={[1.1, 0.12, 0.6]} /></mesh>
      <mesh geometry={box(1.1, 1.0, 0.6)} material={body} position={[0, 1.65, -0.15]} castShadow />
      <mesh material={mat} position={[0, 1.62, 0.16]} rotation={[-0.12, 0, 0]} onClick={(ev) => { ev.stopPropagation(); focusTo('arcade', focusId) }}><planeGeometry args={[0.86, 0.64]} /></mesh>
      <mesh geometry={box(1.1, 0.3, 0.75)} position={[0, 2.3, -0.08]}><meshStandardMaterial color="#1a1512" emissive={x < 0 ? '#ff9a52' : '#8fd0ff'} emissiveIntensity={1.4} /></mesh>
      <Text font={SANS} fontSize={0.1} color="#1a1512" position={[0, 2.3, 0.3]} anchorX="center">{x < 0 ? 'SENIOR' : 'JUNIOR'}</Text>
      <mesh material={mt.darkMetal} position={[-0.22, 1.12, 0.22]} rotation={[-0.35, 0, 0]}><cylinderGeometry args={[0.02, 0.02, 0.16, 12]} /></mesh>
      <mesh position={[-0.22, 1.21, 0.25]}><sphereGeometry args={[0.045, 16, 12]} /><meshStandardMaterial color="#c43b2e" roughness={0.3} /></mesh>
      <group position={[0.2, 0, 0.24]} rotation={[-0.35, 0, 0]}>
        <mesh ref={btnM} position={[0, 1.04, 0]} onClick={press} {...hover}><cylinderGeometry args={[0.06, 0.06, 0.05, 24]} /><meshStandardMaterial color="#f2c14e" roughness={0.3} /></mesh>
      </group>
    </group>
  )
}
export function Arcade() {
  const [lights, setLights] = useState(true)
  const bulbs = useRef<THREE.InstancedMesh | null>(null)
  const n = 40
  useFrame(({ clock }) => {
    const m = bulbs.current; if (!m) return
    const c = new THREE.Color()
    for (let i = 0; i < n; i++) { const on = (Math.floor(clock.elapsedTime * 6) + i) % 4 === 0; m.setColorAt(i, c.set(on && lights ? '#ffd28a' : '#4a3a28')) }
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  const mats = useMemo(() => { const o = new THREE.Object3D(); return Array.from({ length: n }, (_, i) => { o.position.set(-6 + (i / (n - 1)) * 12, 5.2, -6.85); o.updateMatrix(); return o.matrix.clone() }) }, [])
  return (
    <Shell w={16} d={14} h={6} floor="dark" wall="#2b2522" ceiling="#1d1916">
      <instancedMesh ref={(m) => { bulbs.current = m; if (m) mats.forEach((mx, i) => m.setMatrixAt(i, mx)) }} args={[undefined, undefined, n]}>
        <sphereGeometry args={[0.06, 12, 8]} /><meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <Text font={SERIF} fontSize={0.6} color="#e9c48d" position={[0, 4.5, -6.84]} anchorX="center">Quizardry</Text>
      <Cabinet e={QUIZZES[0]} x={-2.3} focusId="senior" />
      <Cabinet e={QUIZZES[1]} x={2.3} focusId="junior" />
      <ambientLight intensity={lights ? 0.25 : 0.05} />
      <pointLight position={[0, 4.5, -2]} intensity={lights ? 18 : 2} distance={14} color="#ffcf99" castShadow />
      <LightSwitch on={lights} set={setLights} position={[1.9, 1.35, 6.84]} rotation={[0, Math.PI, 0]} />
    </Shell>
  )
}

// ---------------------------------------------------------------------------------------
// Sherlocked: a dark case room. A flashlight follows the pointer and casts real shadows.
export function Noir() {
  const { camera, raycaster, pointer } = useThree()
  const room = useRef<THREE.Group>(null)
  const torch = useRef<THREE.SpotLight>(null)
  const tgt = useMemo(() => new THREE.Object3D(), [])
  const [lights, setLights] = useState(false)
  const drawer = useRef({ x: 0, v: 0 }), dm = useRef<THREE.Group>(null), [open, setOpen] = useState(false)
  const aim = useMemo(() => new THREE.Vector3(0, 1, -3), [])
  useFrame((_, dt) => {
    if (torch.current && room.current) {
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObject(room.current, true)[0]
      if (hit) aim.lerp(hit.point, 1 - Math.exp(-dt * 10))
      torch.current.position.copy(camera.position).add(new THREE.Vector3(0.25, -0.2, 0).applyQuaternion(camera.quaternion))
      tgt.position.copy(aim); tgt.updateMatrixWorld()
      torch.current.intensity = THREE.MathUtils.damp(torch.current.intensity, lights ? 0 : 45, 6, dt)
    }
    const t = spring(drawer.current, open ? 0.42 : 0, 70, Math.min(dt, 0.05), 14); if (dm.current) dm.current.position.z = t
  })
  const mt = M()
  const board = useCard(1024, 640, (c, W, H) => {
    c.fillStyle = '#5a4532'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; c.fillRect(Math.random() * W, Math.random() * H, 2, 2) }
    const pin = (x: number, y: number, w: number, h: number, title: string, body: string, rot: number) => {
      c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = '#efe6d2'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#2a2018'; c.font = '600 26px Georgia, serif'; c.fillText(title, 16, 38); c.font = '19px sans-serif'; wrap(c, body, 16, 70, w - 32, 25)
      c.fillStyle = '#a3241c'; c.beginPath(); c.arc(w / 2, 8, 8, 0, 7); c.fill(); c.restore()
    }
    const e = SHERLOCKED
    pin(60, 60, 360, 220, e.name, e.tagline || '', -0.04)
    pin(470, 40, 300, 200, 'When', whenText(e), 0.03)
    pin(800, 90, 200, 220, 'Fee', feeText(e) + '\nPrize ' + e.prize, -0.02)
    pin(80, 340, 420, 240, 'The rules', (e.rules || []).join('\n'), 0.02)
    pin(560, 330, 380, 230, 'Who', (e.eligibility || '') + '\n' + (e.team || ''), -0.03)
    c.strokeStyle = '#a3241c'; c.lineWidth = 3; c.beginPath(); c.moveTo(240, 68); c.lineTo(620, 48); c.lineTo(900, 98); c.moveTo(620, 48); c.lineTo(290, 348); c.lineTo(750, 338); c.stroke()
  })
  const file = useCard(512, 360, (c, W, H) => {
    c.fillStyle = '#d9c9a3'; c.fillRect(0, 0, W, H); c.fillStyle = '#3a2a1c'; c.font = '600 30px Georgia, serif'; c.fillText('CASE FILE 07', 30, 50)
    c.font = '20px sans-serif'; wrap(c, 'Seven stations. Seven patients. One final diagnosis. Points for every station solved and for time taken. No phones.', 30, 96, W - 60, 28)
    c.fillStyle = '#a3241c'; c.font = '600 22px sans-serif'; c.fillText('Contacts: ' + SHERLOCKED.people.map((p) => p.name).join(', '), 30, H - 30)
  })
  return (
    <group ref={room}>
      <Shell w={12} d={12} h={4.2} floor="wood" wall="#3a3530" ceiling="#26221f" reflect={false}>
        <spotLight ref={torch} target={tgt} angle={0.32} penumbra={0.55} decay={1.6} distance={16} intensity={45} color="#fff1d6" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} />
        <primitive object={tgt} />
        <ambientLight intensity={lights ? 0.6 : 0.03} />
        <pointLight position={[0, 3.6, 0]} intensity={lights ? 14 : 0} distance={12} color="#ffe2b0" />
        <rectAreaLight position={[-1.6, 3.9, -4.8]} rotation={[-Math.PI / 2, 0, 0]} width={3} height={0.4} intensity={lights ? 3 : 0.6} color="#9fc7b5" />
        <mesh position={[-1.6, 1.8, -5.95]} onClick={(e) => { e.stopPropagation(); focusTo('noir', 'board') }}><planeGeometry args={[3.6, 2.25]} /><meshStandardMaterial map={board} roughness={0.9} /></mesh>
        <mesh geometry={box(3.8, 2.45, 0.06)} material={mt.timber} position={[-1.6, 1.8, -5.99]} />
        <group position={[0.6, 0, -1.6]} onClick={(e) => { e.stopPropagation(); focusTo('noir', 'desk') }}>
          <Model url="metal_office_desk.glb" h={0.78} />
          <Model url="vintage_oil_lamp.glb" h={0.32} position={[-0.5, 0.78, -0.1]} />
          <mesh position={[0.15, 0.785, 0.05]} rotation={[-Math.PI / 2, 0, 0.12]}><planeGeometry args={[0.56, 0.4]} /><meshStandardMaterial map={file} roughness={0.9} /></mesh>
          <Model url="vintage_microscope.glb" h={0.34} position={[0.55, 0.78, -0.15]} rotation={[0, -0.6, 0]} />
        </group>
        {/* the evidence drawer */}
        <group position={[4.4, 0, -2.6]} onClick={(e) => { e.stopPropagation(); if (useWorld.getState().focus !== 'drawer') focusTo('noir', 'drawer'); setOpen((o) => !o) }} {...hover}>
          <mesh geometry={box(1, 1.1, 0.7)} position={[0, 0.55, 0]} castShadow receiveShadow><meshStandardMaterial color="#4b4037" roughness={0.6} metalness={0.3} /></mesh>
          <group ref={dm}>
            <mesh geometry={box(0.9, 0.3, 0.66)} position={[0, 0.85, 0.05]} castShadow><meshStandardMaterial color="#5a4c40" roughness={0.55} metalness={0.3} /></mesh>
            <mesh material={mt.bronze} position={[0, 0.85, 0.4]}><boxGeometry args={[0.24, 0.04, 0.04]} /></mesh>
            <mesh position={[-0.1, 1.0, 0.05]} rotation={[-Math.PI / 2, 0, 0.2]}><planeGeometry args={[0.3, 0.2]} /><meshStandardMaterial color="#e9e0cc" /></mesh>
            <Text font={SANS} fontSize={0.025} color="#3a2a1c" position={[-0.1, 1.003, 0.05]} rotation={[-Math.PI / 2, 0, 0.2]} anchorX="center" maxWidth={0.26}>{`Station 7: final diagnosis. Teams of two.`}</Text>
          </group>
        </group>
        <LightSwitch on={lights} set={setLights} position={[1.9, 1.35, 5.84]} rotation={[0, Math.PI, 0]} />
        <Text font={SANS} fontSize={0.07} color="#c9b89a" position={[0, 3.2, -5.94]} anchorX="center" letterSpacing={0.2}>MOVE THE POINTER TO SEARCH THE ROOM</Text>
      </Shell>
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// The innovation auditorium: tiered seats and a stage screen with the programme.
export function Auditorium() {
  const mt = M()
  const seats = useMemo(() => {
    const o = new THREE.Object3D(), out: THREE.Matrix4[] = []
    for (let row = 0; row < 9; row++) for (let i = -9; i <= 9; i++) {
      if (Math.abs(i) < 1) continue
      const r = 6 + row * 1.15, a = i * 0.075
      o.position.set(Math.sin(a) * r, 0.2 + row * 0.38, -9 + Math.cos(a) * r); o.rotation.set(0, a + Math.PI, 0); o.updateMatrix(); out.push(o.matrix.clone())
    }
    return out
  }, [])
  const seatGeo = useMemo(() => { const a = box(0.55, 0.45, 0.5); const b = box(0.55, 0.6, 0.08); b.translate(0, 0.5, 0.22); a.translate(0, 0.22, 0); const g = new THREE.BufferGeometry(); return [a, b, g] }, [])
  const seatMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6e2a26', roughness: 0.8 }), [])
  const steps = useMemo(() => Array.from({ length: 9 }, (_, r) => r), [])
  const screen = useCanvasTex(1024, 512, (c, t, W, H) => {
    c.fillStyle = '#101317'; c.fillRect(0, 0, W, H)
    c.fillStyle = '#e9c48d'; c.font = '600 44px Georgia, serif'; c.fillText('Conference', 50, 80)
    CONFERENCE.forEach((e, i) => {
      const y = 150 + i * 110
      c.fillStyle = '#f1ece2'; c.font = '600 34px Georgia, serif'; c.fillText(e.name, 50, y)
      c.fillStyle = '#a9b4c0'; c.font = '22px sans-serif'; c.fillText(`${e.kind} · ${whenText(e)} · ${e.venue}`, 50, y + 36)
    })
    c.fillStyle = `rgba(233,196,141,${0.4 + 0.3 * Math.sin(t)})`; c.fillRect(50, H - 30, W - 100, 2)
  }, 6)
  return (
    <Shell w={26} d={26} h={10} floor="wood" wall="#d9cfc2" ceiling="#3a3029">
      {steps.map((r) => <mesh key={r} position={[0, r * 0.38 / 2 + 0.01, -9 + 6 + r * 1.15 + 0.6]} receiveShadow><boxGeometry args={[22, r * 0.38 + 0.02, 1.15]} /><meshStandardMaterial color="#4a3a30" roughness={0.9} /></mesh>)}
      {[seatGeo[0], seatGeo[1]].map((g, k) => <instancedMesh key={k} args={[g, seatMat, seats.length]} castShadow receiveShadow ref={(m) => { if (m) { seats.forEach((mx, i) => m.setMatrixAt(i, mx)); m.instanceMatrix.needsUpdate = true } }} />)}
      <mesh geometry={box(14, 0.9, 5)} material={mt.timber} position={[0, 0.45, -10.5]} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); focusTo('auditorium', 'stage') }} />
      <Screen tex={screen} w={9} h={4.5} position={[0, 4.4, -12.8]} glow={1.1} onClick={() => focusTo('auditorium', 'stage')} />
      <Model url="metal_office_desk.glb" w={2.2} position={[-2.5, 0.9, -10]} />
      <Model url="desk_lamp_arm_01.glb" h={0.5} position={[-2.9, 1.68, -10]} />
      <Model url="potted_plant_02.glb" h={1.6} position={[6, 0.9, -11.5]} />
      <Model url="potted_plant_02.glb" h={1.5} position={[-6, 0.9, -11.5]} rotation={[0, 2, 0]} />
      {[-4, 4].map((x) => <spotLight key={x} position={[x, 9.5, -2]} target-position={[x * 0.3, 1, -10.5]} angle={0.35} penumbra={0.6} intensity={140} color="#fff0d8" castShadow={x < 0} shadow-mapSize={[1024, 1024]} />)}
      <ambientLight intensity={0.12} />
      <pointLight position={[0, 7, 6]} intensity={22} distance={30} color="#ffd9b0" />
    </Shell>
  )
}

// ---------------------------------------------------------------------------------------
// The research museum: six cases, one per scientific event, each with a real object.
const EXHIBIT = ['marble_bust_01.glb', 'vintage_microscope.glb', 'standing_picture_frame_01.glb', 'vintage_video_camera.glb', 'book_encyclopedia_set_01.glb', 'vintage_oil_lamp.glb']
function Case({ i }: { i: number }) {
  const e = SCIENTIFIC[i]; const c = CASES[i]; const mt = M()
  const q = useAxon((s) => s.quality)
  const glass = useMemo(() => q === 'light' ? new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0.1 }) : new THREE.MeshPhysicalMaterial({ color: '#fff', transmission: 1, roughness: 0.03, thickness: 0.02, ior: 1.5 }), [q])
  const label = useCard(512, 384, (x, W, H) => eventCard(x, W, H, e), [e.id])
  if (!e) return null
  return (
    <group position={[c.x, 0, c.z]} onClick={(ev) => { ev.stopPropagation(); focusTo('museum', 'case' + i) }} {...hover}>
      <mesh geometry={box(1.4, 1.0, 1.4)} material={mt.marble} position={[0, 0.5, 0]} castShadow receiveShadow />
      <mesh material={glass} position={[0, 1.55, 0]}><boxGeometry args={[1.3, 1.1, 1.3]} /></mesh>
      <mesh material={mt.bronze} position={[0, 2.12, 0]}><boxGeometry args={[1.34, 0.04, 1.34]} /></mesh>
      <Model url={EXHIBIT[i]} h={EXHIBIT[i].includes('book') ? 0.3 : 0.7} position={[0, 1.0, 0]} rotation={[0, 0.4, 0]} />
      <mesh position={[0, 0.62, 0.71]} rotation={[-0.25, 0, 0]}><planeGeometry args={[0.92, 0.69]} /><meshStandardMaterial map={label} roughness={0.8} /></mesh>
      <spotLight position={[0, 3.4, 0.8]} target-position={[c.x, 1.2, c.z]} angle={0.35} penumbra={0.7} intensity={14} color="#fff0dc" />
    </group>
  )
}
export function Museum() {
  return (
    <Shell w={24} d={18} h={7} floor="terrazzo" wall="#e9e2d6">
      {SCIENTIFIC.slice(0, 6).map((_, i) => <Case key={i} i={i} />)}
      <Text font={SERIF} fontSize={0.42} color="#3b2c1f" position={[0, 4.6, -8.83]} anchorX="center">The Research Museum</Text>
      <Text font={SANS} fontSize={0.15} color="#5a4a3a" position={[0, 4.1, -8.83]} anchorX="center" maxWidth={14} textAlign="center">Scientific events at AXON ’26. Select a case to read it.</Text>
      <Model url="wooden_bookshelf_worn.glb" h={2.3} position={[-10.8, 0, -8]} />
      <Model url="painted_wooden_bench.glb" w={2} position={[0, 0, 5]} />
      <ambientLight intensity={0.2} />
      <pointLight position={[0, 6, 2]} intensity={30} distance={26} color="#ffe6c4" castShadow />
    </Shell>
  )
}

// ---------------------------------------------------------------------------------------
// The diplomatic chamber: delegate desks, two banners and a globe you can spin.
function Globe() {
  const tex = useCard(1024, 512, (c, W, H) => {
    c.fillStyle = '#2d4150'; c.fillRect(0, 0, W, H)
    const img = c.getImageData(0, 0, W, H), d = img.data
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x / W) * Math.PI * 2, v = (y / H) * Math.PI
      const px = Math.sin(v) * Math.cos(u), py = Math.cos(v), pz = Math.sin(v) * Math.sin(u)
      let n = 0, f = 1.4, a = 1; for (let o = 0; o < 5; o++) { n += a * Math.sin(px * f * 3.1 + Math.sin(pz * f * 2.3)) * Math.cos(py * f * 2.7 + Math.cos(px * f * 1.9)) * Math.sin(pz * f * 2.2 + py); f *= 2.03; a *= 0.5 }
      const i = (y * W + x) * 4
      if (n > 0.18) { const k = Math.min(1, (n - 0.18) * 2.2); d[i] = 176 - k * 50; d[i + 1] = 160 - k * 50; d[i + 2] = 118 - k * 40 }
      else if (n > 0.12) { d[i] = 70; d[i + 1] = 98; d[i + 2] = 110 }
    }
    c.putImageData(img, 0, 0)
    c.strokeStyle = 'rgba(233,210,160,0.25)'; c.lineWidth = 1
    for (let k = 1; k < 12; k++) { c.beginPath(); c.moveTo((k / 12) * W, 0); c.lineTo((k / 12) * W, H); c.stroke() }
    for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(0, (k / 6) * H); c.lineTo(W, (k / 6) * H); c.stroke() }
  })
  const g = useRef<THREE.Mesh>(null)
  const st = useRef({ drag: false, x: 0, v: 0.15 })
  useFrame((_, dt) => {
    if (!g.current) return
    if (!st.current.drag) st.current.v = THREE.MathUtils.damp(st.current.v, useAxon.getState().reducedMotion ? 0 : 0.15, 0.8, dt)
    g.current.rotation.y += st.current.v * dt
  })
  const mt = M()
  return (
    <group position={[0, 0, 0]}>
      <mesh material={mt.bronze} position={[0, 0.55, 0]}><cylinderGeometry args={[0.12, 0.35, 1.1, 32]} /></mesh>
      <mesh material={mt.bronze} position={[0, 1.9, 0]} rotation={[0, 0, 0.41]}><torusGeometry args={[0.78, 0.02, 8, 96]} /></mesh>
      <mesh ref={g} position={[0, 1.9, 0]} rotation={[0, 0, 0.41]}
        onPointerDown={(e) => { e.stopPropagation(); (e.target as Element)?.setPointerCapture?.(e.pointerId); st.current.drag = true; st.current.x = e.clientX; if (useWorld.getState().focus !== 'globe') focusTo('chamber', 'globe') }}
        onPointerMove={(e) => { if (!st.current.drag) return; e.stopPropagation(); const dx = e.clientX - st.current.x; st.current.x = e.clientX; st.current.v = THREE.MathUtils.lerp(st.current.v, dx * 0.6, 0.5); g.current!.rotation.y += dx * 0.008 }}
        onPointerUp={() => { st.current.drag = false }} onPointerLeave={() => { st.current.drag = false }} {...hover}>
        <sphereGeometry args={[0.72, 96, 64]} /><meshStandardMaterial map={tex} roughness={0.45} metalness={0.05} />
      </mesh>
      <Text font={SANS} fontSize={0.06} color="#e8d9c2" position={[0, 0.3, 0.42]} anchorX="center" letterSpacing={0.2}>DRAG TO TURN THE GLOBE</Text>
    </group>
  )
}
export function Chamber() {
  const mt = M()
  const desks = useMemo(() => Array.from({ length: 11 }, (_, i) => { const a = -1.2 + (i / 10) * 2.4; return [Math.sin(a) * 5.2, -Math.cos(a) * 5.2 + 0.6, a] as const }), [])
  const plaque = (e: AxonEvent) => (x: CanvasRenderingContext2D, W: number, H: number) => eventCard(x, W, H, e, '#2a2018', '#efe5d2', '#6b2f2a')
  const mun = useCard(512, 512, plaque(ORATORY[0]), [])
  const deb = useCard(512, 512, plaque(ORATORY[1]), [])
  return (
    <Shell w={22} d={22} h={9} floor="wood" wall="#e3d7c4">
      {desks.map(([x, z, a], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, -a, 0]}>
          <mesh geometry={box(1.4, 0.78, 0.6)} material={mt.timber} position={[0, 0.39, 0]} castShadow receiveShadow />
          <mesh position={[0, 0.84, 0.05]} rotation={[-0.5, 0, 0]}><boxGeometry args={[0.5, 0.12, 0.02]} /><meshStandardMaterial color="#efe8dc" /></mesh>
          <mesh material={mt.darkMetal} position={[0.4, 0.95, -0.1]}><cylinderGeometry args={[0.008, 0.008, 0.35, 8]} /></mesh>
        </group>))}
      <Globe />
      <Banner text="MUN" color="#6b2f2a" w={1.8} h={5} position={[-5.5, 4.2, -10.6]} />
      <Banner text="DEBATE" color="#2f4a5a" w={1.8} h={5} position={[5.5, 4.2, -10.6]} />
      {[[-2.2, mun], [2.2, deb]].map(([x, t], i) => <mesh key={i} position={[x as number, 3, -10.84]}><planeGeometry args={[3, 3]} /><meshStandardMaterial map={t as THREE.Texture} roughness={0.8} /></mesh>)}
      {[-8.5, -3, 3, 8.5].map((x) => <mesh key={x} material={mt.marble} position={[x, 4.5, -10.4]} castShadow><cylinderGeometry args={[0.35, 0.4, 9, 32]} /></mesh>)}
      <ambientLight intensity={0.18} />
      <spotLight position={[0, 8.6, 2]} target-position={[0, 1.5, 0]} angle={0.45} penumbra={0.7} intensity={90} color="#ffe8c8" castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[0, 6, -6]} intensity={24} distance={20} color="#ffdcae" />
    </Shell>
  )
}

// ---------------------------------------------------------------------------------------
// A book whose page bends as it turns (shared by the gallery and the pavilion).
function Book({ pages, position, rotation, focus }: { pages: THREE.Texture[]; position: [number, number, number]; rotation?: [number, number, number]; focus: [RoomId, string] }) {
  const PW = 0.42, PH = 0.56, N = 40
  const geo = useMemo(() => new THREE.PlaneGeometry(PW, PH, N, 1).translate(PW / 2, 0, 0), [])
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo])
  const blank = useMemo(() => new THREE.MeshStandardMaterial({ color: '#efe6d4', roughness: 0.9 }), [])
  const mk = () => new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.FrontSide })
  const m = useMemo(() => ({ left: mk(), right: mk(), front: mk(), back: new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.BackSide }) }), [])
  const [spread, setSpread] = useState(0)
  const turn = useRef({ x: 0, v: 0, on: false })
  const max = Math.floor((pages.length - 1) / 2)
  const tex = (i: number) => pages[i] ?? null
  const setMap = (mat: THREE.MeshStandardMaterial, t: THREE.Texture | null, flip = false) => {
    if (t && flip) { const c = t.clone(); c.repeat.x = -1; c.offset.x = 1; c.needsUpdate = true; t = c }
    if (mat.map !== t) { mat.map = t; mat.color.set(t ? '#ffffff' : '#efe6d4'); mat.needsUpdate = true }
  }
  useFrame((_, dt) => {
    const T = turn.current
    const on = T.on
    setMap(m.left, tex(spread * 2))
    setMap(m.right, tex(on ? spread * 2 + 3 : spread * 2 + 1))
    setMap(m.front, tex(spread * 2 + 1)); setMap(m.back, tex(spread * 2 + 2), true)
    if (!on) return
    const th = spring(T, 1, 24, Math.min(dt, 0.04), 8) * Math.PI
    const p = geo.attributes.position as THREE.BufferAttribute
    const bend = Math.sin(th) * 0.9
    for (let row = 0; row < 2; row++) {
      let px = 0, py = 0
      for (let i = 0; i <= N; i++) {
        const k = row * (N + 1) + i
        if (i > 0) { const a = Math.min(Math.PI, th + bend * (i / N) * (1 - th / Math.PI)); px += Math.cos(a) * (PW / N); py += Math.sin(a) * (PW / N) }
        p.setXYZ(k, px, base[k * 3 + 1], py + 0.002)
      }
    }
    p.needsUpdate = true; geo.computeVertexNormals()
    if (T.x > 0.995) { T.on = false; T.x = 0; T.v = 0; (geo.attributes.position.array as Float32Array).set(base); p.needsUpdate = true; setSpread((s) => s + 1) }
  })
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (useWorld.getState().focus !== focus[1]) { focusTo(focus[0], focus[1]); return }
    if (turn.current.on) return
    if (spread >= max) { setSpread(0); return }
    turn.current.on = true
  }
  const mt = M()
  return (
    <group position={position} rotation={rotation} onClick={click} {...hover}>
      <mesh geometry={box(PW * 2 + 0.06, 0.03, PH + 0.04)} material={mt.timber} position={[0, -0.016, 0]} castShadow />
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <mesh material={m.left} position={[-PW / 2, 0, 0.001]}><planeGeometry args={[PW, PH]} /></mesh>
        <mesh material={m.right} position={[PW / 2, 0, 0.001]}><planeGeometry args={[PW, PH]} /></mesh>
        <mesh geometry={geo} material={m.front} position={[0, 0, 0.002]} />
        <mesh geometry={geo} material={m.back} position={[0, 0, 0.002]} />
        <mesh geometry={geo} material={blank} visible={false} />
      </group>
    </group>
  )
}
function pageTex(draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) {
  const c = document.createElement('canvas'); c.width = 420; c.height = 560; const x = c.getContext('2d')!
  x.fillStyle = '#f4ecdc'; x.fillRect(0, 0, 420, 560); draw(x, 420, 560)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
const textPage = (title: string, body: string, foot = '') => pageTex((x, W, H) => {
  x.fillStyle = '#2a2018'; x.font = '600 34px Georgia, serif'; let y = wrap(x, title, 30, 66, W - 60, 38)
  x.font = '19px Georgia, serif'; x.fillStyle = '#3a3026'; wrap(x, body, 30, y + 16, W - 60, 26)
  x.fillStyle = '#8a7a6a'; x.font = '15px sans-serif'; x.fillText(foot, 30, H - 26)
})

// ---------------------------------------------------------------------------------------
// The creative gallery: Meraki entries as Polaroids that develop when you look at them.
const DEV = /* glsl */ `
  uniform sampler2D map; uniform float uDev; varying vec2 vUv;
  void main(){ vec3 c = texture2D(map, vUv).rgb; float l = dot(c, vec3(0.3,0.59,0.11));
    float d = clamp(uDev * 1.6 - (1.0 - l) * 0.6, 0.0, 1.0);
    vec3 latent = vec3(0.16, 0.19, 0.18) + vec3(0.02, 0.05, 0.05) * l;
    vec3 mid = mix(latent, vec3(l * 0.9, l * 0.95, l * 1.05), smoothstep(0.0, 0.5, d));
    gl_FragColor = vec4(mix(mid, c, smoothstep(0.4, 1.0, d)), 1.0);
    #include <colorspace_fragment>
  }`
const COVERS = ['meraki', 'oratory', 'scientific', 'workshops', 'conference', 'concourse', 'hospitality']
function Polaroid({ e, i, x, y }: { e: AxonEvent; i: number; x: number; y: number }) {
  const photo = useMemo(() => { const t = new THREE.TextureLoader().load(`assets/covers/${COVERS[i % COVERS.length]}.jpg`); t.colorSpace = THREE.SRGBColorSpace; return t }, [i])
  const mat = useMemo(() => new THREE.ShaderMaterial({ uniforms: { map: { value: photo }, uDev: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: DEV }), [photo])
  const caption = useCard(512, 160, (c, W) => {
    c.fillStyle = '#f7f3ea'; c.fillRect(0, 0, W, 160); c.fillStyle = '#2a2018'; c.font = '600 34px Georgia, serif'; c.fillText(e.name, 24, 58)
    c.font = '22px sans-serif'; c.fillStyle = '#5a4a3a'; c.fillText(`${e.kind} · ${feeText(e)}`, 24, 98); c.fillText(e.deadline || '', 24, 130)
  }, [e.id])
  const hot = useRef(false)
  useFrame((_, dt) => { const f = useWorld.getState().focus; const target = hot.current || f === 'wall' ? 1 : mat.uniforms.uDev.value > 0.98 ? 1 : 0; mat.uniforms.uDev.value = THREE.MathUtils.damp(mat.uniforms.uDev.value, target, 0.6, dt) })
  const rot = ((i * 37) % 7 - 3) * 0.02
  return (
    <group position={[x, y, -6.9]} rotation={[0, 0, rot]} onPointerOver={(ev) => { ev.stopPropagation(); hot.current = true }} onClick={(ev) => { ev.stopPropagation(); hot.current = true; focusTo('gallery', 'wall') }}>
      <mesh position={[0, -0.06, -0.005]} castShadow><boxGeometry args={[0.9, 1.08, 0.01]} /><meshStandardMaterial color="#f7f3ea" roughness={0.7} /></mesh>
      <mesh material={mat} position={[0, 0.04, 0.002]}><planeGeometry args={[0.78, 0.78]} /></mesh>
      <mesh position={[0, -0.47, 0.002]}><planeGeometry args={[0.78, 0.24]} /><meshBasicMaterial map={caption} toneMapped={false} /></mesh>
    </group>
  )
}
export function Gallery() {
  const pages = useMemo(() => [
    textPage('Meraki', 'Seven online art and writing events. No delegate pass is needed.', 'AXON ’26'),
    ...MERAKI.map((e, i) => textPage(e.name, `${e.kind}${e.tagline ? '\n' + e.tagline : ''}\n\n${feeText(e)}\n${e.prize || ''}\n\n${(e.rules || []).slice(0, 3).join('\n')}`, `Brochure p${e.page} · ${i + 1}/${MERAKI.length}`)),
  ], [])
  return (
    <Shell w={18} d={14} h={6} floor="wood" wall="#f3efe7">
      {MERAKI.map((e, i) => <Polaroid key={e.id} e={e} i={i} x={-3.9 + (i % 4) * 2.6 + (i >= 4 ? 1.3 : 0)} y={i < 4 ? 2.6 : 1.3} />)}
      <Text font={SERIF} fontSize={0.42} color="#3b2c1f" position={[0, 4.4, -6.84]} anchorX="center">Meraki</Text>
      <Text font={SANS} fontSize={0.14} color="#5a4a3a" position={[0, 3.95, -6.84]} anchorX="center">Prints develop as you look at them. {MERAKI[0].deadline}.</Text>
      <mesh geometry={box(1.4, 0.95, 0.9)} material={M().timber} position={[4.4, 0.475, -0.6]} castShadow receiveShadow />
      <Book pages={pages} position={[4.4, 0.97, -0.6]} focus={['gallery', 'book']} />
      <Model url="painted_wooden_bench.glb" w={1.8} position={[-2, 0, 1.5]} />
      <Model url="potted_plant_02.glb" h={1.5} position={[-8, 0, -6]} />
      {[-4.5, 0, 4.5].map((x) => <spotLight key={x} position={[x, 5.8, -3]} target-position={[x, 2, -7]} angle={0.5} penumbra={0.8} intensity={30} color="#fff3e2" />)}
      <ambientLight intensity={0.3} />
      <pointLight position={[0, 5, 3]} intensity={16} distance={20} color="#ffeedd" castShadow />
    </Shell>
  )
}

// ---------------------------------------------------------------------------------------
// The visitor pavilion: a model of the campus you can turn and use to travel, a ticket
// printer that prints a clearly marked preview slip, and the hospitality boards.
function CampusModel() {
  const g = useRef<THREE.Group>(null)
  const st = useRef({ drag: false, x: 0, v: 0 })
  useFrame((_, dt) => { if (!g.current) return; if (!st.current.drag) st.current.v *= Math.exp(-dt * 1.5); g.current.rotation.y += st.current.v * dt })
  const mt = M()
  return (
    <group position={[0, 0, 0]}>
      <mesh geometry={box(2.6, 0.9, 2.6)} material={mt.timber} position={[0, 0.45, 0]} castShadow receiveShadow />
      <group ref={g} position={[0, 0.92, 0]}
        onPointerDown={(e) => { e.stopPropagation(); st.current.drag = true; st.current.x = e.clientX; if (useWorld.getState().focus !== 'model') focusTo('pavilion', 'model') }}
        onPointerMove={(e) => { if (!st.current.drag) return; const dx = e.clientX - st.current.x; st.current.x = e.clientX; g.current!.rotation.y += dx * 0.01; st.current.v = dx * 0.5 }}
        onPointerUp={() => { st.current.drag = false }} onPointerLeave={() => { st.current.drag = false }}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[1.2, 64]} /><meshStandardMaterial color="#6f7d4e" roughness={0.95} /></mesh>
        <mesh position={[0, 0.06, 0]} castShadow><cylinderGeometry args={[0.38, 0.38, 0.12, 48, 1, true]} /><meshStandardMaterial color="#d8c8b0" side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.2, 32]} /><meshStandardMaterial color="#7a9aa8" metalness={0.5} roughness={0.2} /></mesh>
        {DESTS.map((d) => {
          const r = 0.9, x = Math.cos(d.angle) * r, z = -Math.sin(d.angle) * r
          return (
            <group key={d.id} position={[x, 0, z]} onClick={(e) => { e.stopPropagation(); const W = useWorld.getState(); W.request('out'); W.go(d.id, true) }}
              onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}>
              <mesh position={[0, 0.07, 0]} castShadow><boxGeometry args={[0.2, 0.14, 0.2]} /><meshStandardMaterial color={d.color} roughness={0.6} /></mesh>
              <Text font={SANS} fontSize={0.045} color="#1d1712" position={[0, 0.2, 0]} anchorX="center" rotation={[-Math.PI / 2.6, 0, 0]}>{d.title}</Text>
            </group>
          )
        })}
      </group>
      <Text font={SANS} fontSize={0.05} color="#efe2cc" position={[0, 0.6, 1.31]} anchorX="center" letterSpacing={0.15}>DRAG TO TURN · SELECT A BUILDING TO GO THERE</Text>
    </group>
  )
}
function TicketPrinter() {
  const ticket = useCard(256, 512, (c, W, H) => {
    c.fillStyle = '#f6f1e4'; c.fillRect(0, 0, W, H)
    c.fillStyle = '#2a2018'; c.font = '600 30px Georgia, serif'; c.fillText('AXON ’26', 22, 52)
    c.font = '17px sans-serif'; c.fillText('PSGIMS&R, Coimbatore', 22, 80)
    c.fillText(`${DAYS[0].date} – ${DAYS[2].date} 2026`, 22, 104)
    c.fillStyle = '#a3241c'; c.font = '600 24px sans-serif'; c.fillText('PREVIEW', 22, 170); c.fillText('NOT A PASS', 22, 200)
    c.fillStyle = '#3a3026'; c.font = '16px sans-serif'; wrap(c, 'This slip is printed by the 3D preview. It is not a registration, a ticket or a delegate ID. Register on axonpsg.org.', 22, 240, W - 44, 22)
    c.setLineDash([6, 6]); c.strokeStyle = '#9a8a7a'; c.beginPath(); c.moveTo(0, H - 60); c.lineTo(W, H - 60); c.stroke()
  })
  const out = useRef({ x: 0, v: 0 }), torn = useRef({ x: 0, v: 0 })
  const [state, setState] = useState<'idle' | 'printed' | 'torn'>('idle')
  const t = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    const k = Math.min(dt, 0.04)
    const o = spring(out.current, state === 'idle' ? 0 : 1, 12, k, 7)
    const tr = spring(torn.current, state === 'torn' ? 1 : 0, 8, k, 5)
    if (t.current) { t.current.position.set(0, 1.22 - o * 0.0 - tr * 0.5, 0.26 + o * 0.22 + tr * 0.25); t.current.rotation.set(-1.2 + o * 0.6 - tr * 0.6, tr * 0.6, tr * 0.4); t.current.scale.y = Math.max(0.02, o) }
  })
  const mt = M()
  return (
    <group position={[-5.8, 0, -1.8]} rotation={[0, 0.5, 0]}>
      <mesh geometry={box(0.8, 1.1, 0.6)} position={[0, 0.55, 0]} castShadow receiveShadow><meshStandardMaterial color="#d7d0c3" roughness={0.5} /></mesh>
      <mesh geometry={box(0.8, 0.25, 0.5)} position={[0, 1.22, -0.03]} castShadow><meshStandardMaterial color="#c9c1b2" roughness={0.5} /></mesh>
      <mesh material={mt.darkMetal} position={[0, 1.2, 0.235]}><boxGeometry args={[0.36, 0.02, 0.03]} /></mesh>
      <mesh position={[0.26, 1.0, 0.31]} onClick={(e) => { e.stopPropagation(); if (useWorld.getState().focus !== 'printer') focusTo('pavilion', 'printer'); setState('printed'); torn.current.x = 0 }} {...hover}>
        <cylinderGeometry args={[0.05, 0.05, 0.03, 24]} /><meshStandardMaterial color="#5e7a4a" emissive="#5e7a4a" emissiveIntensity={0.4} />
      </mesh>
      <Text font={SANS} fontSize={0.035} color="#3a3026" position={[0.26, 0.92, 0.31]} anchorX="center">PRINT</Text>
      <group ref={t} onClick={(e) => { e.stopPropagation(); setState((s) => (s === 'printed' ? 'torn' : 'idle')) }} {...hover}>
        <mesh position={[0, -0.17, 0]}><planeGeometry args={[0.17, 0.34]} /><meshStandardMaterial map={ticket} side={THREE.DoubleSide} roughness={0.85} /></mesh>
      </group>
      <Text font={SANS} fontSize={0.04} color="#3a3026" position={[0, 0.7, 0.31]} anchorX="center" maxWidth={0.7} textAlign="center">Print a preview slip, then pull it to tear it off. It is not a pass.</Text>
    </group>
  )
}
export function Pavilion() {
  const boards = [
    useCard(512, 640, (c, W, H) => { c.fillStyle = '#21312a'; c.fillRect(0, 0, W, H); c.fillStyle = '#e9e2cf'; c.font = '600 40px Georgia, serif'; c.fillText('Getting here', 30, 64); c.font = '20px sans-serif'; let y = 110; for (const t of HOSPITALITY.travel) { c.fillStyle = '#e9c48d'; c.fillText(t.mode, 30, y); c.fillStyle = '#e9e2cf'; y = wrap(c, `${t.place}  ${t.dist}  ${t.time}`, 30, y + 28, W - 60, 26) + 18 } }),
    useCard(512, 640, (c, W, H) => { c.fillStyle = '#21312a'; c.fillRect(0, 0, W, H); c.fillStyle = '#e9e2cf'; c.font = '600 40px Georgia, serif'; c.fillText('Stay', 30, 64); c.font = '20px sans-serif'; let y = 110; for (const t of HOSPITALITY.stay) y = wrap(c, '· ' + t, 30, y, W - 60, 27) + 8 }),
    useCard(512, 640, (c, W, H) => { c.fillStyle = '#21312a'; c.fillRect(0, 0, W, H); c.fillStyle = '#e9e2cf'; c.font = '600 40px Georgia, serif'; c.fillText('Food', 30, 64); c.font = '20px sans-serif'; let y = wrap(c, HOSPITALITY.food, 30, 110, W - 60, 27) + 30; c.font = '600 26px Georgia, serif'; c.fillText('Nearby', 30, y); c.font = '19px sans-serif'; y += 34; for (const p of HOSPITALITY.places) y = wrap(c, `${p.name}: ${p.note}`, 30, y, W - 60, 25) + 6 }),
  ]
  const brochure = useMemo(() => [
    textPage('AXON ’26', `PSG Institute of Medical Sciences & Research, Coimbatore.\n${DAYS.map((d) => d.label + ' ' + d.date).join('\n')}`, 'Visitor Pavilion'),
    ...DESTS.slice(0, 7).map((d) => textPage(d.title, d.world, 'Select a building on the model to travel there')),
  ], [])
  return (
    <Shell w={18} d={14} h={6.5} floor="wood" wall="#efe6d8">
      <CampusModel />
      <TicketPrinter />
      {boards.map((t, i) => <group key={i} position={[4.6 + i * 1.3, 1.8, -6.84]}><mesh><planeGeometry args={[1.15, 1.44]} /><meshStandardMaterial map={t} roughness={0.8} /></mesh><mesh geometry={box(1.25, 1.54, 0.04)} material={M().timber} position={[0, 0, -0.03]} /></group>)}
      <mesh position={[5.9, 0.6, -6.84]} onClick={(e) => { e.stopPropagation(); focusTo('pavilion', 'boards') }}><planeGeometry args={[4, 0.3]} /><meshBasicMaterial transparent opacity={0} /></mesh>
      <mesh geometry={box(1.2, 0.85, 0.8)} material={M().timber} position={[-2.6, 0.425, 2.1]} castShadow />
      <Book pages={brochure} position={[-2.6, 0.87, 2.1]} rotation={[0, 0.3, 0]} focus={['pavilion', 'brochure']} />
      <Model url="potted_plant_02.glb" h={1.7} position={[-8, 0, -6]} />
      <Model url="fern_02.glb" h={0.9} position={[8, 0, 5.5]} />
      <Model url="painted_wooden_bench.glb" w={1.8} position={[4, 0, 3]} rotation={[0, -0.4, 0]} />
      <ambientLight intensity={0.25} />
      <spotLight position={[0, 6.2, 1]} target-position={[0, 1, 0]} angle={0.5} penumbra={0.8} intensity={50} color="#fff0da" castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[4, 5, -3]} intensity={16} distance={14} color="#ffe4c0" />
    </Shell>
  )
}
