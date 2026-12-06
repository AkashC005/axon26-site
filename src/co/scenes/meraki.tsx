// Meraki — a short showreel of the seven Meraki pages from the brochure.
//   ink spreads across a sheet and leaves the Canvas page behind;
//   a book opens and its pages turn through the other events;
//   the AnARTomy page separates into layers of depth;
//   seven Polaroids drop into a collage and develop by themselves.
import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { PerspectiveCamera, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { glslNoise } from '../../xp/noise'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { io3, mix, out5, seg, ss } from '../util3d'

const PAGES = [52, 53, 54, 55, 56, 57, 58].map((n) => `assets/cine/pages/p${n}.webp`)
const AR = 1005 / 640

const inkMat = (tex: THREE.Texture) => new THREE.ShaderMaterial({
  uniforms: { uTex: { value: tex }, uInk: { value: 0 }, uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D uTex; uniform float uInk, uT; varying vec2 vUv; ${glslNoise}
    void main(){
      vec3 paperC = vec3(0.93, 0.9, 0.84) * (0.96 + 0.04 * snoise(vec3(vUv * 40.0, 1.0)));
      float n = snoise(vec3(vUv * 3.0, uT * 0.05)) * 0.18 + snoise(vec3(vUv * 9.0, 2.0)) * 0.06;
      float d = length((vUv - vec2(0.42, 0.55)) * vec2(1.0, ${AR.toFixed(3)})) + n;
      float r = uInk * 1.25;
      float m = smoothstep(r, r - 0.04, d);
      float rim = smoothstep(0.05, 0.0, abs(d - r + 0.02)) * step(0.001, uInk);
      vec3 art = texture2D(uTex, vUv).rgb;
      vec3 col = mix(paperC, art, m);
      col = mix(col, vec3(0.05, 0.04, 0.06), rim * 0.85);   // ink pools at the front of the spread
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

/** A two-sided page that turns about the spine (x = 0) and curls as it goes. */
const pageMat = (a: THREE.Texture, b: THREE.Texture) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { uA: { value: a }, uB: { value: b }, uF: { value: 0 } },
  vertexShader: `uniform float uF; varying vec2 vUv; varying float vShade;
    void main(){
      vUv = uv;
      float x = position.x;                // 0 at the spine, 1 at the edge
      float th = uF * 3.14159265;
      float curl = sin(uF * 3.14159265) * 0.55 * x * x;
      float a = th + curl * (1.0 - uF * 0.5);
      vec3 p = vec3(cos(a) * x, position.y, sin(a) * x + 0.003);
      vShade = 0.75 + 0.25 * cos(a);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `uniform sampler2D uA, uB; varying vec2 vUv; varying float vShade;
    void main(){
      vec3 c = gl_FrontFacing ? texture2D(uA, vUv).rgb : texture2D(uB, vec2(1.0 - vUv.x, vUv.y)).rgb;
      float gutter = smoothstep(0.0, 0.08, gl_FrontFacing ? vUv.x : vUv.x);
      gl_FragColor = vec4(c * mix(0.7, 1.0, gutter) * (0.85 + 0.15 * vShade), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

/** One luminance band of a picture, used to pull the artwork apart into depth. */
const layerMat = (tex: THREE.Texture, lo: number, hi: number) => new THREE.ShaderMaterial({
  transparent: true,
  uniforms: { uTex: { value: tex }, uLo: { value: lo }, uHi: { value: hi } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D uTex; uniform float uLo, uHi; varying vec2 vUv;
    void main(){ vec3 c = texture2D(uTex, vUv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
      float a = smoothstep(uLo - 0.02, uLo + 0.02, l) * (1.0 - smoothstep(uHi - 0.02, uHi + 0.02, l));
      if (a < 0.02) discard; gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

/** Instant film: milky at first, the shadows come up, then the colour. */
const polaroidMat = (tex: THREE.Texture) => new THREE.ShaderMaterial({
  uniforms: { uTex: { value: tex }, uDev: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D uTex; uniform float uDev; varying vec2 vUv;
    void main(){
      vec2 uv = vec2(vUv.x, mix(0.62, 0.98, vUv.y));         // the title area of each page
      vec3 c = texture2D(uTex, uv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
      float k = smoothstep(l * 0.55, l * 0.55 + 0.45, uDev);
      vec3 milky = vec3(0.78, 0.8, 0.74);
      vec3 sepia = vec3(l) * vec3(1.05, 0.95, 0.8);
      vec3 col = mix(milky, mix(sepia, c, smoothstep(0.5, 1.0, uDev)), k);
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

const COLLAGE: [number, number, number][] = [[-1.55, 0.75, 0.12], [-0.5, 0.95, -0.06], [0.55, 0.8, 0.08], [1.6, 0.92, -0.1], [-1.0, -0.45, -0.08], [0.05, -0.38, 0.05], [1.1, -0.5, -0.04]]

export function Meraki({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3)
  const narrow = useNarrow()
  const clock = useClock()
  const tex = useLoader(THREE.TextureLoader, PAGES)
  useMemo(() => tex.forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8 }), [tex])

  const ink = useMemo(() => inkMat(tex[6]), [tex])
  const pages = useMemo(() => [pageMat(tex[0], tex[1]), pageMat(tex[2], tex[3]), pageMat(tex[5], tex[6])], [tex])
  const pageGeo = useMemo(() => new THREE.PlaneGeometry(1, AR, 40, 1).translate(0.5, 0, 0), [])
  const layers = useMemo(() => [[0, 0.22], [0.22, 0.42], [0.42, 0.62], [0.62, 1.01]].map(([a, b]) => layerMat(tex[4], a, b)), [tex])
  const pols = useMemo(() => tex.map((t) => polaroidMat(t)), [tex])
  const board = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3a1d14', roughness: 0.6 }), [])
  const card = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.7 }), [])

  const gInk = useRef<THREE.Group>(null), gBook = useRef<THREE.Group>(null), gLay = useRef<THREE.Group>(null), gPol = useRef<THREE.Group>(null)
  const layRefs = useRef<(THREE.Mesh | null)[]>([]), polRefs = useRef<(THREE.Group | null)[]>([]), coverL = useRef<THREE.Group>(null)
  const cam = useRef<THREE.PerspectiveCamera>(null), root = useRef<THREE.Group>(null)
  const landed = useRef<number[]>(COLLAGE.map(() => -1))

  useFrame((s) => {
    const v = p.current, t = clock(s)
    ink.uniforms.uT.value = t
    ink.uniforms.uInk.value = io3(seg(0.02, 0.17, v))
    if (gInk.current) { const k = io3(seg(0.19, 0.27, v)); gInk.current.position.set(mix(0, -5.5, k), 0, 0); gInk.current.rotation.z = k * 0.3; gInk.current.visible = v < 0.27 }
    // book
    if (gBook.current) { const k = out5(seg(0.2, 0.29, v)), o = io3(seg(0.48, 0.55, v)); gBook.current.position.set(mix(4, 0, k) - o * 5, mix(-0.4, 0, k), 0); gBook.current.rotation.set(-0.5 + k * 0.15, mix(-0.6, 0, k), 0); gBook.current.visible = v > 0.19 && v < 0.56 }
    if (coverL.current) coverL.current.rotation.y = -io3(seg(0.24, 0.31, v)) * Math.PI
    pages.forEach((m, i) => { m.uniforms.uF.value = io3(seg(0.31 + i * 0.055, 0.37 + i * 0.055, v)) })
    // layers
    if (gLay.current) { const k = out5(seg(0.5, 0.57, v)), o = io3(seg(0.7, 0.76, v)); gLay.current.visible = v > 0.49 && v < 0.77; gLay.current.position.set(mix(4, 0, k) - o * 5, 0, 0); gLay.current.rotation.y = mix(-0.2, 0.75, io3(seg(0.54, 0.7, v))) + Math.sin(t * 0.3) * 0.03 }
    layRefs.current.forEach((m, i) => { if (m) m.position.z = i * mix(0.004, 0.42, io3(seg(0.55, 0.68, v))) + Math.sin(t * 0.6 + i) * 0.01 * ss(0.6, 0.7, v) })
    // polaroids: drop into the collage, then develop on their own
    if (gPol.current) gPol.current.visible = v > 0.7
    polRefs.current.forEach((g, i) => {
      if (!g) return
      const k = out5(seg(0.72 + i * 0.02, 0.84 + i * 0.02, v)), c = COLLAGE[i]
      g.position.set(mix(c[0] * 0.6, c[0], k), mix(3.5 + i * 0.4, c[1], k), mix(1.5, i * 0.01, k))
      g.rotation.set(0, 0, mix(c[2] * 6, c[2], k) + Math.sin(t * 0.5 + i) * 0.01)
      if (k > 0.98 && landed.current[i] < 0) landed.current[i] = t
      if (k < 0.5) landed.current[i] = -1
      pols[i].uniforms.uDev.value = Math.max(landed.current[i] < 0 ? 0 : Math.min(1, (t - landed.current[i]) / 3.2), ss(0.86 + i * 0.012, 0.97 + i * 0.004, v))
    })
    if (root.current && !narrow) root.current.position.x = mix(0.55, 0.2, ss(0.7, 0.8, v))
    if (cam.current) {
      const pull = io3(seg(0.86, 1, v)), col = ss(0.7, 0.8, v)
      cam.current.position.set(Math.sin(t * 0.11) * 0.06, Math.sin(t * 0.09) * 0.05, mix(narrow ? 6.4 : 5.4, narrow ? 8 : mix(5.6, 6.6, col), pull))
      cam.current.lookAt(narrow ? 0 : mix(-0.75, -0.55, col), narrow ? 0 : mix(0, -0.15, col), 0)
    }
  })

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={narrow ? 46 : 40} position={[0, 0, 4.6]} />
      <Environment resolution={64} frames={1}><Lightformer form="rect" intensity={2} position={[2, 3, 4]} scale={[5, 3, 1]} /></Environment>
      <ambientLight intensity={0.5} />
      <directionalLight position={[2, 3, 4]} intensity={1.4} castShadow />
      <group ref={root} position={[narrow ? 0 : 0.55, narrow ? 0.45 : 0, 0]} scale={narrow ? 0.62 : 1}>
        <group ref={gInk}><mesh material={ink} rotation-z={-0.04}><planeGeometry args={[1.7, 1.7 * AR]} /></mesh></group>
        <group ref={gBook} visible={false} scale={0.92}>
          <mesh material={board} position={[0.52, 0, -0.03]}><boxGeometry args={[1.08, AR + 0.06, 0.04]} /></mesh>
          <group ref={coverL}><mesh material={board} position={[0.54, 0, 0.0]}><boxGeometry args={[1.08, AR + 0.06, 0.04]} /></mesh></group>
          <mesh material={card} position={[0.5, 0, -0.005]}><planeGeometry args={[1, AR]} /></mesh>
          {pages.map((m, i) => <mesh key={i} geometry={pageGeo} material={m} position={[0, 0, 0.004 + (2 - i) * 0.002]} />)}
        </group>
        <group ref={gLay} visible={false}>
          {layers.map((m, i) => <mesh key={i} ref={(r) => { layRefs.current[i] = r }} material={m}><planeGeometry args={[1.5, 1.5 * AR]} /></mesh>)}
        </group>
        <group ref={gPol} visible={false} scale={0.95}>
          {COLLAGE.map((_, i) => (
            <group key={i} ref={(r) => { polRefs.current[i] = r }}>
              <mesh material={card} position={[0, -0.07, -0.003]} castShadow><boxGeometry args={[0.92, 1.08, 0.008]} /></mesh>
              <mesh material={pols[i]} position={[0, 0, 0.006]}><planeGeometry args={[0.8, 0.8]} /></mesh>
            </group>
          ))}
        </group>
      </group>
    </>
  )
}
