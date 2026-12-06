// Quizardry — a wall of old CRT sets. When the sequence comes into view they power on one after
// another (dot, line, picture), scanlines roll, and the screens cycle through the two quizzes. As
// the visitor scrolls the camera arcs along the wall and the columns turn on their axes like a
// mechanical scoreboard. A single neon line hums above. The power-on runs by itself; no input.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { useModel } from '../../world/model'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { FONT, io3, mix, seg, ss, useCanvasTexture } from '../util3d'

type Card = { a: string; b?: string; c?: string; big?: boolean }
const CARDS: Card[] = [
  { a: 'QUIZARDRY', b: 'TWO QUIZZES · ONE BUZZER', big: true },
  { a: 'THORACIC', b: 'THROWDOWN', c: 'SENIOR · PULMONOLOGY' },
  { a: 'MEDASTRA', b: 'JUNIOR QUIZ', c: '1ST–3RD YEAR MBBS' },
  { a: 'RS 30,000', b: 'THORACIC THROWDOWN', c: 'PRIZE' },
  { a: 'RS 18,000', b: 'MEDASTRA', c: 'PRIZE' },
  { a: 'WHERE EVERY', b: 'BREATH COUNTS' },
  { a: 'MAY 23', b: 'PRELIMS 9 AM', c: 'FINALS 1–4 PM' },
  { a: 'MAY 22', b: 'PRELIMS 8:30 AM', c: 'FINALS 2–4 PM' },
  { a: '?', big: true },
]

/** All screen faces drawn into one atlas (3 x 3 cells). */
function useAtlas() {
  return useCanvasTexture(1536, 1152, (c, w, h) => {
    const cw = w / 3, ch = h / 3
    CARDS.forEach((k, i) => {
      const x = (i % 3) * cw, y = Math.floor(i / 3) * ch
      c.fillStyle = '#020605'; c.fillRect(x, y, cw, ch)
      c.textAlign = 'center'; c.textBaseline = 'middle'
      const pix = '"Silkscreen", ' + FONT.mono
      c.fillStyle = '#ffd59a'
      if (k.big) { c.font = `${k.a.length < 3 ? 210 : 62}px ${pix}`; c.fillText(k.a, x + cw / 2, y + ch * (k.b ? 0.44 : 0.52)) }
      else { c.font = `${k.a.length > 9 ? 50 : 60}px ${pix}`; c.fillText(k.a, x + cw / 2, y + ch * 0.38) }
      c.fillStyle = '#8ff0de'
      if (k.b) { c.font = `${k.big ? 24 : 30}px ${pix}`; c.fillText(k.b, x + cw / 2, y + ch * (k.big ? 0.66 : 0.58)) }
      if (k.c) { c.font = `20px ${pix}`; c.globalAlpha = 0.75; c.fillText(k.c, x + cw / 2, y + ch * 0.74); c.globalAlpha = 1 }
    })
  })
}

const screenMat = (atlas: THREE.Texture, cell: number) => new THREE.ShaderMaterial({
  uniforms: { uTex: { value: atlas }, uCell: { value: cell }, uCell2: { value: (cell + 4) % 9 }, uOn: { value: 0 }, uT: { value: 0 }, uRoll: { value: 0 }, uSeed: { value: cell * 1.37 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D uTex; uniform float uCell, uCell2, uOn, uT, uRoll, uSeed; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    vec3 cellTex(float c, vec2 uv){ vec2 o = vec2(mod(c, 3.0), 2.0 - floor(c / 3.0)) / 3.0; return texture2D(uTex, o + uv / 3.0).rgb; }
    void main(){
      vec2 uv = vUv * 2.0 - 1.0; uv *= 1.0 + 0.08 * dot(uv, uv);          // tube curvature
      if (abs(uv.x) > 1.0 || abs(uv.y) > 1.0) { gl_FragColor = vec4(0.0,0.0,0.0,1.0); return; }
      vec2 q = uv * 0.5 + 0.5;
      float roll = uRoll;                                                  // the picture rolls to the next card
      vec2 rq = vec2(q.x + (h(vec2(floor(q.y * 90.0), floor(uT * 30.0))) - 0.5) * 0.04 * sin(roll * 3.14159), fract(q.y + roll));
      vec3 a = cellTex(uCell, rq), b = cellTex(uCell2, rq);
      vec3 col = mix(a, b, step(0.5, roll));
      float stat = h(q * 400.0 + uT) * sin(roll * 3.14159);
      col = mix(col, vec3(stat), sin(roll * 3.14159) * 0.6);
      col *= 0.82 + 0.18 * sin(q.y * 520.0 + uT * 6.0);                   // scanlines
      col *= 0.94 + 0.06 * sin(uT * 50.0 + uSeed);                         // flicker
      col += vec3(0.05,0.09,0.08) * (1.0 - smoothstep(0.0, 1.2, length(uv)));
      col *= 1.0 - 0.45 * dot(uv * 0.75, uv * 0.75);                       // vignette
      // power on: a dot, then a line, then the picture
      float on = uOn;
      float line = smoothstep(0.02, 0.0, abs(q.y - 0.5) - mix(0.0, 0.5, smoothstep(0.35, 1.0, on))) * smoothstep(0.0, 0.25, on);
      float dot_ = smoothstep(0.08, 0.0, length(uv * vec2(1.0, 1.4))) * smoothstep(0.0, 0.1, on) * (1.0 - smoothstep(0.2, 0.4, on));
      float wid = smoothstep(0.1, 0.35, on);
      float mask = line * step(abs(q.x - 0.5), wid * 0.5 + 0.001);
      col = col * mask * smoothstep(0.55, 1.0, on) + vec3(1.0, 0.95, 0.85) * (dot_ * 2.0 + line * (1.0 - smoothstep(0.5, 1.0, on)) * step(abs(q.x - 0.5), wid * 0.5));
      gl_FragColor = vec4(col * 1.25, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

const SLOTS = [
  // [model, x, y, z, rotY, scale] — a stacked, slightly irregular wall
  [0, -1.3, 0, 0.2, 0.35, 2.4], [1, 0, 0, 0, 0, 2.7], [0, 1.35, 0, 0.15, -0.3, 2.4],
  [1, -1.32, 1.12, 0.1, 0.22, 2.5], [0, 0.02, 1.25, -0.05, 0.05, 2.3], [1, 1.3, 1.12, 0.12, -0.2, 2.5],
  [0, -0.68, 2.25, 0, 0.12, 2.2], [1, 0.62, 2.3, -0.02, -0.08, 2.4], [0, 2.45, 0.5, 0.6, -0.55, 2.2],
] as const
// screen rectangles in each model's own units: [centre x, centre y, front z, width, height]
const SCREEN = [[-0.055, 0.245, 0.214, 0.37, 0.29], [-0.005, 0.225, 0.124, 0.28, 0.23]] as const

export function CRTWall({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3)
  const narrow = useNarrow()
  const clock = useClock()
  const tv1 = useModel('Television_01.glb'), tv2 = useModel('television_02.glb')
  const atlas = useAtlas()
  const mats = useMemo(() => SLOTS.map((_, i) => screenMat(atlas, i)), [atlas])
  const models = useMemo(() => [tv1.scene, tv2.scene].map((s) => { s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } }); return s }), [tv1, tv2])
  const wall = useRef<THREE.Group>(null), cols = useRef<(THREE.Group | null)[]>([])
  const cam = useRef<THREE.PerspectiveCamera>(null)
  const neon = useRef<THREE.MeshBasicMaterial>(null)
  const start = useRef(-1)

  useFrame((s) => {
    const v = p.current, t = clock(s)
    if (start.current < 0 && v > 0.01) start.current = t
    const since = start.current < 0 ? 0 : t - start.current
    mats.forEach((m, i) => {
      m.uniforms.uT.value = t
      m.uniforms.uOn.value = Math.min(1, Math.max(0, (since - 0.35 - i * 0.22) / 1.1)) // staggered power-on, by itself
      // after power-on each set changes card by itself every few seconds, with a rolling picture
      const ph = t * 0.14 + i * 0.11, n = Math.floor(ph), f = ph - n
      m.uniforms.uCell.value = (i + n * 4) % 9; m.uniforms.uCell2.value = (i + (n + 1) * 4) % 9
      m.uniforms.uRoll.value = since > 4 ? seg(0.9, 1, f) : 0
    })
    cols.current.forEach((g, i) => { if (g) g.rotation.y = SLOTS[i][4] + Math.sin(Math.PI * io3(seg(0.42 + (i % 3) * 0.05, 0.62 + (i % 3) * 0.05, v))) * 0.5 * (i % 2 ? 1 : -1) })
    if (cam.current) {
      const a = mix(-0.55, 0.45, io3(v))
      const r = mix(narrow ? 13 : 10.5, narrow ? 10.5 : 7.6, ss(0, 0.6, v))
      cam.current.position.set(Math.sin(a) * r + Math.sin(t * 0.15) * 0.08, 1.4 + mix(0.6, -0.1, v), Math.cos(a) * r)
      cam.current.lookAt(narrow ? 0.4 : -1.2 + v * 0.8, 1.1, 0)
    }
    if (neon.current) neon.current.color.setRGB(1, 0.55, 0.32).multiplyScalar(0.9 + 0.1 * Math.sin(t * 9) * Math.sin(t * 2.3) + Math.min(1, since / 2) * 0.6)
  })

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={narrow ? 46 : 34} position={[0, 1.5, 10]} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.2} color="#ffd3a0" position={[0, 5, 3]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#8ff0de" position={[-6, 1, 2]} scale={[2, 6, 1]} />
      </Environment>
      <ambientLight intensity={0.08} />
      <pointLight position={[0, 1.5, 3]} color="#8ff0de" intensity={12} distance={9} />
      <spotLight position={[3, 6, 4]} angle={0.5} penumbra={1} intensity={40} color="#ffcfa0" castShadow />
      <group ref={wall} position={[narrow ? 0 : 1.6, -0.9, 0]}>
        {SLOTS.map(([mi, x, y, z, ry, sc], i) => (
          <group key={i} ref={(r) => { cols.current[i] = r }} position={[x, y, z]} rotation-y={ry} scale={sc}>
            <primitive object={models[mi].clone()} />
            <mesh position={[SCREEN[mi][0], SCREEN[mi][1], SCREEN[mi][2] + 0.002]} material={mats[i]}><planeGeometry args={[SCREEN[mi][3], SCREEN[mi][4]]} /></mesh>
          </group>
        ))}
        <mesh position={[0, 3.35, -0.2]}><boxGeometry args={[4.6, 0.025, 0.025]} /><meshBasicMaterial ref={neon} toneMapped={false} /></mesh>
        <mesh position={[0, -0.02, 0]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[14, 8]} /><shadowMaterial transparent opacity={0.28} /></mesh>
      </group>
    </>
  )
}
