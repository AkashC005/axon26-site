// Conference — the main auditorium builds itself. Stepped rows rise out of the floor one after
// another with their seats, the wall fins lift into place, the stage lights come on one at a time
// and the presentation screen unrolls, while the camera travels from the back of the hall to the stage.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CONFERENCE } from '../../data/axon'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { beamMaterial, FONT, io3, mix, out5, seg, ss, useCanvasTexture } from '../util3d'

const ROWS = 8, PER = 20, FINS = 9, SPAN = 0.62, R0 = 4.4, DR = 0.95, RISE = 0.3
const UP = new THREE.Vector3(0, 1, 0)

function useScreen() {
  return useCanvasTexture(1600, 900, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0d2224'); g.addColorStop(1, '#071718'); c.fillStyle = g; c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(143,227,214,.25)'; c.lineWidth = 2; c.strokeRect(40, 40, w - 80, h - 80)
    c.fillStyle = '#8fe3d6'; c.font = `26px ${FONT.mono}`; c.fillText('AXON ’26 · CONFERENCE · MAIN AUDITORIUM', 100, 120)
    let y = 260
    CONFERENCE.forEach((e) => {
      c.fillStyle = '#e2b07a'; c.font = `22px ${FONT.mono}`; c.fillText(e.kind.toUpperCase(), 100, y)
      c.fillStyle = '#ece9e1'; c.font = `72px ${FONT.display}`; c.fillText(e.name, 100, y + 78)
      c.fillStyle = 'rgba(236,233,225,.62)'; c.font = `italic 30px ${FONT.display}`; c.fillText(e.tagline || '', 100, y + 124)
      y += 205
    })
  })
}

export function Auditorium({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3)
  const narrow = useNarrow()
  const clock = useClock()
  const screenTex = useScreen()

  const seats = useMemo(() => {
    const g = mergeGeometries([
      new THREE.BoxGeometry(0.44, 0.09, 0.42).translate(0, 0.42, 0),
      new THREE.BoxGeometry(0.44, 0.52, 0.08).translate(0, 0.72, -0.2),
      new THREE.BoxGeometry(0.07, 0.42, 0.07).translate(0, 0.21, 0),
    ].map((x) => x.toNonIndexed()))!
    const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#9c3a2e', roughness: 0.62 }), ROWS * PER)
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false
    return mesh
  }, [])
  // stepped platforms: a flat arc per row, with a thin riser
  const steps = useMemo(() => Array.from({ length: ROWS }, (_, r) => {
    const a = R0 + r * DR - DR * 0.5, b = a + DR
    const top = new THREE.RingGeometry(a, b, 48, 1, -Math.PI / 2 - SPAN - 0.06, (SPAN + 0.06) * 2).rotateX(-Math.PI / 2)
    const riser = new THREE.CylinderGeometry(a, a, RISE, 48, 1, true, -SPAN - 0.06, (SPAN + 0.06) * 2).translate(0, -RISE / 2, 0)
    return mergeGeometries([top.toNonIndexed(), riser.toNonIndexed()])!
  }), [])
  const stepMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a463a', roughness: 0.75, side: THREE.DoubleSide }), [])
  const finMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c9a77c', roughness: 0.4, metalness: 0.35 }), [])
  const beams = useMemo(() => [0, 1, 2, 3, 4].map(() => beamMaterial('#ffe3bf', 0)), [])
  const screenMat = useMemo(() => new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }), [screenTex])
  const edgeMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffd9a8', toneMapped: false, transparent: true, opacity: 0 }), [])

  const stepRefs = useRef<(THREE.Mesh | null)[]>([]), finRefs = useRef<(THREE.Mesh | null)[]>([])
  const spots = useRef<(THREE.SpotLight | null)[]>([]), cones = useRef<(THREE.Mesh | null)[]>([])
  const screen = useRef<THREE.Mesh>(null), cam = useRef<THREE.PerspectiveCamera>(null), lectern = useRef<THREE.Group>(null)
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), s: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() }), [])

  useFrame((s) => {
    const v = p.current, t = clock(s)
    // rows rise from the front to the back, then their seats unfold
    for (let r = 0; r < ROWS; r++) {
      const k = out5(seg(0.02 + r * 0.03, 0.14 + r * 0.03, v)), y = (r + 1) * RISE
      const st = stepRefs.current[r]; if (st) { st.position.y = mix(-0.6, y, k); st.visible = k > 0.001 }
      const rad = R0 + r * DR
      for (let i = 0; i < PER; i++) {
        const a = -SPAN + (i + 0.5) / PER * SPAN * 2, d = Math.abs(i - PER / 2) * 0.004
        const ks = out5(seg(0.1 + r * 0.03 + d, 0.22 + r * 0.03 + d, v))
        tmp.e.set(0, a + Math.PI, 0); tmp.q.setFromEuler(tmp.e)
        tmp.v.set(Math.sin(a) * rad, y * k, Math.cos(a) * rad); tmp.s.set(1, Math.max(0.001, ks), 1)
        tmp.m.compose(tmp.v, tmp.q, tmp.s); seats.setMatrixAt(r * PER + i, tmp.m)
      }
    }
    seats.instanceMatrix.needsUpdate = true
    finRefs.current.forEach((f, i) => { if (f) { const k = io3(seg(0.26 + i * 0.01, 0.42 + i * 0.01, v)); f.scale.y = Math.max(0.001, k); f.position.y = 3.4 * k } })
    // stage lights, one by one, aimed at the stage with a slow drift
    spots.current.forEach((l, i) => {
      if (!l) return
      const on = ss(0.44 + i * 0.045, 0.5 + i * 0.045, v)
      l.intensity = on * 60 * (0.95 + 0.05 * Math.sin(t * 2 + i))
      l.target.position.set((i - 2) * 0.7 + Math.sin(t * 0.3 + i) * 0.25, 0.5, 0.2)
      l.target.updateMatrixWorld()
      const c = cones.current[i]
      if (c) {
        tmp.a.copy(l.position); tmp.v.copy(l.target.position).sub(tmp.a)
        const len = tmp.v.length(); c.position.copy(tmp.a).addScaledVector(tmp.v, 0.5)
        c.quaternion.setFromUnitVectors(UP, tmp.v.multiplyScalar(-1 / len)); c.scale.set(1, len / 5, 1)
      }
      beams[i].uniforms.uS.value = on * 0.16; beams[i].uniforms.uT.value = t
    })
    edgeMat.opacity = ss(0.42, 0.55, v) * 0.85
    if (screen.current) { const k = io3(seg(0.6, 0.78, v)); screen.current.scale.y = Math.max(0.001, k); screen.current.position.y = 4.9 - 1.58 * k }
    if (lectern.current) lectern.current.position.y = mix(-1.4, 0.5, out5(seg(0.38, 0.52, v)))
    // camera: from high at the back of the hall down to the front rows
    if (cam.current) {
      const k = io3(v)
      cam.current.position.set(mix(4.5, 1.4, k) + Math.sin(t * 0.1) * 0.12, mix(9, 3.6, k), mix(17, 9.6, k))
      cam.current.lookAt(narrow ? 0 : mix(-2.4, -2.6, k), mix(1.2, 2.5, k), mix(3, -0.5, k))
    }
  })

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={narrow ? 58 : 40} position={[4.5, 9, 17]} />
      <hemisphereLight args={['#d6e2ea', '#2a1a12', 0.8]} />
      <directionalLight position={[-6, 12, 10]} intensity={1.3} color="#e6ecf2" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[16, 64]} /><shadowMaterial transparent opacity={0.32} /></mesh>
      {/* stage */}
      <mesh position={[0, 0.25, 0]} receiveShadow castShadow><cylinderGeometry args={[3.4, 3.4, 0.5, 48, 1, false, -1.05, 2.1]} /><meshStandardMaterial color="#3e2c22" roughness={0.45} /></mesh>
      <mesh position={[0, 0.51, 0]} rotation-x={-Math.PI / 2} material={edgeMat}><ringGeometry args={[3.36, 3.44, 64, 1, -Math.PI / 2 - 1.05, 2.1]} /></mesh>
      {steps.map((g, r) => <mesh key={r} ref={(x) => { stepRefs.current[r] = x }} geometry={g} material={stepMat} receiveShadow castShadow />)}
      <primitive object={seats} />
      {Array.from({ length: FINS }, (_, i) => { const a = 0.55 + (i / (FINS - 1)) * 1.0, rad = 12.4; return <mesh key={i} ref={(x) => { finRefs.current[i] = x }} material={finMat} position={[Math.sin(a) * rad, 0, Math.cos(a) * rad - 3]} rotation-y={a} castShadow><boxGeometry args={[0.2, 6.8, 1]} /></mesh> })}
      <group ref={lectern} position={[1.7, 0.5, 0.9]}>
        <mesh position={[0, 0.55, 0]} castShadow><boxGeometry args={[0.7, 1.1, 0.5]} /><meshStandardMaterial color="#5a3a28" roughness={0.4} /></mesh>
        <mesh position={[0, 1.13, 0.05]} rotation-x={0.35} castShadow><boxGeometry args={[0.8, 0.05, 0.55]} /><meshStandardMaterial color="#c9a77c" metalness={0.6} roughness={0.3} /></mesh>
      </group>
      <mesh ref={screen} position={[-0.6, 3.3, -1.4]} material={screenMat}><planeGeometry args={[5.4, 3.04]} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i}>
          <spotLight ref={(l) => { spots.current[i] = l }} position={[(i - 2) * 1.5, 6.4, 3.6]} angle={0.3} penumbra={0.6} intensity={0} color="#ffe3bf" distance={16} decay={1.4} castShadow={i === 2} />
          <mesh ref={(m) => { cones.current[i] = m }} material={beams[i]}><coneGeometry args={[0.85, 5, 32, 1, true]} /></mesh>
        </group>
      ))}
    </>
  )
}
