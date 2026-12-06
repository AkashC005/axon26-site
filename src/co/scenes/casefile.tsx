// Sherlocked — a case file on a dark desk under one lamp. Scrolling opens the folder; its pages
// slide out and settle into place, curling a little as paper does; a magnifying glass drifts
// across them; the lamp swings slowly so the shadows move, and dust turns in its beam.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { useModel } from '../../world/model'
import { SHERLOCKED } from '../../data/axon'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { beamMaterial, FONT, io3, mix, out5, rng, seg, ss, useCanvasTexture, wrap } from '../util3d'

const paper = (c: CanvasRenderingContext2D, w: number, h: number, tint = '#efe6d2') => {
  c.fillStyle = tint; c.fillRect(0, 0, w, h)
  const R = rng(9)
  for (let i = 0; i < 2200; i++) { c.fillStyle = `rgba(90,70,40,${R() * 0.05})`; c.fillRect(R() * w, R() * h, 2, 2) } // fibre
  const g = c.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.8); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(80,55,20,.18)'); c.fillStyle = g; c.fillRect(0, 0, w, h)
}

function usePages() {
  const brief = useCanvasTexture(800, 1040, (c, w, h) => {
    paper(c, w, h)
    c.fillStyle = '#1f1a14'; c.font = `24px ${FONT.mono}`; c.fillText('CASE FILE 07', 60, 90)
    c.fillStyle = '#8a1f1a'; c.font = `22px ${FONT.mono}`; c.fillText('CONFIDENTIAL', w - 250, 90)
    c.fillStyle = '#1f1a14'; c.font = `78px ${FONT.display}`; c.fillText('Sherlocked', 60, 200)
    c.font = `italic 34px ${FONT.display}`; c.fillStyle = '#4a3a2a'; wrap(c, SHERLOCKED.tagline!, 60, 270, w - 120, 44)
    c.fillStyle = '#1f1a14'; c.font = `22px ${FONT.mono}`
    let y = 420
    for (const l of ['Clinical escape room', 'Saturday, May 23 · 8 am – 1 pm', SHERLOCKED.team!, ...SHERLOCKED.rules!, `Prize: ${SHERLOCKED.prize}`]) y = wrap(c, '— ' + l, 60, y, w - 120, 34) + 10
    c.strokeStyle = 'rgba(31,26,20,.25)'; c.beginPath(); c.moveTo(60, 120); c.lineTo(w - 60, 120); c.stroke()
  })
  const ecg = useCanvasTexture(1000, 420, (c, w, h) => {
    paper(c, w, h, '#f3e4e0')
    c.strokeStyle = 'rgba(200,80,80,.25)'; c.lineWidth = 1
    for (let x = 0; x < w; x += 20) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
    for (let y = 0; y < h; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
    c.strokeStyle = '#2a1414'; c.lineWidth = 3; c.beginPath()
    for (let x = 0; x < w; x++) { const ph = (x % 200) / 200; const y = h / 2 - (ph > 0.42 && ph < 0.46 ? -40 : ph > 0.46 && ph < 0.5 ? 150 : ph > 0.5 && ph < 0.54 ? -60 : ph > 0.68 && ph < 0.8 ? Math.sin((ph - 0.68) / 0.12 * Math.PI) * 30 : 0); x ? c.lineTo(x, y) : c.moveTo(x, y) }
    c.stroke(); c.fillStyle = '#2a1414'; c.font = `20px ${FONT.mono}`; c.fillText('LEAD II · STATION 3', 24, 36)
  })
  const notes = useCanvasTexture(700, 900, (c, w, h) => {
    paper(c, w, h, '#f1e9c8')
    c.strokeStyle = 'rgba(60,90,140,.35)'; for (let y = 120; y < h; y += 46) { c.beginPath(); c.moveTo(40, y); c.lineTo(w - 40, y); c.stroke() }
    c.fillStyle = '#23324d'; c.font = `italic 38px ${FONT.display}`
    let y = 108
    for (const l of ['7 rooms.', '7 bodies.', 'One final diagnosis.', 'Points for each station,', 'and for time.', '— no phones.']) { c.fillText(l, 60, y + 46); y += 92 }
    c.strokeStyle = '#8a1f1a'; c.lineWidth = 4; c.beginPath(); c.ellipse(210, 152, 130, 40, -0.05, 0, Math.PI * 2); c.stroke()
  })
  const tab = useCanvasTexture(1024, 720, (c, w, h) => {
    c.fillStyle = '#c99a5c'; c.fillRect(0, 0, w, h)
    const R = rng(4); for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(70,40,10,${R() * 0.06})`; c.fillRect(R() * w, R() * h, 3, 1) }
    c.fillStyle = 'rgba(40,20,5,.8)'; c.font = `30px ${FONT.mono}`; c.fillText('AXON ’26 · CASE 07', 70, 110)
    c.strokeStyle = 'rgba(140,30,25,.8)'; c.lineWidth = 5; c.strokeRect(w - 360, 60, 290, 80)
    c.fillStyle = 'rgba(140,30,25,.85)'; c.font = `34px ${FONT.mono}`; c.fillText('UNSOLVED', w - 330, 113)
  })
  return { brief, ecg, notes, tab }
}

/** A sheet that bends while it travels and lies flat once it lands. */
const sheetMat = (map: THREE.Texture) => {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.92 })
  const u = { uBend: { value: 0 } }; m.userData.u = u
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBend;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += uBend * (pow(uv.x - 0.5, 2.0) * 0.5 + sin(uv.y * 3.0) * 0.03);')
  }
  return m
}

const SHEETS = [
  // texture, size, final [x, z, rotY], arrival window
  { k: 'brief', w: 1.6, h: 2.08, at: [-0.15, 0.05, 0.06], win: [0.18, 0.36] },
  { k: 'ecg', w: 2.0, h: 0.84, at: [1.35, -0.85, -0.18], win: [0.3, 0.48] },
  { k: 'notes', w: 1.2, h: 1.55, at: [1.45, 0.6, 0.22], win: [0.4, 0.58] },
] as const

export function CaseFile({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3)
  const narrow = useNarrow()
  const clock = useClock()
  const tex = usePages()
  const glass = useModel('magnifying_glass_01.glb'), specs = useModel('round_spectacles.glb')
  const mats = useMemo(() => ({ brief: sheetMat(tex.brief), ecg: sheetMat(tex.ecg), notes: sheetMat(tex.notes), cover: new THREE.MeshStandardMaterial({ map: tex.tab, roughness: 0.85, side: THREE.DoubleSide }), back: new THREE.MeshStandardMaterial({ color: '#b98a50', roughness: 0.9 }) }), [tex])
  const beam = useMemo(() => beamMaterial('#ffd9a8', 0.22), [])
  const dust = useMemo(() => { const R = rng(12), n = 260, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (R() - 0.5) * 2.4; a[i * 3 + 1] = R() * 4.5; a[i * 3 + 2] = (R() - 0.5) * 2.4 } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g }, [])
  const glassModel = useMemo(() => { const s = glass.scene.clone(); s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; const mm = m.material as THREE.MeshStandardMaterial; if (mm.name?.includes('lense')) { m.material = new THREE.MeshPhysicalMaterial({ color: '#dfeff0', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1, envMapIntensity: 2 }) } } }); return s }, [glass])
  const specsModel = useMemo(() => { const s = specs.scene.clone(); s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = true }); return s }, [specs])

  const cover = useRef<THREE.Group>(null), sheets = useRef<(THREE.Mesh | null)[]>([])
  const lamp = useRef<THREE.SpotLight>(null), cone = useRef<THREE.Group>(null), cam = useRef<THREE.PerspectiveCamera>(null)
  const mag = useRef<THREE.Group>(null), dustRef = useRef<THREE.Points>(null)
  const target = useMemo(() => new THREE.Object3D(), [])

  useFrame((s) => {
    const v = p.current, t = clock(s)
    if (cover.current) cover.current.rotation.z = -io3(seg(0.08, 0.26, v)) * Math.PI * 0.97
    sheets.current.forEach((m, i) => {
      if (!m) return
      const S = SHEETS[i], k = out5(seg(S.win[0], S.win[1], v))
      m.position.set(mix(-0.2, S.at[0], k), 0.02 + i * 0.006 + Math.sin(k * Math.PI) * 0.35, mix(0.1, S.at[1], k))
      m.rotation.set(-Math.PI / 2, 0, mix(0.4, S.at[2], k))
      ;(m.material as THREE.MeshStandardMaterial).userData.u.uBend.value = Math.sin(k * Math.PI) * 0.6
      m.visible = k > 0.001
    })
    // the lamp swings a little, so the shadows breathe
    const sw = Math.sin(t * 0.35) * 0.35
    if (lamp.current) { lamp.current.position.set(sw + 0.6, 4.4, 0.4); lamp.current.intensity = mix(0, 90, ss(0.0, 0.25, v)); lamp.current.target = target }
    if (cone.current) { cone.current.position.set(sw + 0.6, 4.4, 0.4); cone.current.lookAt(0.3, 0, 0); cone.current.visible = v > 0.02; (beam.uniforms.uS.value as number) = 0.22 * ss(0.0, 0.25, v); beam.uniforms.uT.value = t }
    if (dustRef.current) { dustRef.current.rotation.y = t * 0.03; dustRef.current.position.y = Math.sin(t * 0.2) * 0.05 }
    // the glass passes across the pages
    if (mag.current) {
      const k = io3(seg(0.5, 0.95, v))
      mag.current.position.set(mix(-3.2, 2.6, k), 0.55 + Math.sin(k * Math.PI) * 0.35, mix(1.4, -0.4, k))
      mag.current.rotation.set(-1.25, 0, mix(0.9, -0.5, k) + Math.sin(t * 0.5) * 0.04)
      mag.current.visible = v > 0.48
    }
    if (cam.current) {
      const k = io3(v)
      cam.current.position.set(mix(0.3, 0.7, k) + Math.sin(t * 0.12) * 0.05, mix(3.4, narrow ? 7.6 : 5.8, k), mix(2.6, narrow ? 2.8 : 3.6, k))
      cam.current.lookAt(narrow ? 0.45 : -0.2 - (1 - k) * 0.2, 0, narrow ? 0.2 : -0.2)
    }
  })

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={narrow ? 48 : 38} position={[0, 4, 3]} />
      <primitive object={target} position={[0.3, 0, 0]} />
      <ambientLight intensity={0.05} color="#9fc4d0" />
      <spotLight ref={lamp} angle={0.62} penumbra={0.75} decay={1.6} distance={12} color="#ffd9a8" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
      <group ref={cone}><mesh material={beam} rotation-x={-Math.PI / 2} position={[0, 0, 2.2]}><coneGeometry args={[2.2, 4.4, 40, 1, true]} /></mesh></group>
      <points ref={dustRef} geometry={dust} position={[0.6, 0, 0]}><pointsMaterial size={0.012} color="#ffe6c0" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} /></points>
      <group position={[narrow ? -0.4 : 0.9, 0, 0]}>
        {/* desk */}
        <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[16, 12]} /><meshStandardMaterial color="#1c120c" roughness={0.6} /></mesh>
        {/* folder back + hinged cover (the hinge is its left edge) */}
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 0]} material={mats.back} receiveShadow><planeGeometry args={[1.9, 2.4]} /></mesh>
        <group position={[-0.95, 0.02, 0]}>
          <group ref={cover}><mesh rotation-x={-Math.PI / 2} position={[0.95, 0, 0]} material={mats.cover} castShadow><planeGeometry args={[1.9, 2.4]} /></mesh></group>
        </group>
        {SHEETS.map((S, i) => <mesh key={S.k} ref={(r) => { sheets.current[i] = r }} material={mats[S.k]} castShadow receiveShadow><planeGeometry args={[S.w, S.h, 24, 24]} /></mesh>)}
        <primitive object={specsModel} position={[-1.65, 0.0, 1.1]} rotation-y={0.7} scale={4.5} />
        <group ref={mag} scale={5}><primitive object={glassModel} /></group>
      </group>
    </>
  )
}
