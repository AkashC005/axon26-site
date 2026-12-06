import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { useT } from '../three'

/** Retro-futurist CRT built from parts: a moulded shell, a curved glass tube face and a
 *  phosphor display that rolls and flickers. */
export function CRT({ text = 'QUIZARDRY', sub = 'AXON ’26', hue = '#ffb35c', scale = 1, shell = '#d8cfbd', day = false }: { text?: string; sub?: string; hue?: string; scale?: number; shell?: string; day?: boolean }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 768
    const x = c.getContext('2d')!
    x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 768)
    x.fillStyle = hue; x.textAlign = 'center'
    x.font = '700 150px "Courier New", monospace'; x.fillText(text, 512, 400)
    x.font = '400 54px "Courier New", monospace'; x.globalAlpha = 0.75; x.fillText(sub, 512, 500)
    x.globalAlpha = 0.5; x.fillRect(150, 560, 724, 6)
    for (let i = 0; i < 18; i++) x.fillRect(150 + i * 42, 600, 26, 26 * ((i * 7) % 5 + 1) / 5)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  }, [text, sub, hue])
  const screen = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uMap: { value: tex }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; uniform float uTime;
      void main(){
        vec2 uv = vUv - 0.5; uv *= 1.0 + dot(uv, uv) * 0.18; uv += 0.5;
        float r = texture2D(uMap, uv + vec2(0.0018, 0.0)).r, g = texture2D(uMap, uv).g, b = texture2D(uMap, uv - vec2(0.0018, 0.0)).b;
        vec3 c = vec3(r, g, b);
        c += texture2D(uMap, uv, 3.0).rgb * 0.55;
        float scan = 0.78 + 0.22 * sin(uv.y * 900.0);
        float roll = smoothstep(0.0, 0.08, abs(fract(uv.y - uTime * 0.08) - 0.5)) * 0.12 + 0.88;
        float vig = smoothstep(0.75, 0.25, length(vUv - 0.5));
        float flick = 0.96 + 0.04 * sin(uTime * 60.0);
        vec3 base = vec3(0.02, 0.025, 0.02);
        gl_FragColor = vec4((base + c * 1.6) * scan * roll * vig * flick, 1.0);
      }`,
  }), [tex])
  const t = useT()
  useFrame((s) => { screen.uniforms.uTime.value = t(s) })
  const plastic = useMemo(() => new THREE.MeshPhysicalMaterial({ color: shell, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.5 }), [shell])
  const dark = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#1a1a1a', roughness: 0.6 }), [])
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 }), [])
  const face = useMemo(() => { const g = new THREE.SphereGeometry(2.2, 48, 48, Math.PI / 2 - 0.2, 0.4, Math.PI / 2 - 0.15, 0.3); return g }, [])
  return (
    <group scale={scale}>
      <RoundedBox args={[1, 0.84, 0.9]} radius={0.08} smoothness={6} material={plastic} castShadow receiveShadow position={[0, 0, -0.1]} />
      <RoundedBox args={[0.78, 0.66, 0.6]} radius={0.12} smoothness={6} material={plastic} castShadow position={[0, 0.0, -0.62]} />
      <RoundedBox args={[0.86, 0.68, 0.06]} radius={0.04} smoothness={4} material={dark} position={[0, 0.03, 0.34]} />
      <mesh geometry={face} material={screen} position={[0, 0.03, 0.37 - 2.2 + 0.03]} rotation-y={0} />
      <mesh geometry={face} material={glass} position={[0, 0.03, 0.375 - 2.2 + 0.03]} scale={1.003} />
      <mesh material={dark} position={[0.36, -0.36, 0.36]}><cylinderGeometry args={[0.028, 0.028, 0.04, 24]} /></mesh>
      <mesh material={dark} position={[0.27, -0.36, 0.36]}><cylinderGeometry args={[0.028, 0.028, 0.04, 24]} /></mesh>
      <pointLight color={hue} intensity={day ? 0.4 : 1.8} distance={2.4} position={[0, 0, 0.8]} />
    </group>
  )
}

