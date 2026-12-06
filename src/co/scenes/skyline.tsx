// Hospitality — the institute's building under a moving sky. The photograph stands in depth,
// soft clouds drift past in front of it at different distances, their shadows cross the facade,
// and the light warms from morning to late afternoon as the section passes.
import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { glslNoise } from '../../xp/noise'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { mix } from '../util3d'

const AR = 2263 / 1600

const facade = (tex: THREE.Texture) => new THREE.ShaderMaterial({
  uniforms: { uTex: { value: tex }, uT: { value: 0 }, uP: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `${glslNoise}
    uniform sampler2D uTex; uniform float uT, uP; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(uTex, vUv).rgb;
      // cloud shadows drifting across the photograph
      float sh = smoothstep(0.1, 0.6, snoise(vec3(vUv * vec2(1.6, 2.2) + vec2(uT * 0.025, 0.0), uT * 0.02)));
      c *= 1.0 - sh * 0.22;
      // a band of sunlight that moves across the facade with the scroll
      float band = exp(-pow((vUv.x + vUv.y * 0.35 - mix(-0.2, 1.3, uP)) * 3.2, 2.0));
      vec3 warm = mix(vec3(1.0, 0.96, 0.9), vec3(1.08, 0.9, 0.74), uP);
      c = c * warm + band * vec3(1.0, 0.82, 0.58) * 0.16;
      // soft vignette into the page
      vec2 q = vUv - 0.5; float v = smoothstep(0.75, 0.32, length(q * vec2(1.0, 0.8)));
      gl_FragColor = vec4(c, v);
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false,
})

const cloud = (seed: number) => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uS: { value: seed }, uO: { value: 0.8 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `${glslNoise}
    uniform float uT, uS, uO; varying vec2 vUv;
    void main(){
      vec2 q = vUv - 0.5; float fall = smoothstep(0.5, 0.1, length(q * vec2(1.0, 2.2)));
      float n = snoise(vec3(vUv * vec2(3.0, 1.6) + uS, uT * 0.03)) * 0.5 + snoise(vec3(vUv * vec2(7.0, 3.5) - uS, uT * 0.05)) * 0.25;
      float a = smoothstep(-0.05, 0.6, n) * fall * uO;
      vec3 col = mix(vec3(0.86, 0.88, 0.92), vec3(1.0, 0.97, 0.92), vUv.y);
      gl_FragColor = vec4(col, a);
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false,
})

const CLOUDS = [
  { x: -1.8, y: 1.55, z: 0.6, w: 2.6, s: 1.3, v: 0.05 },
  { x: 1.2, y: 1.2, z: 1.1, w: 2.2, s: 4.1, v: 0.08 },
  { x: -0.4, y: 0.9, z: 1.7, w: 2.8, s: 7.7, v: 0.11 },
  { x: 2.4, y: -0.4, z: 2.2, w: 2.0, s: 2.9, v: 0.14 },
]

export function Skyline({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3)
  const narrow = useNarrow()
  const clock = useClock()
  const tex = useLoader(THREE.TextureLoader, 'assets/building.jpg')
  useMemo(() => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8 }, [tex])
  const fm = useMemo(() => facade(tex), [tex])
  const cms = useMemo(() => CLOUDS.map((c) => cloud(c.s)), [])
  const cl = useRef<(THREE.Mesh | null)[]>([]), cam = useRef<THREE.PerspectiveCamera>(null), photo = useRef<THREE.Mesh>(null)

  useFrame((s) => {
    const v = p.current, t = clock(s)
    fm.uniforms.uT.value = t; fm.uniforms.uP.value = v
    cl.current.forEach((m, i) => {
      if (!m) return
      const c = CLOUDS[i], drift = ((t * c.v + v * (0.6 + i * 0.35) + i * 0.7) % 1) * 7 - 3.5
      m.position.set(c.x * 0.2 + drift, c.y, c.z); cms[i].uniforms.uT.value = t
      cms[i].uniforms.uO.value = 0.75 * (1 - Math.max(0, Math.abs(drift) - 2.4) / 1.1)
    })
    if (photo.current) photo.current.position.y = mix(-0.15, 0.15, v)
    if (cam.current) {
      cam.current.position.set(mix(0.25, -0.25, v), mix(-0.2, 0.25, v), narrow ? 6.2 : mix(5.1, 4.6, v))
      cam.current.lookAt(0, 0, 0)
    }
  })

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={narrow ? 40 : 31} position={[0, 0, 5]} />
      <mesh ref={photo} material={fm}><planeGeometry args={[3.4 / AR * 1.0, 3.4]} /></mesh>
      {CLOUDS.map((c, i) => <mesh key={i} ref={(m) => { cl.current[i] = m }} material={cms[i]} renderOrder={2 + i}><planeGeometry args={[c.w, c.w * 0.42]} /></mesh>)}
    </>
  )
}
