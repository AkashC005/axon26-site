// Prototype B — "Paper City". The brochure lies open on a desk; the institute rises out of the
// printed page as a miniature, lit by a sun that sets as the visitor scrolls. Windows come on one
// by one, the street lamps glow, and the camera enters a lit window.
import { useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Text3D, ContactShadows } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, ToneMapping, N8AO, TiltShift } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { useModel } from '../../world/model'
import { glslNoise } from '../noise'
import { isStudio, mix, smooth, useClock, useNarrow, useSmoothProg, XA, type Prog } from '../kit'
import { useAxon } from '../../store'

const PAGE = (n: number) => `assets/cine/pages/p${String(n).padStart(2, '0')}.webp`
const TEX = 'assets/world/tex/'
const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.012)]
const TARGET = new THREE.Vector3(2.62, 0.76, 0.302) // the window the camera enters

/** Concrete-and-glass facade drawn per pixel from world position: floors, mullions, windows. */
function useFacade() {
  return useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#e0d2bc', roughness: 0.82, metalness: 0, clippingPlanes: clip, clipShadows: true })
    const u = { uNight: { value: 0 }, uTarget: { value: TARGET } }
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u)
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed,1.0)).xyz; vN = normalize(mat3(modelMatrix) * objectNormal);')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; varying vec3 vN; uniform float uNight; uniform vec3 uTarget; float wWin; float wLit; vec3 wCol;
        float h1(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
        ${glslNoise}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        wWin = 0.0; wLit = 0.0; wCol = vec3(0.0);
        if (abs(vN.y) < 0.5) {
          float u = abs(vN.x) > 0.5 ? vW.z : vW.x; float v = vW.y;
          float floorH = 0.3, colW = 0.2;
          float fu = fract(u / colW), fv = fract(v / floorH);
          float fl = floor(v / floorH), co = floor(u / colW);
          float gnd = step(v, floorH);
          float wu = mix(0.16, 0.06, gnd), wv0 = mix(0.26, 0.12, gnd);
          float pil = step(3.0, mod(co, 4.0)) * (1.0 - gnd);
          wWin = step(wu, fu) * step(fu, 1.0 - wu) * step(wv0, fv) * step(fv, 0.86) * (1.0 - pil);
          float rev = step(wu, fu) * step(fu, 1.0 - wu) * step(wv0, fv) * step(fv, 0.86 + 0.05) * (1.0 - pil);
          diffuseColor.rgb *= 1.0 - 0.45 * (rev - wWin);
          diffuseColor.rgb *= 1.0 + 0.06 * pil;
          float slab = 1.0 - smoothstep(0.0, 0.035, fv) * smoothstep(0.035, 0.0, fv - 0.965);
          diffuseColor.rgb *= 0.93 + 0.07 * snoise(vW * 18.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.82, step(fv, 0.04));
          float id = co * 13.0 + fl * 101.0 + floor(vN.x * 3.0 + vN.z * 5.0 + 0.5) * 7.0;
          // interior mapping: trace the view ray into a small room behind each window
          vec3 V = normalize(vW - cameraPosition);
          vec3 T = abs(vN.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
          float ww = colW * (1.0 - 2.0 * wu), wh = floorH * (0.86 - wv0), dep = 0.24;
          vec3 ro = vec3((fu - wu) / (1.0 - 2.0 * wu), (fv - wv0) / (0.86 - wv0), 0.0);
          vec3 rd = vec3(dot(V, T) / ww, V.y / wh, max(-dot(V, vN), 0.05) / dep);
          rd.x = abs(rd.x) < 1e-3 ? 1e-3 : rd.x; rd.y = abs(rd.y) < 1e-3 ? 1e-3 : rd.y;
          ro.xy = clamp(ro.xy, 0.001, 0.999);
          float tx = rd.x > 0.0 ? (1.0 - ro.x) / rd.x : -ro.x / rd.x;
          float ty = rd.y > 0.0 ? (1.0 - ro.y) / rd.y : -ro.y / rd.y;
          float tz = 1.0 / rd.z;
          float tt = max(min(tx, min(ty, tz)), 0.0); vec3 hp = clamp(ro + rd * tt, 0.0, 1.0);
          float rr = h1(id + 1.0);
          vec3 wall = mix(vec3(0.92, 0.78, 0.6), vec3(0.75, 0.86, 0.84), step(0.75, rr));
          vec3 room;
          if (tt == tz) { // back wall with a desk and a shelf
            room = wall * 0.85;
            room *= 1.0 - 0.55 * step(hp.y, 0.34) * step(0.18, hp.x) * step(hp.x, 0.78);
            room *= 1.0 - 0.35 * step(0.62, hp.y) * step(hp.y, 0.7) * step(0.5, hp.x);
          } else if (tt == ty) {
            room = rd.y < 0.0 ? vec3(0.42, 0.28, 0.18) * (0.7 + 0.3 * hp.z) : vec3(1.0, 0.95, 0.85) * (1.0 - 0.7 * length(hp.xz - vec2(0.5, 0.55)));
          } else { room = wall * 0.62; }
          room *= mix(1.0, 0.55, hp.z);
          float rnd = h1(id);
          float on = step(rnd, uNight * 0.62 - 0.05);
          float tgt = 1.0 - smoothstep(0.08, 0.16, distance(vW, uTarget));
          wLit = wWin * max(on, tgt * step(0.05, uNight));
          vec3 R = reflect(V, vN);
          vec3 sky = mix(vec3(0.95, 0.62, 0.38), vec3(0.3, 0.42, 0.55), clamp(R.y * 1.5 + 0.2, 0.0, 1.0));
          float fres = 0.15 + 0.6 * pow(1.0 - max(-dot(V, vN), 0.0), 3.0);
          vec3 dayGlass = mix(room * 0.3, sky, fres);
          vec3 nightGlass = mix(room * 0.03, vec3(0.05, 0.07, 0.09), fres);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(dayGlass, nightGlass, uNight), wWin);
          wCol = room * mix(vec3(1.0, 0.72, 0.46), vec3(1.0, 0.9, 0.78), h1(id + 3.0)) * (0.7 + 0.6 * h1(id + 5.0) + tgt * 0.8);
        }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.6, wWin);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += wCol * wLit * 1.7 * smoothstep(0.0, 0.35, uNight);')
    }
    ;(m as unknown as { _u: typeof u })._u = u
    return { m, u }
  }, [])
}

function Block({ size, at, mat, rise, delay = 0 }: { size: [number, number, number]; at: [number, number, number]; mat: THREE.Material; rise: { current: number }; delay?: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    if (!ref.current) return
    const k = smooth(delay, delay + 0.55, rise.current)
    ref.current.position.y = (k - 1) * (size[1] + 0.05)
  })
  return (
    <group ref={ref}>
      <mesh position={[at[0], at[1] + size[1] / 2, at[2]]} material={mat} castShadow receiveShadow><boxGeometry args={size} /></mesh>
      {/* parapet */}
      <mesh position={[at[0], at[1] + size[1] + 0.02, at[2]]} material={mat} castShadow><boxGeometry args={[size[0] + 0.04, 0.04, size[2] + 0.04]} /></mesh>
    </group>
  )
}

/** A printed brochure page lying on the desk, slightly lifted at the outer edge. */
function Page({ n, x, flip = 1, plain = false }: { n: number; x: number; flip?: 1 | -1; plain?: boolean }) {
  const map = useLoader(THREE.TextureLoader, PAGE(n))
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(6, 9.42, 40, 2); g.rotateX(-Math.PI / 2)
    const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) * flip + 3) / 6; p.setY(i, 0.12 * Math.pow(u, 3) + 0.05 * Math.sin(u * Math.PI)) }
    g.computeVertexNormals(); return g
  }, [flip])
  const mat = useMemo(() => { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return plain ? new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 0.95 }) : new THREE.MeshStandardMaterial({ map, roughness: 0.9 }) }, [map, plain])
  return <mesh geometry={geo} material={mat} position={[x, 0, 0]} receiveShadow />
}

function Desk() {
  const [d, nrm, arm] = useLoader(THREE.TextureLoader, [`${TEX}wood_floor_diff.webp`, `${TEX}wood_floor_nor.webp`, `${TEX}wood_floor_arm.webp`])
  const mat = useMemo(() => {
    for (const t of [d, nrm, arm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3) }
    d.colorSpace = THREE.SRGBColorSpace
    return new THREE.MeshStandardMaterial({ map: d, normalMap: nrm, roughnessMap: arm, color: '#4a3326', roughness: 0.78 })
  }, [d, nrm, arm])
  return <mesh rotation-x={-Math.PI / 2} position-y={-0.03} material={mat} receiveShadow><planeGeometry args={[60, 60]} /></mesh>
}

function Lamp({ at, night }: { at: [number, number, number]; night: { current: number } }) {
  const { scene } = useModel('street_lamp_01.glb')
  const obj = useMemo(() => { const o = scene.clone(true); o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true } }); return o }, [scene])
  const bulb = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffc98a', toneMapped: false }), [])
  const l = useRef<THREE.PointLight>(null)
  useFrame(() => { const k = smooth(0.45, 0.7, night.current); bulb.color.setScalar(0.15 + k * 4).multiply(new THREE.Color('#ffc98a')); if (l.current) l.current.intensity = k * 1.4 })
  return (
    <group position={at}>
      <primitive object={obj} scale={0.13} />
      <mesh position={[0, 0.67, 0]} material={bulb}><sphereGeometry args={[0.028, 12, 8]} /></mesh>
      <pointLight ref={l} position={[0, 0.6, 0.05]} color="#ffb874" distance={1.6} decay={2} intensity={0} />
    </group>
  )
}

function Shrub({ at, s = 0.18, r = 0 }: { at: [number, number, number]; s?: number; r?: number }) {
  const { scene } = useModel('shrub_02.glb')
  const obj = useMemo(() => { const o = scene.clone(true); o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } }); return o }, [scene])
  return <primitive object={obj} position={at} scale={s} rotation-y={r} />
}

const KEYS: [number, [number, number, number], [number, number, number]][] = [
  [0.0, [-5.5, 8.2, 11.5], [1.2, 0.6, -0.2]],
  [0.25, [6.8, 4.6, 9.5], [2.4, 0.9, -0.4]],
  [0.5, [5.2, 1.0, 5.2], [2.8, 1.2, -0.4]],
  [0.75, [3.3, 0.85, 2.1], [2.62, 0.78, 0]],
  [0.92, [2.66, 0.77, 0.75], [2.62, 0.76, 0]],
  [1.0, [2.625, 0.762, 0.36], [2.62, 0.76, 0]],
]
const cP = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, 'centripetal')
const cT = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[2])), false, 'centripetal')
const at = (p: number) => { for (let i = 0; i < KEYS.length - 1; i++) if (p <= KEYS[i + 1][0]) return (i + (p - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])) / (KEYS.length - 1); return 1 }

export function City({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3)
  const narrow = useNarrow()
  const q = useAxon((s) => s.quality)
  const reduced = useAxon((s) => s.reducedMotion)
  const full = q === 'cinematic' || isStudio()
  const night = useRef(0), rise = useRef(0)
  const facade = useFacade()
  const clock = useClock()
  const { camera, scene, gl } = useThree()
  gl.localClippingEnabled = true
  const sun = useRef<THREE.DirectionalLight>(null), moon = useRef<THREE.DirectionalLight>(null), hemi = useRef<THREE.HemisphereLight>(null)
  const bronze = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#b37b4a', metalness: 1, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.15 }), [])
  const bg = useMemo(() => ({ day: new THREE.Color('#2a1d14'), night: new THREE.Color('#05080b'), c: new THREE.Color() }), [])
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3() }), [])
  const t0 = useRef<number | null>(null)

  useFrame((s) => {
    const v = p.current, t = clock(s)
    if (t0.current === null) t0.current = t
    rise.current = isStudio() || reduced ? 2 : Math.min(2, (t - t0.current) / 2.2)
    night.current = smooth(0.18, 0.62, v)
    facade.u.uNight.value = night.current
    const cam = camera as THREE.PerspectiveCamera
    cam.fov = narrow ? 50 : 32; cam.near = 0.02; cam.updateProjectionMatrix()
    const u = at(v); cP.getPoint(u, tmp.pos); cT.getPoint(u, tmp.tgt)
    const sway = 1 - smooth(0.7, 0.95, v)
    tmp.pos.x += Math.sin(t * 0.11) * 0.25 * sway; tmp.pos.y += Math.sin(t * 0.14) * 0.12 * sway
    if (narrow && v < 0.5) tmp.pos.multiplyScalar(1.25)
    camera.position.copy(tmp.pos); camera.lookAt(tmp.tgt)
    // the sun swings round and sets; the moon takes over
    const a = mix(0.32, -0.12, smooth(0.0, 0.6, v))
    if (sun.current) { sun.current.position.set(-14 * Math.cos(a * 0.8), 14 * Math.sin(a) + 0.5, -6 + v * 10); sun.current.intensity = mix(6.5, 0, smooth(0.25, 0.55, v)) }
    if (moon.current) moon.current.intensity = smooth(0.45, 0.8, v) * 0.5
    if (hemi.current) hemi.current.intensity = mix(0.5, 0.06, night.current)
    scene.environmentIntensity = mix(0.9, 0.12, night.current)
    bg.c.copy(bg.day).lerp(bg.night, night.current); scene.background = bg.c
    if (!scene.fog) scene.fog = new THREE.Fog('#2a1d14', 14, 34)
    ;(scene.fog as THREE.Fog).color.copy(bg.c)
  })

  const m = facade.m
  return (
    <>
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#1d1510']} />
        <Lightformer form="rect" intensity={3} color="#ffc28a" position={[-8, 4, 2]} scale={[8, 4, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.4} color="#d7e4ee" position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ffe2c4" position={[6, 3, 6]} scale={[6, 3, 1]} />
      </Environment>
      <hemisphereLight ref={hemi} args={['#ffe2c4', '#3a2418', 0.5]} />
      <directionalLight ref={sun} position={[-13, 4.5, -4]} intensity={6.5} color="#ffb877" castShadow
        shadow-mapSize={[full ? 4096 : 2048, full ? 4096 : 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-near={1} shadow-camera-far={40} />
      <directionalLight ref={moon} position={[6, 9, 6]} intensity={0} color="#8fb1d6" />

      <Desk />
      <Page n={2} x={-3.05} flip={-1} plain />
      <Page n={1} x={3.05} />

      {/* the institute, rising out of the right-hand page */}
      <Block size={[4.2, 2.1, 1.4]} at={[3.0, 0, -0.4]} mat={m} rise={rise} delay={0.15} />
      <Block size={[1.0, 3.3, 1.0]} at={[4.75, 0, -0.55]} mat={m} rise={rise} delay={0.35} />
      <Block size={[2.4, 0.9, 1.1]} at={[1.6, 0, -1.55]} mat={m} rise={rise} delay={0.5} />
      <Block size={[1.3, 1.5, 0.9]} at={[0.9, 0, -0.5]} mat={m} rise={rise} delay={0.6} />
      <Block size={[1.6, 0.06, 0.55]} at={[3.0, 0.34, 0.55]} mat={m} rise={rise} delay={0.8} />
      {[-0.7, -0.25, 0.25, 0.7].map((x) => <Block key={x} size={[0.035, 0.34, 0.035]} at={[3.0 + x, 0, 0.78]} mat={m} rise={rise} delay={0.85} />)}

      <Shrub at={[1.2, 0, 1.1]} /><Shrub at={[4.9, 0, 0.9]} s={0.2} r={1} /><Shrub at={[5.6, 0, -1.6]} s={0.16} r={2} /><Shrub at={[0.4, 0, -1.9]} s={0.15} r={3} />
      {[1.7, 2.6, 3.5, 4.4].map((x, i) => <Lamp key={x} at={[x, 0, 1.25 + (i % 2) * 0.04]} night={night} />)}

      {/* the name, standing on the left-hand page */}
      <group position={[-5.2, 0.02, 1.0]} rotation-y={0.18}>
        <Text3D font={`${XA}bodoni.typeface.json`} size={1.45} height={0.32} curveSegments={20} bevelEnabled bevelSize={0.012} bevelThickness={0.02} bevelSegments={3} castShadow receiveShadow material={bronze}>AXON</Text3D>
        <Text3D font={`${XA}bodoni-i.typeface.json`} size={0.9} height={0.22} curveSegments={20} bevelEnabled bevelSize={0.01} bevelThickness={0.016} bevelSegments={3} position={[4.95, 0, 0.1]} castShadow material={bronze}>26</Text3D>
      </group>
      <ContactShadows position={[0, 0.005, 0]} scale={16} blur={2.4} opacity={0.35} far={3} resolution={512} color="#1a0f08" />

      <EffectComposer multisampling={full ? 4 : 0} enableNormalPass={false}>
        {full ? <N8AO halfRes aoRadius={0.35} intensity={2.4} distanceFalloff={0.4} /> : <></>}
        <TiltShift offset={0.06} focusArea={0.42} feather={0.32} />
        <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.85} luminanceSmoothing={0.25} />
        <Vignette eskil={false} offset={0.2} darkness={0.6} />
        <ToneMapping mode={ToneMappingMode.AGX} />
      </EffectComposer>
    </>
  )
}
