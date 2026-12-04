import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { EffectComposer, Bloom, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { CameraPath, clickable, useFocus, type Pose } from '../shared/Stage'
import { scroll } from '../shared/scroll'
import { CHAPTERS, type ChapterId } from '../shared/content'
import { EVENT } from '../../data/axon'
import { pbr } from '../../world/materials'
import { useAxon } from '../../store'

export const ORDER: ChapterId[] = ['workshop', 'quiz', 'sherlocked', 'conference', 'scientific', 'oratory', 'meraki', 'visit']
const N = ORDER.length
const W = 1, H = 1.36 // one page, in metres-ish; the spine runs along z at x = 0
const PAPER = '#f3ead8', INK = '#1f2a44', RED = '#c8452c', BRONZE = '#b08850'
const SERIF = '"Libre Caslon Text", Georgia, serif', SANS = '"Work Sans", system-ui, sans-serif'

// On a wide screen the camera frames the whole spread; on a phone it frames the pop-up page,
// since the printed page's text is in the HTML beside it anyway.
const posesFor = (narrow: boolean): Pose[] => narrow ? [
  { pos: [0.6, 2.3, 2.9], look: [0.5, 0, 0.1], fov: 40 },
  ...ORDER.map((_, i) => ({ pos: [0.5 + Math.sin(i * 1.3) * 0.08, 2.9, 1.5] as [number, number, number], look: [0.5, 0, 0.12] as [number, number, number], fov: 40 })),
] : [
  { pos: [0.0, 1.8, 2.4], look: [-0.45, 0, 0.05], fov: 34 },
  ...ORDER.map((_, i) => ({ pos: [0.05 + Math.sin(i * 1.3) * 0.15, 2.35, 1.55] as [number, number, number], look: [0.05, 0, 0.05] as [number, number, number], fov: 38 })),
]
const focusFor = (narrow: boolean): Partial<Record<ChapterId, Pose>> => Object.fromEntries(ORDER.map((id) => [id, narrow ? { pos: [0.5, 1.5, 1.7], look: [0.5, 0.2, 0], fov: 40 } : { pos: [0.75, 1.05, 1.25], look: [0.5, 0.25, 0], fov: 34 }]))

// how far each leaf has turned (0 lies on the right, 1 lies on the left) for a scroll position
const turnOf = (c: number, j: number) => { const t = THREE.MathUtils.clamp(c - j, 0, 1); return t * t * (3 - 2 * t) }
const sc = () => scroll.p * N

// ---------------------------------------------------------------------------------------
// Paper: a fibrous canvas texture used as colour, bump and roughness on every page.
const fibre = (() => {
  let t: THREE.CanvasTexture | null = null
  return () => {
    if (t) return t
    const c = document.createElement('canvas'); c.width = c.height = 512
    const x = c.getContext('2d')!
    x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 9000; i++) { const g = 110 + Math.random() * 40; x.fillStyle = `rgba(${g},${g},${g},0.25)`; x.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 6, 1) }
    for (let i = 0; i < 400; i++) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? 90 : 170},128,128,0.15)`; x.beginPath(); const a = Math.random() * 512, b = Math.random() * 512; x.moveTo(a, b); x.quadraticCurveTo(a + Math.random() * 30, b + Math.random() * 10, a + Math.random() * 40, b + Math.random() * 20); x.stroke() }
    t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2.7)
    return t
  }
})()

function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, x: c.getContext('2d')! } }
function wrap(x: CanvasRenderingContext2D, text: string, X: number, Y: number, maxW: number, lh: number) {
  let line = '', y = Y
  for (const w of text.split(' ')) { if (x.measureText(line + w).width > maxW && line) { x.fillText(line.trim(), X, y); line = ''; y += lh } line += w + ' ' }
  x.fillText(line.trim(), X, y); return y + lh
}
// paints a page: the left page of each spread carries the printed chapter
function drawLeft(x: CanvasRenderingContext2D, k: number) {
  const ch = CHAPTERS.find((c) => c.id === ORDER[k])!
  const S = 1024 / 1, PW = 1024, PH = 1392
  x.fillStyle = PAPER; x.fillRect(0, 0, PW, PH)
  const g = x.createLinearGradient(PW - 120, 0, PW, 0); g.addColorStop(0, 'rgba(60,40,20,0)'); g.addColorStop(1, 'rgba(60,40,20,0.22)'); x.fillStyle = g; x.fillRect(PW - 120, 0, 120, PH)
  x.fillStyle = RED; x.font = `500 30px ${SANS}`; x.fillText(`CHAPTER ${String(k + 1).padStart(2, '0')}`, 110, 160)
  x.fillStyle = INK; x.font = `400 112px ${SERIF}`
  let y = wrap(x, ch.title, 106, 300, 780, 118)
  x.font = `italic 400 38px ${SERIF}`; x.fillStyle = '#3a4560'; y = wrap(x, ch.blurb, 110, y + 10, 760, 52)
  x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(110, y + 20); x.lineTo(260, y + 20); x.stroke()
  y += 90
  if (ch.id === 'visit') {
    x.font = `400 36px ${SERIF}`; x.fillStyle = INK
    for (const t of ['Food for delegates', 'Stay on and near campus', 'Travel to Coimbatore']) { x.fillText(t, 110, y); y += 62 }
  } else {
    for (const e of ch.events.slice(0, 9)) {
      x.font = `400 40px ${SERIF}`; x.fillStyle = INK; x.fillText(e.name, 110, y)
      x.font = `400 26px ${SANS}`; x.fillStyle = '#6b6457'; x.fillText(e.kind, 110, y + 36); y += 92
    }
    if (ch.events.length > 9) { x.font = `italic 400 30px ${SERIF}`; x.fillText(`and ${ch.events.length - 9} more`, 110, y) }
  }
  x.font = `400 24px ${SANS}`; x.fillStyle = '#8a8172'; x.fillText(`AXON ’26 · ${EVENT.dates}`, 110, PH - 90); x.fillText(String(k * 2 + 2), PW - 160, PH - 90)
  void S
}
function drawRight(x: CanvasRenderingContext2D, k: number) {
  const PW = 1024, PH = 1392
  x.fillStyle = PAPER; x.fillRect(0, 0, PW, PH)
  const g = x.createLinearGradient(0, 0, 120, 0); g.addColorStop(0, 'rgba(60,40,20,0.25)'); g.addColorStop(1, 'rgba(60,40,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 120, PH)
  // the fold lines and glue marks a pop-up page really has
  x.setLineDash([10, 10]); x.strokeStyle = 'rgba(31,42,68,0.25)'; x.lineWidth = 2
  x.beginPath(); x.moveTo(140, 760); x.lineTo(PW - 120, 760); x.stroke(); x.setLineDash([])
  x.font = `400 24px ${SANS}`; x.fillStyle = '#8a8172'; x.fillText(String(k * 2 + 3), 120, PH - 90)
}
function useFontsReady(cb: () => void) {
  useEffect(() => { let live = true; document.fonts?.load(`40px ${SERIF}`).then(() => document.fonts.load(`20px ${SANS}`)).then(() => { if (live) cb() }).catch(() => {}); return () => { live = false } }, []) // eslint-disable-line react-hooks/exhaustive-deps
}

// ---------------------------------------------------------------------------------------
// The page curl. A page is a strip whose angle grows linearly along its width, so its shape is
// an exact circular arc (arc length is preserved): the part near the spine lifts first and the
// outer edge follows, with a small diagonal twist so a corner leads.
const CURL = /* glsl */ `
uniform float uTurn; uniform float uW; uniform float uH; uniform float uLift;
vec3 curl(vec3 p, out vec3 n){
  float s = clamp(p.x, 0.0, uW);
  float sp = sin(3.14159265 * uTurn);
  float k = 0.9 * sp;
  float twist = 0.35 * sp * (p.z / uH);
  float a0 = 3.14159265 * uTurn + 0.5 * k;
  float b = (-k + twist) / uW;
  float a = a0 + b * s;
  vec2 xy = abs(b) < 1e-4 ? vec2(s * cos(a0), s * sin(a0)) : vec2((sin(a) - sin(a0)) / b, (cos(a0) - cos(a)) / b);
  n = vec3(-sin(a), cos(a), 0.0);
  return vec3(xy.x, xy.y + uLift, p.z);
}`
function pageMat(map: THREE.Texture, back: boolean) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.92, bumpMap: fibre(), bumpScale: 0.6, side: back ? THREE.BackSide : THREE.FrontSide })
  const u = { uTurn: { value: 0 }, uW: { value: W }, uH: { value: H }, uLift: { value: 0 } }
  m.customProgramCacheKey = () => 'page-curl'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CURL)
      .replace('#include <beginnormal_vertex>', 'vec3 cN; vec3 cP = curl(position, cN); vec3 objectNormal = cN;')
      .replace('#include <begin_vertex>', 'vec3 transformed = cP;')
  }
  ;(m as THREE.MeshStandardMaterial & { u: typeof u }).u = u
  return m as THREE.MeshStandardMaterial & { u: typeof u }
}
const pageGeo = (() => { const g = new THREE.PlaneGeometry(W, H, 40, 4); g.rotateX(-Math.PI / 2); g.translate(W / 2, 0, 0); return g })()

// One leaf: its front is a right-hand page, its back the next spread's left-hand page.
function Leaf({ j, front, back, children }: { j: number; front: THREE.Texture; back: THREE.Texture | null; children?: React.ReactNode }) {
  const fm = useMemo(() => pageMat(front, false), [front])
  const bm = useMemo(() => back ? pageMat(back, true) : null, [back])
  const g = useRef<THREE.Group>(null)
  useFrame(() => {
    const t = turnOf(sc(), j)
    // stacked thickness: unturned leaves pile on the right, turned ones on the left
    const lift = THREE.MathUtils.lerp(0.008 + (N - j) * 0.0012, 0.021 + j * 0.0012, t)
    for (const m of [fm, bm]) if (m) { m.u.uTurn.value = t; m.u.uLift.value = lift }
    if (g.current) { g.current.visible = t < 0.02; g.current.position.y = lift }
  })
  return (
    <group>
      <mesh geometry={pageGeo} material={fm} castShadow receiveShadow />
      {bm && <mesh geometry={pageGeo} material={bm} castShadow receiveShadow />}
      <group ref={g}>{children}</group>
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// Pop-ups: paper cut-outs on hinges. Each piece rises from the page as its spread opens and
// "inks in": it starts as a printed line drawing and fills with colour as it stands up.
function cut(w: number, h: number, paint: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const { c, x } = canvas(w, h); paint(x, w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
function popMat(map: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, bumpMap: fibre(), bumpScale: 0.4 })
  const u = { uInk: { value: 0 } }
  m.customProgramCacheKey = () => 'pop-ink'
  m.onBeforeCompile = (s) => {
    s.uniforms.uInk = u.uInk
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uInk;\nfloat hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float nz = hh(floor(vMapUv * 48.0)) * 0.5 + hh(floor(vMapUv * 9.0)) * 0.5;
        float filled = smoothstep(nz - 0.08, nz + 0.08, uInk * 1.15);
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        vec3 inked = mix(vec3(0.95, 0.92, 0.85), vec3(0.12, 0.16, 0.27), smoothstep(0.75, 0.2, lum));
        diffuseColor.rgb = mix(inked, diffuseColor.rgb, filled);`)
  }
  ;(m as THREE.MeshStandardMaterial & { u: typeof u }).u = u
  return m as THREE.MeshStandardMaterial & { u: typeof u }
}
type Piece = { tex: THREE.Texture; w: number; h: number; x: number; z: number; delay?: number; tilt?: number }
function PopUp({ k, pieces, onClick }: { k: number; pieces: Piece[]; onClick: () => void }) {
  const mats = useMemo(() => pieces.map((p) => popMat(p.tex)), [pieces])
  const hinges = useRef<(THREE.Group | null)[]>([])
  useFrame(() => {
    const c = sc()
    // the spread for chapter k is open between the turn of leaf k and the turn of leaf k + 1
    const open = THREE.MathUtils.clamp(Math.min(turnOf(c, k) * 1.2, (1 - turnOf(c, k + 1)) * 3), 0, 1)
    pieces.forEach((p, i) => {
      const d = p.delay ?? i * 0.12
      const o = THREE.MathUtils.clamp((open - d) / (1 - d), 0, 1)
      const e = 1 - Math.pow(1 - o, 3)
      const h = hinges.current[i]; if (h) { h.rotation.x = -Math.PI / 2 + e * (Math.PI / 2 - (p.tilt ?? 0)); h.visible = o > 0.001 }
      mats[i].u.uInk.value = THREE.MathUtils.clamp(o * 1.4 - 0.25, 0, 1)
    })
  })
  return (
    <group onClick={(e) => { e.stopPropagation(); onClick() }} {...clickable}>
      {pieces.map((p, i) => (
        <group key={i} ref={(el) => { hinges.current[i] = el }} position={[p.x, 0.001, p.z]}>
          <mesh position={[0, p.h / 2, 0]} material={mats[i]} castShadow><planeGeometry args={[p.w, p.h]} /></mesh>
        </group>
      ))}
    </group>
  )
}

// silhouettes, painted in flat paper colours with a hairline ink edge
const paperFill = (x: CanvasRenderingContext2D, col: string, path: () => void) => { x.fillStyle = col; x.beginPath(); path(); x.fill(); x.strokeStyle = 'rgba(31,42,68,.55)'; x.lineWidth = 3; x.stroke() }
const hills = (col: string, seed: number) => cut(1024, 512, (x, w, h) => paperFill(x, col, () => { x.moveTo(0, h); for (let i = 0; i <= 20; i++) x.lineTo(i / 20 * w, h * 0.35 + Math.sin(i * 0.9 + seed) * h * 0.12 + Math.sin(i * 2.3 + seed) * h * 0.06); x.lineTo(w, h); x.closePath() }))
const glyph = (ch: string, col: string, font = SERIF) => cut(512, 512, (x, w, h) => { x.font = `400 440px ${font}`; x.textAlign = 'center'; x.fillStyle = col; x.fillText(ch, w / 2, h * 0.86); x.strokeStyle = 'rgba(31,42,68,.6)'; x.lineWidth = 4; x.strokeText(ch, w / 2, h * 0.86) })
const shape = (col: string, fn: (x: CanvasRenderingContext2D, w: number, h: number) => void, w = 512, h = 512) => cut(w, h, (x) => paperFill(x, col, () => fn(x, w, h)))

function buildPieces(id: ChapterId): Piece[] {
  const back = hills('#d9c7a5', id.length), front = hills('#b9c9a4', id.length * 3)
  const base: Piece[] = [{ tex: back, w: 0.86, h: 0.42, x: 0.5, z: -0.38, delay: 0 }]
  const fr: Piece = { tex: front, w: 0.9, h: 0.22, x: 0.5, z: 0.32, delay: 0.3 }
  switch (id) {
    case 'workshop': return [...base, { tex: shape('#e8a090', (x, w, h) => { x.ellipse(w * 0.36, h * 0.5, w * 0.27, h * 0.33, 0, 0, 7); x.moveTo(w * 0.9, h * 0.5); x.ellipse(w * 0.64, h * 0.5, w * 0.27, h * 0.33, 0, 0, 7); x.moveTo(w * 0.56, h * 0.8); x.ellipse(w * 0.5, h * 0.85, w * 0.12, h * 0.1, 0, 0, 7) }), w: 0.5, h: 0.42, x: 0.5, z: -0.05 }, fr]
    case 'quiz': return [...base, { tex: glyph('?', RED), w: 0.42, h: 0.42, x: 0.36, z: -0.08 }, { tex: glyph('!', '#e0b653'), w: 0.3, h: 0.3, x: 0.68, z: 0.04 }, fr]
    case 'sherlocked': return [...base, { tex: shape('#b84a3c', (x, w, h) => { x.moveTo(w / 2, h * 0.9); x.bezierCurveTo(w * 0.05, h * 0.55, w * 0.15, h * 0.1, w / 2, h * 0.32); x.bezierCurveTo(w * 0.85, h * 0.1, w * 0.95, h * 0.55, w / 2, h * 0.9) }), w: 0.36, h: 0.36, x: 0.4, z: -0.1 }, { tex: shape('#e9dfc8', (x, w, h) => { x.arc(w * 0.4, h * 0.38, w * 0.26, 0, 7); x.moveTo(w * 0.58, h * 0.56); x.lineTo(w * 0.92, h * 0.94); x.lineTo(w * 0.84, h); x.lineTo(w * 0.52, h * 0.62) }), w: 0.34, h: 0.34, x: 0.66, z: 0.06 }, fr]
    case 'conference': return [...base, { tex: shape('#7b2f3a', (x, w, h) => { x.moveTo(0, h); x.lineTo(0, h * 0.25); x.quadraticCurveTo(w / 2, -h * 0.1, w, h * 0.25); x.lineTo(w, h); x.lineTo(w * 0.85, h); x.lineTo(w * 0.85, h * 0.35); x.quadraticCurveTo(w / 2, h * 0.12, w * 0.15, h * 0.35); x.lineTo(w * 0.15, h); x.closePath() }), w: 0.7, h: 0.5, x: 0.5, z: -0.16 }, { tex: shape('#2f3b5c', (x, w, h) => { x.rect(w * 0.47, h * 0.3, w * 0.06, h * 0.7); x.moveTo(w * 0.6, h * 0.22); x.arc(w * 0.5, h * 0.22, w * 0.1, 0, 7) }), w: 0.24, h: 0.34, x: 0.5, z: 0.02 }, fr]
    case 'scientific': return [...base, { tex: shape('#3f5a6b', (x, w, h) => { x.rect(w * 0.2, h * 0.88, w * 0.6, h * 0.1); x.rect(w * 0.62, h * 0.3, w * 0.08, h * 0.6); x.moveTo(w * 0.3, h * 0.7); x.lineTo(w * 0.62, h * 0.7); x.lineTo(w * 0.62, h * 0.62); x.lineTo(w * 0.3, h * 0.62); x.moveTo(w * 0.36, h * 0.12); x.lineTo(w * 0.5, h * 0.06); x.lineTo(w * 0.62, h * 0.55); x.lineTo(w * 0.5, h * 0.6) }), w: 0.42, h: 0.46, x: 0.4, z: -0.08 }, { tex: shape('#9cc3b8', (x, w, h) => { x.moveTo(w * 0.4, h * 0.05); x.lineTo(w * 0.6, h * 0.05); x.lineTo(w * 0.6, h * 0.4); x.lineTo(w * 0.9, h * 0.95); x.lineTo(w * 0.1, h * 0.95); x.lineTo(w * 0.4, h * 0.4) }), w: 0.26, h: 0.3, x: 0.72, z: 0.05 }, fr]
    case 'oratory': return [...base, { tex: shape('#f1e7d2', (x, w, h) => { x.ellipse(w / 2, h * 0.38, w * 0.46, h * 0.3, 0, 0, 7); x.moveTo(w * 0.3, h * 0.6); x.lineTo(w * 0.18, h * 0.9); x.lineTo(w * 0.45, h * 0.66) }), w: 0.46, h: 0.4, x: 0.42, z: -0.1 }, { tex: shape('#6b4a34', (x, w, h) => { x.moveTo(w * 0.2, h * 0.2); x.lineTo(w * 0.8, h * 0.2); x.lineTo(w * 0.7, h); x.lineTo(w * 0.3, h) }), w: 0.26, h: 0.32, x: 0.68, z: 0.06 }, fr]
    case 'meraki': return [...base, fr]
    case 'visit': return [{ tex: shape('#d9c7a5', (x, w, h) => { for (let i = 0; i < 7; i++) { const bw = w / 7, bh = h * (0.35 + ((i * 37) % 5) * 0.11); x.rect(i * bw, h - bh, bw - 4, bh); x.moveTo(i * bw, h - bh); x.lineTo(i * bw + bw / 2, h - bh - h * 0.08); x.lineTo(i * bw + bw - 4, h - bh) } }, 1024, 512), w: 0.86, h: 0.43, x: 0.5, z: -0.38, delay: 0 }, fr]
  }
}

// ---- meraki: Polaroids that lift and turn towards you when hovered
function Polaroids({ k }: { k: number }) {
  const tex = useLoader(THREE.TextureLoader, ['meraki', 'oratory', 'conference', 'quiz'].map((a) => `assets/covers/${a}.jpg`))
  const frame = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fbf8f1', roughness: 0.8 }), [])
  const [hover, setHover] = useState(-1)
  const refs = useRef<(THREE.Group | null)[]>([])
  const spots = useMemo(() => [[0.3, -0.25, 0.2], [0.68, -0.18, -0.25], [0.36, 0.18, -0.12], [0.72, 0.22, 0.3]], [])
  useFrame((_, dt) => {
    const c = sc(); const open = THREE.MathUtils.clamp(Math.min(turnOf(c, k) * 1.2, (1 - turnOf(c, k + 1)) * 3), 0, 1)
    refs.current.forEach((g, i) => {
      if (!g) return
      g.visible = open > 0.01
      const lift = (hover === i ? 0.14 : 0.01 + i * 0.004) * open
      g.position.y += (lift - g.position.y) * (1 - Math.exp(-10 * dt))
      const tilt = hover === i ? -0.5 : 0
      g.rotation.x += (tilt - g.rotation.x) * (1 - Math.exp(-10 * dt))
      g.scale.setScalar(0.4 + open * 0.6)
    })
  })
  return (
    <group onClick={(e) => { e.stopPropagation(); useFocus.getState().open('meraki') }}>
      {tex.map((t, i) => {
        t.colorSpace = THREE.SRGBColorSpace
        const [x, z, r] = spots[i]
        return (
          <group key={i} ref={(el) => { refs.current[i] = el }} position={[x, 0.01, z]} rotation-y={r}
            onPointerOver={(e) => { e.stopPropagation(); setHover(i); document.body.style.cursor = 'pointer' }} onPointerOut={() => { setHover(-1); document.body.style.cursor = '' }}>
            <mesh rotation-x={-Math.PI / 2} material={frame} castShadow receiveShadow><boxGeometry args={[0.3, 0.36, 0.004]} /></mesh>
            <mesh rotation-x={-Math.PI / 2} position={[0, 0.0025, -0.025]}><planeGeometry args={[0.26, 0.26]} /><meshStandardMaterial map={t} roughness={0.5} /></mesh>
          </group>
        )
      })}
    </group>
  )
}

// ---- visit: a slip printed from a slot, with a perforated tear line
function Printer({ k }: { k: number }) {
  const slip = useMemo(() => cut(512, 900, (x, w, h) => {
    x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, w, h)
    x.fillStyle = INK; x.font = `500 26px ${SANS}`; x.fillText('AXON ’26 · VISITOR NOTES', 40, 80)
    x.font = `400 58px ${SERIF}`; x.fillText('Stay &', 40, 170); x.fillText('getting here', 40, 236)
    x.font = `400 26px ${SANS}`; x.fillStyle = '#4b5264'
    ;['Food for delegates', 'Accommodation', 'Travel to Coimbatore', EVENT.dates].forEach((t, i) => x.fillText(t, 40, 320 + i * 48))
    x.setLineDash([2, 10]); x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 620); x.lineTo(w, 620); x.stroke(); x.setLineDash([])
    x.font = `italic 400 26px ${SERIF}`; x.fillText('Details inside the', 40, 690); x.fillText('“Stay & register” sheet.', 40, 726)
    // perforations: punched holes along the tear line and a zigzag bottom edge
    x.globalCompositeOperation = 'destination-out'
    for (let px = 12; px < w; px += 24) { x.beginPath(); x.arc(px, 620, 5, 0, 7); x.fill() }
    x.beginPath(); x.moveTo(0, h); for (let px = 0; px <= w; px += 32) { x.lineTo(px + 16, h - 18); x.lineTo(px + 32, h) } x.closePath(); x.fill()
  }), [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: slip, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), [])
  const s = useRef<THREE.Group>(null)
  useFrame(() => {
    const c = sc(); const open = THREE.MathUtils.clamp(Math.min(turnOf(c, k) * 1.2, (1 - turnOf(c, k + 1)) * 3), 0, 1)
    if (!s.current) return
    s.current.visible = open > 0.01
    const out = THREE.MathUtils.smoothstep(open, 0.35, 1) // printing: the slip feeds out of the slot
    s.current.children[1].position.z = -0.25 + out * 0.42
    s.current.children[1].visible = out > 0.02
  })
  return (
    <group ref={s} position={[0.55, 0, 0.05]} onClick={(e) => { e.stopPropagation(); useFocus.getState().open('visit') }} {...clickable}>
      <mesh position={[0, 0.05, -0.33]} castShadow><boxGeometry args={[0.42, 0.1, 0.16]} /><meshStandardMaterial color="#2c3040" roughness={0.4} metalness={0.3} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, 0]} material={mat}><planeGeometry args={[0.3, 0.53]} /></mesh>
    </group>
  )
}

// ---- the cover: deep green bookcloth, the title embossed and gilded in bronze
function Cover({ rev }: { rev: number }) {
  const maps = useMemo(() => {
    const draw = (mode: 'color' | 'bump' | 'metal') => cut(1024, 1392, (x, w, h) => {
      x.fillStyle = mode === 'color' ? '#1f3a33' : mode === 'bump' ? '#808080' : '#000'; x.fillRect(0, 0, w, h)
      if (mode !== 'metal') for (let i = 0; i < 6000; i++) { x.fillStyle = mode === 'color' ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.08)'; x.fillRect(Math.random() * w, Math.random() * h, 3, 1) }
      const ink = mode === 'color' ? BRONZE : '#fff'
      x.fillStyle = ink; x.strokeStyle = ink; x.textAlign = 'center'
      x.lineWidth = 4; x.strokeRect(70, 70, w - 140, h - 140)
      x.font = `400 210px ${SERIF}`; x.fillText('AXON', w / 2, 560)
      x.font = `italic 400 120px ${SERIF}`; x.fillText('’26', w / 2, 700)
      x.font = `500 30px ${SANS}`; x.fillText('REDEFINING CARE', w / 2, 860)
      x.font = `400 30px ${SANS}`; x.fillText(EVENT.dates, w / 2, 1180)
    })
    return { map: draw('color'), bump: draw('bump'), metal: draw('metal') }
  }, [rev]) // eslint-disable-line react-hooks/exhaustive-deps
  const mat = useMemo(() => {
    for (const t of [maps.bump, maps.metal]) t.colorSpace = THREE.NoColorSpace
    return new THREE.MeshStandardMaterial({ map: maps.map, bumpMap: maps.bump, bumpScale: 2.5, metalnessMap: maps.metal, metalness: 1, roughness: 0.55 })
  }, [maps])
  const cloth = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1f3a33', roughness: 0.8 }), [])
  const pivot = useRef<THREE.Group>(null)
  useFrame(() => { if (pivot.current) pivot.current.rotation.z = turnOf(sc() * 1.4, 0) * Math.PI })
  const th = 0.012
  return (
    <>
      <group ref={pivot} position={[0, 0.02, 0]}>
        <mesh position={[W / 2 + 0.01, th / 2, 0]} material={[cloth, cloth, mat, cloth, cloth, cloth]} castShadow receiveShadow><boxGeometry args={[W + 0.03, th, H + 0.04]} /></mesh>
      </group>
      <mesh position={[W / 2 + 0.01, 0.002, 0]} material={cloth} receiveShadow castShadow><boxGeometry args={[W + 0.03, 0.008, H + 0.04]} /></mesh>
    </>
  )
}

function Book() {
  const [rev, setRev] = useState(0)
  useFontsReady(() => setRev(1))
  // textures for every page; repainted once the web fonts have loaded
  const pages = useMemo(() => ORDER.map((_, k) => {
    const L = canvas(1024, 1392), R = canvas(1024, 1392)
    drawLeft(L.x, k); drawRight(R.x, k)
    const tl = new THREE.CanvasTexture(L.c), tr = new THREE.CanvasTexture(R.c)
    for (const t of [tl, tr]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8 }
    tl.wrapS = THREE.RepeatWrapping; tl.repeat.x = -1 // seen from the back, so mirror it
    return { tl, tr }
  }), [rev]) // eslint-disable-line react-hooks/exhaustive-deps
  const pieces = useMemo(() => ORDER.map(buildPieces), [rev])
  const endpaper = useMemo(() => cut(512, 700, (x, w, h) => { x.fillStyle = '#e4d6b8'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(31,42,68,.12)'; for (let i = -h; i < w; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke() } }), [])
  return (
    <group>
      <Cover rev={rev} />
      {/* leaf j's back is the left page of chapter j; its front is the right page of chapter j - 1 */}
      {Array.from({ length: N + 1 }, (_, j) => {
        const front = j === 0 ? endpaper : pages[j - 1].tr
        const back = j < N ? pages[j].tl : null
        const k = j - 1
        return (
          <Leaf key={j + '-' + rev} j={j} front={front} back={back}>
            {k >= 0 && k !== 6 && k !== 7 && <PopUp k={k} pieces={pieces[k]} onClick={() => useFocus.getState().open(ORDER[k])} />}
            {k === 6 && <><PopUp k={k} pieces={pieces[k]} onClick={() => useFocus.getState().open('meraki')} /><Polaroids k={k} /></>}
            {k === 7 && <><PopUp k={k} pieces={pieces[k]} onClick={() => useFocus.getState().open('visit')} /><Printer k={k} /></>}
          </Leaf>
        )
      })}
    </group>
  )
}

function Desk() {
  const wood = useMemo(() => { const m = pbr('wood_floor', { color: '#7a5236', roughness: 0.55, normal: 0.6 }); for (const t of [m.map, m.normalMap, m.roughnessMap]) t?.repeat.set(3, 3); return m }, [])
  return <mesh rotation-x={-Math.PI / 2} position={[0, -0.001, 0]} receiveShadow material={wood}><planeGeometry args={[12, 12]} /></mesh>
}

// a pencil and a brass loupe on the desk, for scale and a little life
function Props() {
  return (
    <group>
      <group position={[-1.45, 0.012, 0.55]} rotation={[0, 0.5, Math.PI / 2]}>
        <mesh castShadow><cylinderGeometry args={[0.012, 0.012, 0.6, 6]} /><meshStandardMaterial color="#2a4b3f" roughness={0.5} /></mesh>
        <mesh position={[0, 0.32, 0]}><coneGeometry args={[0.012, 0.05, 6]} /><meshStandardMaterial color="#d8b98a" /></mesh>
      </group>
      <group position={[1.5, 0.02, -0.4]}>
        <mesh castShadow rotation-x={Math.PI / 2}><torusGeometry args={[0.1, 0.014, 12, 48]} /><meshStandardMaterial color="#b08850" metalness={1} roughness={0.25} /></mesh>
        <mesh rotation-x={-Math.PI / 2}><circleGeometry args={[0.09, 32]} /><meshPhysicalMaterial transmission={1} roughness={0} thickness={0.04} /></mesh>
      </group>
    </group>
  )
}

export default function BrochureScene() {
  const q = useAxon((s) => s.quality)
  const narrow = useThree((s) => s.size.width / s.size.height < 0.8)
  const poses = useMemo(() => posesFor(narrow), [narrow]), focus = useMemo(() => focusFor(narrow), [narrow])
  return (
    <>
      <color attach="background" args={['#1b1410']} />
      <fog attach="fog" args={['#1b1410', 4, 9]} />
      <ambientLight intensity={0.25} />
      <hemisphereLight args={['#ffe9cf', '#3a2516', 0.5]} />
      <spotLight position={[1.6, 3.6, 1.8]} angle={0.55} penumbra={0.7} intensity={40} color="#ffe2bc" castShadow={q !== 'light'} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-normalBias={0.01} />
      <pointLight position={[-2.5, 1.2, -2]} intensity={0.6} color="#9fb8ff" distance={5} />
      <CameraPath poses={poses} focus={focus} parallax={0.25} />
      <Desk />
      <Book />
      <Props />
      <ContactShadows position={[0, 0.0005, 0]} scale={4} blur={2.4} opacity={0.5} far={0.6} />
      {q !== 'light' && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom mipmapBlur intensity={0.25} luminanceThreshold={0.95} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.3} darkness={0.55} />
        </EffectComposer>
      )}
    </>
  )
}
