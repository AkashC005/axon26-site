import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { useAxon } from '../store'
import { ASPECT, MEDALLION, WINDOWS } from './building'

const vert = /* glsl */ `
varying vec2 vUv;
uniform float uTime; uniform float uMotion;
void main(){
  vUv = uv;
  vec3 p = position;
  // a barely-there breathing of the façade, like heat over a street at night
  p.z += sin(uv.y*9.0 + uTime*0.6) * 0.004 * uMotion;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
}`

const frag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMap;
uniform float uTime, uNight, uHover, uMotion;
uniform vec4 uWin[11];
uniform vec2 uMouse;
float box(vec2 uv, vec4 r, float soft){
  vec2 a = smoothstep(r.xy - soft, r.xy + soft, uv) * (1.0 - smoothstep(r.xy + r.zw - soft, r.xy + r.zw + soft, uv));
  return a.x*a.y;
}
void main(){
  vec2 uv = vUv;
  vec2 tuv = vec2(uv.x, 1.0-uv.y);
  vec3 col = texture2D(uMap, uv).rgb;
  float lum = dot(col, vec3(.299,.587,.114));
  // windows mask
  float win = 0.0; float hov = 0.0;
  for(int i=0;i<11;i++){
    float b = box(tuv, uWin[i], 0.004);
    win = max(win, b);
    if(abs(float(i)-uHover) < 0.5) hov = b;
  }
  // day: lift the wall towards a dusty morning blue-grey, dim the window lamps
  vec3 day = mix(col, vec3(lum)*vec3(1.06,1.02,.95), .35) * 1.35 + vec3(.05,.06,.07);
  day = mix(day, col*0.85 + vec3(.08,.09,.1), win);
  // night: the cover as painted, walls a touch deeper, lamps warmer
  vec3 night = col * mix(1.0, 1.1, win) + vec3(.012,.014,.02);
  night += win * vec3(.06,.035,.0) * (0.8 + 0.2*sin(uTime*1.3 + tuv.y*30.0)) * uMotion;
  vec3 c = mix(day, night, uNight);
  // hovered window: the lamp inside brightens, a warm halo spills onto the wall
  vec4 r = uHover >= 0.0 ? uWin[int(uHover)] : vec4(-1.);
  float halo = 0.0;
  if(uHover >= 0.0){
    vec2 cc = r.xy + r.zw*.5; float d = length((tuv-cc)*vec2(1.0,1.41));
    halo = exp(-d*7.0) * 0.55;
  }
  c += hov * col * 0.55 + halo * vec3(1.0,.72,.38) * (1.0-hov) * 0.35;
  // the street lamp beside the medallion throws light onto the wall
  float lamp = exp(-length((tuv-vec2(.30,.445))*vec2(1.,1.4))*6.0);
  c += lamp * vec3(.9,.65,.35) * .18 * uNight;
  // pointer as a soft torch (subtle)
  float torch = exp(-length((tuv-uMouse)*vec2(1.,1.41))*9.0);
  c += torch * vec3(.95,.8,.6) * .06;
  gl_FragColor = vec4(c,1.0);
}`

function Facade() {
  const map = useLoader(THREE.TextureLoader, 'assets/building.jpg')
  map.colorSpace = THREE.NoColorSpace // sampled and written as sRGB values: the façade keeps the cover's exact colour
  map.anisotropy = 4
  const mat = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(() => ({
    uMap: { value: map }, uTime: { value: 0 }, uNight: { value: 1 }, uHover: { value: -1 }, uMotion: { value: 1 },
    uMouse: { value: new THREE.Vector2(-2, -2) },
    uWin: { value: WINDOWS.map((w) => new THREE.Vector4(w.x, w.y, w.w, w.h)) },
  }), [map])
  useFrame((s, dt) => {
    const st = useAxon.getState()
    const u = uniforms
    u.uTime.value += dt
    u.uMotion.value = st.reducedMotion ? 0 : 1
    u.uNight.value = THREE.MathUtils.damp(u.uNight.value, st.night, 3, dt)
    u.uHover.value = st.hoverWindow
    u.uMouse.value.lerp(new THREE.Vector2(s.pointer.x * 0.5 + 0.5, 0.5 - s.pointer.y * 0.5), 0.12)
  })
  return (
    <mesh>
      <planeGeometry args={[ASPECT, 1, 48, 64]} />
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} />
    </mesh>
  )
}

function Medallion() {
  const tex = useLoader(THREE.TextureLoader, 'assets/medallion.png')
  tex.colorSpace = THREE.SRGBColorSpace
  tex.center.set(0.5, 0.5)
  tex.rotation = Math.PI / 2
  const g = useRef<THREE.Group>(null)
  const spin = useRef(0)
  const r = MEDALLION.r * ASPECT
  const pos: [number, number, number] = [(MEDALLION.u - 0.5) * ASPECT, 0.5 - MEDALLION.v, 0.035]
  const mats = useMemo(() => {
    const rim = new THREE.MeshStandardMaterial({ color: '#8a6a3e', metalness: 0.85, roughness: 0.38 })
    const face = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.35, roughness: 0.55, transparent: true })
    const back = new THREE.MeshStandardMaterial({ color: '#3b2c1a', metalness: 0.7, roughness: 0.5 })
    return [rim, face, back]
  }, [tex])
  useFrame((s, dt) => {
    if (!g.current) return
    const reduced = useAxon.getState().reducedMotion
    const tx = reduced ? 0 : s.pointer.y * 0.18
    const ty = reduced ? 0 : s.pointer.x * 0.28
    spin.current = THREE.MathUtils.damp(spin.current, 0, 2.2, dt)
    g.current.rotation.x = THREE.MathUtils.damp(g.current.rotation.x, -tx, 4, dt)
    g.current.rotation.y = THREE.MathUtils.damp(g.current.rotation.y, ty + spin.current, 4, dt)
  })
  return (
    <group ref={g} position={pos} onClick={() => { if (!useAxon.getState().reducedMotion) spin.current = Math.PI * 2 }}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mats}>
        <cylinderGeometry args={[r, r, 0.022, 96, 1]} />
      </mesh>
    </group>
  )
}

function Dust({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * ASPECT * 1.1
      p[i * 3 + 1] = (Math.random() - 0.5) * 1.05
      p[i * 3 + 2] = Math.random() * 0.25 + 0.02
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [count])
  useFrame((_, dt) => {
    if (!ref.current || useAxon.getState().reducedMotion) return
    const a = ref.current.geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < count; i++) {
      let y = a.getY(i) + dt * 0.006 * (1 + (i % 5) * 0.3)
      if (y > 0.53) y = -0.53
      a.setY(i, y)
      a.setX(i, a.getX(i) + Math.sin(y * 20 + i) * dt * 0.002)
    }
    a.needsUpdate = true
  })
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.0035} color="#f3c48a" transparent opacity={0.55} depthWrite={false} sizeAttenuation />
    </points>
  )
}

function Rig() {
  const { camera, size } = useThree()
  useFrame((s, dt) => {
    const reduced = useAxon.getState().reducedMotion
    const cam = camera as THREE.PerspectiveCamera
    // fit the façade to the canvas exactly
    const fov = cam.fov * Math.PI / 180
    const aspect = size.width / size.height
    const fitH = 1, fitW = ASPECT
    const dist = Math.max(fitH / (2 * Math.tan(fov / 2)), fitW / (2 * Math.tan(fov / 2) * aspect))
    const px = reduced ? 0 : s.pointer.x * 0.012
    const py = reduced ? 0 : s.pointer.y * 0.012
    cam.position.x = THREE.MathUtils.damp(cam.position.x, px, 3, dt)
    cam.position.y = THREE.MathUtils.damp(cam.position.y, py, 3, dt)
    cam.position.z = dist
    cam.lookAt(0, 0, 0)
  })
  return null
}

export default function BuildingScene() {
  const quality = useAxon((s) => s.quality)
  const dpr: [number, number] = quality === 'cinematic' ? [1, 2] : quality === 'balanced' ? [1, 1.5] : [1, 1]
  return (
    <Canvas dpr={dpr} camera={{ fov: 28, position: [0, 0, 2], near: 0.1, far: 10 }} gl={{ antialias: quality !== 'light', powerPreference: 'high-performance' }} aria-hidden="true">
      <Rig />
      <ambientLight intensity={0.9} />
      <pointLight position={[-0.16, 0.06, 0.25]} intensity={0.9} distance={1.0} color="#ffbf73" />
      <directionalLight position={[0.4, 0.6, 1]} intensity={0.6} color="#c9d4ff" />
      <Facade />
      <Medallion />
      {quality !== 'light' && <Dust count={quality === 'cinematic' ? 420 : 180} />}
      {quality === 'cinematic' && (
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.35} luminanceThreshold={0.8} luminanceSmoothing={0.2} mipmapBlur />
          <Vignette offset={0.35} darkness={0.35} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
