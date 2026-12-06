// Concept C — The Living Brochure. The brochure's own artwork, printed on paper and stood up
// as a lit diorama: deckled sheets, cast shadows, the cover building glowing behind.
import { useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CameraDrift, Medallion, Post, Rig, useT } from '../three'

let fibre: THREE.CanvasTexture | null = null
function fibreMap() {
  if (fibre) return fibre
  const c = document.createElement('canvas'); c.width = c.height = 256
  const x = c.getContext('2d')!, img = x.createImageData(256, 256)
  for (let i = 0; i < 256 * 256; i++) { const v = 128 + (Math.random() - 0.5) * 30; img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = 255 }
  x.putImageData(img, 0, 0)
  fibre = new THREE.CanvasTexture(c); fibre.wrapS = fibre.wrapT = THREE.RepeatWrapping; fibre.repeat.set(3, 3)
  return fibre
}

/** A torn/deckled edge mask, different for every seed. */
function deckle(seed: number, aspect: number, rough = 1) {
  const W = 512, H = Math.round(512 / aspect)
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d')!
  let s = seed * 9301 + 49297
  const R = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  const m = 6 * rough, pts: [number, number][] = []
  const edge = (x0: number, y0: number, x1: number, y1: number) => { const n = 40; for (let i = 0; i < n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + (R() - 0.5) * m * (y0 === y1 ? 0 : 1), y0 + (y1 - y0) * t + (R() - 0.5) * m * (x0 === x1 ? 0 : 1)]) } }
  edge(m, m, W - m, m); edge(W - m, m, W - m, H - m); edge(W - m, H - m, m, H - m); edge(m, H - m, m, m)
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill()
  return new THREE.CanvasTexture(c)
}

/** One printed sheet with a gentle curl. `curl` bends it along x. */
export function Sheet({ src, w = 1, seed = 1, curl = 0.06, rough = 1, color = '#ffffff', emissive = 0, ...rest }: { src: string; w?: number; seed?: number; curl?: number; rough?: number; color?: string; emissive?: number } & JSX.IntrinsicElements['group']) {
  const map = useLoader(THREE.TextureLoader, src)
  const aspect = map.image ? map.image.width / map.image.height : 0.64
  const h = w / aspect
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 24, 24), p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w; p.setZ(i, Math.cos(x * Math.PI) * curl * w - curl * w + (p.getY(i) / h) ** 2 * curl * 0.3) }
    g.computeVertexNormals(); return g
  }, [w, h, curl])
  const mat = useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
    return new THREE.MeshStandardMaterial({ map, alphaMap: deckle(seed, aspect, rough), alphaTest: 0.5, roughness: 0.82, normalMap: fibreMap(), normalScale: new THREE.Vector2(0.25, 0.25), side: THREE.DoubleSide, color, emissive: new THREE.Color('#ffffff'), emissiveMap: emissive ? map : null, emissiveIntensity: emissive })
  }, [map, seed, aspect, rough, color, emissive])
  return <group {...rest}><mesh geometry={geo} material={mat} castShadow receiveShadow /></group>
}

/** A hand-cut paper ribbon that undulates slowly. */
function Ribbon({ color, len = 3, width = 0.16, phase = 0, ...rest }: { color: string; len?: number; width?: number; phase?: number } & JSX.IntrinsicElements['group']) {
  const geo = useMemo(() => new THREE.PlaneGeometry(len, width, 80, 1), [len, width])
  const base = useMemo(() => Float32Array.from((geo.attributes.position as THREE.BufferAttribute).array), [geo])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide, normalMap: fibreMap(), normalScale: new THREE.Vector2(0.2, 0.2) }), [color])
  const t = useT()
  useFrame((s) => {
    const p = geo.attributes.position as THREE.BufferAttribute, k = t(s) * 0.35 + phase
    for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.setZ(i, Math.sin(x * 1.6 + k) * 0.18 + Math.sin(x * 3.1 - k * 0.7) * 0.05); p.setY(i, base[i * 3 + 1] + Math.cos(x * 1.2 + k) * 0.08) }
    p.needsUpdate = true; geo.computeVertexNormals()
  })
  return <group {...rest}><mesh geometry={geo} material={mat} castShadow receiveShadow /></group>
}

function Float({ children, seed = 0, amp = 0.05, speed = 0.3 }: { children: React.ReactNode; seed?: number; amp?: number; speed?: number }) {
  const g = useRef<THREE.Group>(null)
  const t = useT()
  useFrame((s) => {
    if (!g.current) return
    const k = t(s) * speed + seed * 1.7
    g.current.position.y = Math.sin(k) * amp
    g.current.rotation.z = Math.sin(k * 0.8) * 0.03
    g.current.rotation.y = Math.sin(k * 0.6) * 0.06
  })
  return <group ref={g}>{children}</group>
}

const P = (n: number) => `assets/cine/pages/p${String(n).padStart(2, '0')}.webp`

function Frame({ children }: { children: React.ReactNode }) {
  const size = useThree((s) => s.size)
  const narrow = size.width / size.height < 0.85
  return <group position={narrow ? [0, 0.6, 0] : [1.25, 0, 0]} scale={narrow ? 0.8 : 1}>{children}</group>
}

/** HERO — the brochure cover rebuilt as a paper diorama. The illuminated building stands as a
 *  printed cut-out; the bronze medallion hangs in front of it; event posters float as sheets. */
export function HeroC() {
  return (
    <>
      <color attach="background" args={['#0f1424']} />
      <fog attach="fog" args={['#0f1424', 7, 16]} />
      <Rig look="paper" />
      <ambientLight intensity={0.25} color="#9fb3d6" />
      <spotLight position={[-3, 4.5, 4]} angle={0.55} penumbra={0.9} intensity={70} color="#ffe0b5" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
      <spotLight position={[3.5, 1, 2]} angle={0.6} penumbra={1} intensity={18} color="#8fb5d8" />
      <Frame>
        {/* Back: night sky paper and the cover building. */}
        <Sheet src="assets/building.jpg" w={2.9} seed={3} curl={0.02} rough={1.4} position={[0, 0.05, -1.2]} emissive={0.55} />
        <Sheet src={P(1)} w={4.6} seed={9} curl={0.01} rough={0.6} position={[0, 0.1, -2.4]} color="#5b6787" />
        {/* Middle: the medallion in front of the facade, as on the cover. */}
        <Float seed={1} amp={0.03} speed={0.2}><group position={[0.05, 0.25, -0.35]} rotation-y={-0.12}><Medallion radius={0.55} look="bronze" segments={256} /></group></Float>
        {/* Front: posters as loose sheets, each casting onto the layer behind. */}
        <Float seed={2}><Sheet src={P(13)} w={0.85} seed={11} position={[-1.65, -0.55, 0.35]} rotation={[0, 0.32, 0.08]} /></Float>
        <Float seed={3}><Sheet src={P(31)} w={0.78} seed={12} position={[1.62, 0.65, 0.2]} rotation={[0, -0.35, -0.06]} /></Float>
        <Float seed={4}><Sheet src={P(50)} w={0.72} seed={13} position={[1.45, -0.95, 0.75]} rotation={[0, -0.25, 0.1]} /></Float>
        <Float seed={5}><Sheet src={P(36)} w={0.7} seed={14} position={[-1.5, 0.95, -0.2]} rotation={[0, 0.3, -0.12]} /></Float>
        <Ribbon color="#e9b23b" position={[-0.4, -1.25, 0.6]} rotation-z={0.12} phase={0} />
        <Ribbon color="#d66a4a" len={2.4} width={0.11} position={[0.6, 1.45, 0.3]} rotation-z={-0.08} phase={1.4} />
        <Ribbon color="#3e8f8b" len={2.2} width={0.09} position={[0.2, -1.5, 0.15]} rotation-z={0.04} phase={2.6} />
      </Frame>
      <CameraDrift from={[-0.35, 0.15, 5.4]} to={[0.35, 0.05, 5.1]} target={[0.6, 0.05, 0]} period={40} narrow={{ from: [0, 0.4, 7.4], target: [0, 0.35, 0] }} />
      <Post bloom={0.45} threshold={0.8} vignette={0.55} ao={false} />
    </>
  )
}

/** MERAKI — the seven Meraki posters drifting over the Meraki yellow, paper casting on paper. */
export function MerakiC() {
  const pages = [52, 53, 54, 55, 56, 57, 58]
  const pos: [number, number, number, number][] = [[-1.9, 0.45, 0.1, 0.12], [-0.95, -0.35, 0.5, -0.08], [0, 0.4, 0.25, 0.05], [0.95, -0.3, 0.6, -0.1], [1.9, 0.5, 0.15, 0.09], [-0.5, 1.2, -0.3, -0.04], [0.55, -1.2, 0.0, 0.07]]
  return (
    <>
      <color attach="background" args={['#f2b621']} />
      <Rig look="day" />
      <hemisphereLight args={['#fff6e0', '#e3a51d', 0.7]} />
      <directionalLight position={[-3, 4, 5]} intensity={3.2} color="#fff2dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.0005} />
      <mesh position-z={-0.6} receiveShadow><planeGeometry args={[30, 20]} /><meshStandardMaterial color="#f2b621" roughness={0.9} normalMap={fibreMap()} normalScale={new THREE.Vector2(0.15, 0.15)} /></mesh>
      {pages.map((p, i) => (
        <Float key={p} seed={i} amp={0.06} speed={0.25}>
          <Sheet src={P(p)} w={0.82} seed={20 + i} curl={0.05} position={[pos[i][0], pos[i][1], pos[i][2]]} rotation={[0, 0, pos[i][3]]} />
        </Float>
      ))}
      <CameraDrift from={[-0.2, 0, 5.2]} to={[0.2, 0.05, 5.0]} target={[0, 0, 0]} period={40} narrow={{ from: [0, 0, 8.2], target: [0, 0, 0] }} />
      <Post bloom={0.05} threshold={0.98} vignette={0.3} ao={false} />
    </>
  )
}
