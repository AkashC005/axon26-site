// Registration — a delegate pass feeds out of a card printer, lifts free and turns to show its
// embossed, foil-stamped face. Purely decorative: it shows no name, no booking and no payment.
import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { PerspectiveCamera, RoundedBox, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { FONT, io3, mix, out5, seg, useCanvasTexture } from '../util3d'

const CW = 1.0, CH = 1.56

export function Pass({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3)
  const narrow = useNarrow()
  const clock = useClock()
  const emb = useLoader(THREE.TextureLoader, 'assets/emblem.png')
  const face = useCanvasTexture(640, 1000, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0f2a2b'); g.addColorStop(1, '#071516'); c.fillStyle = g; c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(201,167,124,.55)'; c.lineWidth = 3; c.strokeRect(28, 28, w - 56, h - 56)
    c.fillStyle = '#c9a77c'; c.font = `24px ${FONT.mono}`; c.textAlign = 'center'; c.fillText('DELEGATE', w / 2, 600)
    c.fillStyle = '#efe9df'; c.font = `92px ${FONT.display}`; c.fillText('AXON ’26', w / 2, 700)
    c.fillStyle = 'rgba(239,233,223,.7)'; c.font = `italic 30px ${FONT.display}`; c.fillText('Redefining Care', w / 2, 752)
    c.fillStyle = 'rgba(239,233,223,.55)'; c.font = `20px ${FONT.mono}`; c.fillText('21 – 23 MAY 2026 · PSG IMSR', w / 2, 860)
    c.fillStyle = 'rgba(201,167,124,.35)'; for (let i = 0; i < 34; i++) c.fillRect(120 + i * 12, 900, i % 3 ? 4 : 7, 46)
  })
  const cardMat = useMemo(() => new THREE.MeshPhysicalMaterial({ map: face, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.25 }), [face])
  const edge = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9cdb8', roughness: 0.5 }), [])
  // the emblem stamped in foil and raised off the card: its alpha drives both colour and relief
  const foil = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#d8b07a', metalness: 1, roughness: 0.22, alphaMap: emb, transparent: true, bumpMap: emb, bumpScale: 4, alphaTest: 0.35 }), [emb])
  const body = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#1d2526', roughness: 0.35, metalness: 0.2, clearcoat: 0.6 }), [])
  const slot = useMemo(() => new THREE.MeshBasicMaterial({ color: '#050707' }), [])
  const led = useMemo(() => new THREE.MeshBasicMaterial({ color: '#8fe3d6', toneMapped: false }), [])

  const card = useRef<THREE.Group>(null), printer = useRef<THREE.Group>(null), cam = useRef<THREE.PerspectiveCamera>(null)

  useFrame((s) => {
    const v = p.current, t = clock(s)
    const feed = io3(seg(0.12, 0.45, v)), lift = out5(seg(0.48, 0.68, v)), turn = io3(seg(0.55, 0.8, v))
    if (card.current) {
      // feeds out of the slot flat, then rises and turns to face the viewer
      card.current.position.set(mix(0, 0.35, lift), mix(0.36, 1.25, lift) + Math.sin(t * 0.8) * 0.02 * lift, mix(-0.9 + feed * 1.15, 0.6, lift))
      card.current.rotation.set(mix(-Math.PI / 2, -0.08, turn), mix(0, -0.35, turn) + Math.sin(t * 0.4) * 0.05 * turn, mix(0, 0.04, turn))
      card.current.visible = v > 0.1
    }
    led.color.setHSL(0.47, 0.6, feed > 0 && feed < 1 ? 0.55 + 0.2 * Math.sin(t * 12) : 0.45)
    if (printer.current) { printer.current.position.y = mix(-0.4, 0, out5(seg(0, 0.12, v))) - io3(seg(0.75, 1, v)) * 0.25; printer.current.rotation.y = -0.3 }
    if (cam.current) {
      const k = io3(v)
      cam.current.position.set(mix(1.6, 0.6, k), mix(2.4, 1.5, k), mix(4.2, 3.8, k))
      cam.current.lookAt(narrow ? 0 : mix(-0.9, -0.8, k), mix(0.2, 0.9, k), 0)
    }
  })

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={narrow ? 46 : 36} position={[1.6, 2.4, 4.2]} />
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={3} color="#fff1dd" position={[2, 3, 3]} scale={[4, 2, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#8fe3d6" position={[-3, 1, 2]} scale={[1.5, 4, 1]} />
      </Environment>
      <ambientLight intensity={0.25} />
      <directionalLight position={[2, 4, 3]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <group ref={printer}>
        <RoundedBox args={[1.5, 0.5, 1.3]} radius={0.08} position={[0, 0.25, -0.5]} material={body} castShadow receiveShadow />
        <mesh position={[0, 0.36, 0.152]} material={slot}><boxGeometry args={[1.12, 0.035, 0.02]} /></mesh>
        <mesh position={[0.6, 0.42, 0.16]} material={led}><sphereGeometry args={[0.018, 12, 12]} /></mesh>
      </group>
      <group ref={card}>
        <RoundedBox args={[CW, CH, 0.014]} radius={0.006} smoothness={3} material={edge} castShadow />
        <mesh position={[0, 0, 0.0075]} material={cardMat}><planeGeometry args={[CW, CH]} /></mesh>
        <mesh position={[0, 0.3, 0.0085]} material={foil}><planeGeometry args={[0.5, 0.5 * 568 / 520]} /></mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[10, 10]} /><shadowMaterial transparent opacity={0.3} /></mesh>
    </>
  )
}
