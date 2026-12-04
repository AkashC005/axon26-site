import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import { live, liveSunDir, PRESETS, stepLight, U, useWorld } from './state'
import { useAxon } from '../store'

// Drives the whole lighting state of the world. Every frame the live state eases towards
// the chosen preset; the sky shader, the sun, the fog, the environment map used for every
// reflection, the lamps and the lit windows all read from it.

const skyElev = () => live.sunElev * (1 - live.stars) + -16 * live.stars

export function LightDirector({ shadows }: { shadows: number }) {
  const { scene, gl } = useThree()
  const sun = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const sky = useMemo(() => { const s = new Sky(); s.scale.setScalar(9000); s.frustumCulled = false; return s }, [])
  const envScene = useMemo(() => { const s = new THREE.Scene(); const k = new Sky(); k.scale.setScalar(900); s.add(k); return { s, k } }, [])
  const pmrem = useMemo(() => new THREE.PMREMGenerator(gl), [gl])
  const envRT = useRef<THREE.WebGLRenderTarget | null>(null)
  const last = useRef({ el: 999, az: 999, stars: -1, t: 0 })
  const fog = useMemo(() => new THREE.FogExp2('#d89a7a', 0.0009), [])
  const sunPos = useMemo(() => new THREE.Vector3(), [])
  // interiors are lit by a studio-like room environment instead of the sky
  const roomEnv = useMemo(() => pmrem.fromScene(new RoomEnvironment(), 0.04).texture, [pmrem])
  const prevRoom = useRef<string | null>('init')

  useEffect(() => {
    scene.fog = fog
    return () => { scene.fog = null; scene.environment = null; envRT.current?.dispose(); pmrem.dispose() }
  }, [scene, fog, pmrem])

  useFrame((state, dt) => {
    const { tod, room } = useWorld.getState()
    const reduced = useAxon.getState().reducedMotion
    stepLight(PRESETS[tod], reduced ? 1 : 1 - Math.exp(-dt * 1.3))
    U.uTime.value += dt
    U.uWindows.value = live.windows
    U.uLamps.value = live.lamps
    U.uWind.value = reduced ? 0 : 1

    // sky: at night the scattering sun sinks below the horizon while the moon keeps lighting
    const el = THREE.MathUtils.degToRad(skyElev()), az = THREE.MathUtils.degToRad(live.sunAz)
    sunPos.set(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az))
    for (const k of [sky, envScene.k]) {
      const u = k.material.uniforms
      u.turbidity.value = live.turbidity; u.rayleigh.value = live.rayleigh
      u.mieCoefficient.value = live.mie; u.mieDirectionalG.value = live.mieG
      u.sunPosition.value.copy(sunPos)
    }
    gl.toneMappingExposure = live.exposure

    fog.color.copy(live.fog)
    fog.density = room ? 0 : 0.00085 * live.fogD

    if (sun.current) {
      sun.current.position.copy(liveSunDir).multiplyScalar(420)
      sun.current.color.copy(live.sun)
      sun.current.intensity = live.sunI * (room ? 0 : 1)
    }
    if (hemi.current) {
      hemi.current.color.copy(live.sky); hemi.current.groundColor.copy(live.ground)
      hemi.current.intensity = live.hemiI * (room ? 0 : 1)
    }

    // re-bake the environment map from the current sky when it has moved enough
    const L = last.current
    L.t += dt
    if (!room && (Math.abs(L.el - live.sunElev) + Math.abs(L.az - live.sunAz) + Math.abs(L.stars - live.stars) * 30 > 0.6) && L.t > 0.25) {
      L.el = live.sunElev; L.az = live.sunAz; L.stars = live.stars; L.t = 0
      const rt = pmrem.fromScene(envScene.s, 0, 1, 1000)
      envRT.current?.dispose(); envRT.current = rt
      scene.environment = rt.texture
    }
    if (room !== prevRoom.current) {
      if (room) { scene.environment = roomEnv; scene.environmentIntensity = 0.55 } else { L.el = 999; L.t = 1 }
      prevRoom.current = room
    }
    if (!room) scene.environmentIntensity = live.env
    sky.visible = !room
    void state
  })

  const size = shadows >= 3 ? 4096 : 2048
  return (
    <>
      <primitive object={sky} />
      <hemisphereLight ref={hemi} />
      <directionalLight ref={sun} castShadow={shadows > 0} shadow-mapSize={[size, size]} shadow-bias={-0.0003} shadow-normalBias={0.5}
        shadow-camera-left={-190} shadow-camera-right={190} shadow-camera-top={190} shadow-camera-bottom={-190} shadow-camera-near={10} shadow-camera-far={900} />
    </>
  )
}

// ---------------------------------------------------------------------------------------
// A soft band of haze where the sky meets the land, so distant ridges dissolve into air.
const hazeVert = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`
const hazeFrag = `varying vec3 vDir; uniform vec3 uColor; uniform float uAmount;
void main(){ float h = vDir.y; float a = smoothstep(0.22, -0.02, h) * uAmount; gl_FragColor = vec4(uColor, a); }`
export function Haze() {
  const m = useMemo(() => new THREE.ShaderMaterial({ vertexShader: hazeVert, fragmentShader: hazeFrag, uniforms: { uColor: { value: new THREE.Color() }, uAmount: { value: 0.8 } }, transparent: true, depthWrite: false, side: THREE.BackSide, fog: false }), [])
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ camera }) => {
    m.uniforms.uColor.value.copy(live.fog)
    m.uniforms.uAmount.value = 0.55 + 0.3 * live.fogD * 0.5
    ref.current?.position.copy(camera.position)
  })
  return <mesh ref={ref} material={m} renderOrder={-1} frustumCulled={false}><sphereGeometry args={[4200, 32, 16]} /></mesh>
}

// ---------------------------------------------------------------------------------------
// Stars and the moon.
export function Stars({ count = 2600 }: { count?: number }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(); const p = new Float32Array(count * 3); const s = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const u = Math.random(), v = Math.random() * 0.95 + 0.05
      const th = u * Math.PI * 2, y = v, r = Math.sqrt(1 - y * y)
      p.set([Math.cos(th) * r * 4000, y * 4000, Math.sin(th) * r * 4000], i * 3); s[i] = Math.random()
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1)); return g
  }, [count])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0 }, uTime: U.uTime },
    vertexShader: `attribute float seed; varying float vS; uniform float uTime; void main(){ vS = seed; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = mix(1.0, 2.6, pow(seed, 6.0)); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float vS; uniform float uA; uniform float uTime; void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c); float tw = 0.75+0.25*sin(uTime*(1.0+vS*3.0)+vS*40.0); gl_FragColor = vec4(vec3(0.9,0.93,1.0), smoothstep(0.5,0.0,d)*uA*tw*mix(0.35,1.0,vS)); }`,
    transparent: true, depthWrite: false, fog: false,
  }), [])
  const moon = useRef<THREE.Mesh>(null)
  const g = useRef<THREE.Group>(null)
  useFrame(({ camera }) => {
    mat.uniforms.uA.value = live.stars
    g.current?.position.copy(camera.position)
    if (moon.current) {
      moon.current.position.copy(liveSunDir).multiplyScalar(3600)
      moon.current.lookAt(0, 0, 0)
      ;(moon.current.material as THREE.MeshBasicMaterial).opacity = live.stars
    }
  })
  return (
    <group ref={g}>
      <points geometry={geo} material={mat} frustumCulled={false} />
      <mesh ref={moon}><circleGeometry args={[60, 48]} /><meshBasicMaterial color="#f3f0e6" transparent fog={false} depthWrite={false} /></mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------------------
// Clouds: camera-facing cumulus cards. The lit side turns towards the sun, the shaded side
// takes the sky colour, and they drift on the wind.
function cloudTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const x = c.getContext('2d')!
  let s = 7
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 46; i++) {
    const px = 128 + (r() - 0.5) * 150, py = 140 + (r() - 0.5) * 60 - Math.abs(r() - 0.5) * 50
    const rad = 26 + r() * 46
    const g = x.createRadialGradient(px, py - rad * 0.3, 0, px, py, rad)
    g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, Math.PI * 2); x.fill()
  }
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t
}
export function Clouds({ count = 46 }: { count?: number }) {
  const map = useMemo(cloudTexture, [])
  const mesh = useRef<THREE.InstancedMesh>(null)
  const data = useMemo(() => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4, r = 700 + Math.random() * 2300
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 620 + Math.random() * 320, s: 260 + Math.random() * 420, v: 2 + Math.random() * 3 }
  }), [count])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uSun: { value: liveSunDir }, uFog: { value: new THREE.Color() } },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv;
      vec3 center = (instanceMatrix * vec4(0.,0.,0.,1.)).xyz; float sc = length(instanceMatrix[0].xyz);
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vec3 up = vec3(0.,1.,0.);
      vec3 p = center + right * position.x * sc + up * position.y * sc * 0.55; vW = p;
      gl_Position = projectionMatrix * viewMatrix * vec4(p,1.0); }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform sampler2D uMap; uniform vec3 uLit, uShade, uSun, uFog;
      void main(){ vec4 t = texture2D(uMap, vUv); vec3 v = normalize(vW - cameraPosition);
        float toward = pow(max(dot(v, normalize(uSun)), 0.0), 6.0);
        float top = smoothstep(0.25, 0.85, vUv.y);
        vec3 c = mix(uShade, uLit, clamp(top*0.8 + toward*0.8 + 0.15, 0.0, 1.0));
        float far = smoothstep(800.0, 3600.0, length(vW.xz - cameraPosition.xz));
        c = mix(c, uFog, far*0.6);
        gl_FragColor = vec4(c, t.a * (1.0 - far*0.35)); }`,
    transparent: true, depthWrite: false, fog: false,
  }), [map])
  const tmp = useMemo(() => new THREE.Object3D(), [])
  useFrame((_, dt) => {
    mat.uniforms.uLit.value.copy(live.cloudLit); mat.uniforms.uShade.value.copy(live.cloudShade); mat.uniforms.uFog.value.copy(live.fog)
    const m = mesh.current; if (!m) return
    data.forEach((d, i) => {
      d.x += d.v * dt * U.uWind.value; if (d.x > 3000) d.x = -3000
      tmp.position.set(d.x, d.y, d.z); tmp.scale.setScalar(d.s); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={mesh} args={[undefined, undefined, count]} material={mat} frustumCulled={false} renderOrder={1}><planeGeometry args={[1, 1]} /></instancedMesh>
}

// ---------------------------------------------------------------------------------------
// Low mist lying in the valleys and over the lake, strongest at sunrise.
export function Mist() {
  const mat = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!
    const img = x.createImageData(128, 128)
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
      let v = 0, a = 0.5, f = 1
      for (let o = 0; o < 4; o++) { v += a * (Math.sin((i * f) / 9.3 + Math.cos((j * f) / 7.1)) * Math.cos((j * f) / 11.7 + Math.sin((i * f) / 13.1)) * 0.5 + 0.5); f *= 2; a *= 0.5 }
      const k = (j * 128 + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = Math.max(0, v - 0.45) * 400
    }
    x.putImageData(img, 0, 0)
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4)
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.3, fog: false, color: '#ffffff' })
  }, [])
  const sheets = useMemo(() => [[260, 3, 190, 520], [-420, 18, 60, 900], [120, 8, -420, 700], [600, 10, -100, 800]] as const, [])
  useFrame((_, dt) => {
    mat.map!.offset.x += dt * 0.004 * U.uWind.value
    mat.opacity = live.mist * 0.38
    mat.color.copy(live.fog).lerp(live.cloudLit, 0.4)
  })
  return <>{sheets.map(([x, y, z, s], i) => <mesh key={i} material={mat} position={[x, y, z]} rotation={[-Math.PI / 2, 0, i]} renderOrder={2}><planeGeometry args={[s, s]} /></mesh>)}</>
}
