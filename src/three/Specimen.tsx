import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useAxon } from '../store'
import type { Form } from '../data/axon'

// An X-ray specimen: procedural anatomy forms drawn with a fresnel "film" shader.
// The pointer sweeps a reveal plane through it (signature effect L, X-ray reveal).

const vert = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying vec3 vP;
uniform float uTime, uMotion, uWobble;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
void main(){
  vec3 p = position;
  float n = sin(p.x*6.0+uTime*.9)*sin(p.y*5.0+uTime*.7)*sin(p.z*7.0);
  p += normal * n * uWobble * uMotion;
  vec4 wp = modelMatrix * vec4(p,1.0);
  vP = wp.xyz;
  vN = normalize(normalMatrix * normal);
  vV = normalize(-(modelViewMatrix * vec4(p,1.0)).xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`
const frag = /* glsl */ `
precision highp float;
varying vec3 vN; varying vec3 vV; varying vec3 vP;
uniform vec3 uTint; uniform float uReveal, uTime;
void main(){
  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
  float scan = smoothstep(0.02, 0.0, abs(vP.y - uReveal)) * 0.9;
  float above = step(vP.y, uReveal);
  vec3 film = mix(vec3(.55,.75,.85), uTint, .55);
  vec3 c = film * (f*1.25 + .06) + vec3(1.,.85,.6)*scan;
  float a = (f*0.9 + 0.08) * mix(0.35, 1.0, above) + scan;
  gl_FragColor = vec4(c, a);
}`

export function geometryFor(form: Form): THREE.BufferGeometry[] {
  switch (form) {
    case 'brain': {
      const g = new THREE.IcosahedronGeometry(0.9, 24)
      const p = g.attributes.position as THREE.BufferAttribute
      const v = new THREE.Vector3()
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i)
        const fold = Math.sin(v.x * 11) * Math.sin(v.y * 9 + v.z * 7) * 0.05 + Math.abs(v.x) * -0.08
        v.multiplyScalar(1 + fold); v.y *= 0.82; v.z *= 1.15
        if (Math.abs(v.x) < 0.04) v.multiplyScalar(0.93)
        p.setXYZ(i, v.x, v.y, v.z)
      }
      g.computeVertexNormals(); return [g]
    }
    case 'heart': {
      const s = new THREE.Shape(); s.moveTo(0, -0.9)
      s.bezierCurveTo(0.9, -0.2, 1.1, 0.7, 0.45, 0.8); s.bezierCurveTo(0.15, 0.85, 0.02, 0.6, 0, 0.45)
      s.bezierCurveTo(-0.02, 0.6, -0.15, 0.85, -0.45, 0.8); s.bezierCurveTo(-1.1, 0.7, -0.9, -0.2, 0, -0.9)
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.25, bevelSegments: 10, curveSegments: 48 })
      g.center(); const a = new THREE.CylinderGeometry(0.12, 0.16, 0.7, 24); a.translate(0.25, 0.85, 0)
      const b = new THREE.CylinderGeometry(0.1, 0.12, 0.6, 24); b.rotateZ(0.5); b.translate(-0.2, 0.85, 0)
      return [g, a, b]
    }
    case 'eye': {
      const g = new THREE.SphereGeometry(0.85, 64, 48)
      const iris = new THREE.TorusGeometry(0.32, 0.06, 20, 80); iris.translate(0, 0, 0.78)
      const lens = new THREE.SphereGeometry(0.3, 40, 30); lens.scale(1, 1, 0.45); lens.translate(0, 0, 0.62)
      const nerve = new THREE.CylinderGeometry(0.14, 0.1, 0.8, 24); nerve.rotateX(Math.PI / 2); nerve.translate(0, 0, -1.1)
      return [g, iris, lens, nerve]
    }
    case 'bone': {
      const shaft = new THREE.CapsuleGeometry(0.16, 1.5, 12, 32)
      const ends = [0.95, -0.95].flatMap((y) => [-0.17, 0.17].map((x) => { const s = new THREE.SphereGeometry(0.27, 32, 24); s.translate(x, y, 0); return s }))
      return [shaft, ...ends]
    }
    case 'cell': {
      const core = new THREE.SphereGeometry(0.55, 48, 36)
      const nuc = new THREE.SphereGeometry(0.22, 32, 24); nuc.translate(0.12, 0.08, 0.1)
      const spikes: THREE.BufferGeometry[] = []
      for (let i = 0; i < 26; i++) {
        const c = new THREE.ConeGeometry(0.05, 0.38, 10)
        const dir = new THREE.Vector3().randomDirection()
        c.translate(0, 0.72, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir))
        spikes.push(c)
      }
      return [core, nuc, ...spikes]
    }
    case 'ear': {
      const g = new THREE.TorusKnotGeometry(0.45, 0.13, 220, 24, 2, 3)
      const c = new THREE.TorusGeometry(0.75, 0.05, 16, 120, Math.PI * 1.4)
      return [g, c]
    }
    case 'blood': {
      return [0, 1, 2].map((i) => {
        const t = new THREE.TorusGeometry(0.42, 0.2, 32, 64); t.scale(1, 1, 0.75)
        t.rotateX(0.6 * i + 0.3); t.rotateY(i * 1.1); t.translate((i - 1) * 0.55, (i % 2) * 0.4 - 0.2, (i - 1) * 0.3)
        return t
      })
    }
    case 'lung': {
      return ([-1, 1].map((sx) => {
        const g = new THREE.SphereGeometry(0.5, 48, 36); g.scale(0.75, 1.35, 0.6); g.translate(sx * 0.42, -0.05, 0)
        return g as THREE.BufferGeometry
      }) as THREE.BufferGeometry[]).concat([(() => { const t = new THREE.CylinderGeometry(0.09, 0.09, 0.7, 20); t.translate(0, 0.85, 0); return t })()])
    }
    case 'womb': {
      const g = new THREE.SphereGeometry(0.6, 48, 36); g.scale(1, 1.2, 0.7)
      const tubes = [-1, 1].map((s) => { const t = new THREE.TorusGeometry(0.55, 0.05, 12, 60, Math.PI * 0.7); t.rotateZ(s > 0 ? 0.2 : Math.PI - 0.9); t.translate(s * 0.55, 0.45, 0); return t })
      return [g, ...tubes]
    }
    case 'skin': {
      return [0, 1, 2].map((i) => { const b = new THREE.BoxGeometry(1.7, 0.18, 1.2, 40, 2, 30); const p = b.attributes.position as THREE.BufferAttribute
        for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) + Math.sin(p.getX(k) * 5 + i) * 0.04)
        b.computeVertexNormals(); b.translate(0, (1 - i) * 0.42, 0); return b })
    }
    case 'scope': {
      const n = new THREE.TorusGeometry(0.5, 0.035, 16, 100, Math.PI * 1.25)
      const sh = new THREE.CylinderGeometry(0.03, 0.03, 1.6, 12); sh.rotateZ(0.7)
      const tip = new THREE.ConeGeometry(0.06, 0.25, 16); tip.rotateZ(0.7 + Math.PI); tip.translate(-0.6, -0.55, 0)
      return [n, sh, tip]
    }
    case 'chart':
    default: {
      return Array.from({ length: 7 }, (_, i) => { const hgt = 0.3 + Math.abs(Math.sin(i * 1.7)) * 1.1; const b = new THREE.BoxGeometry(0.16, hgt, 0.16); b.translate((i - 3) * 0.24, hgt / 2 - 0.6, 0); return b })
    }
  }
}

function Body({ form, tint }: { form: Form; tint: string }) {
  const grp = useRef<THREE.Group>(null)
  const geos = useMemo(() => geometryFor(form), [form])
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uMotion: { value: 1 }, uWobble: { value: form === 'cell' || form === 'brain' ? 0.015 : 0.006 }, uTint: { value: new THREE.Color(tint) }, uReveal: { value: 0 } }), [form, tint])
  useFrame((s, dt) => {
    const reduced = useAxon.getState().reducedMotion
    uniforms.uTime.value += dt
    uniforms.uMotion.value = reduced ? 0 : 1
    uniforms.uReveal.value = THREE.MathUtils.damp(uniforms.uReveal.value, s.pointer.y * 1.1, 6, dt)
    if (grp.current && !reduced) grp.current.rotation.y += dt * 0.18
  })
  return (
    <group ref={grp}>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <shaderMaterial vertexShader={vert} fragmentShader={frag} uniforms={uniforms} transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </group>
  )
}

export default function Specimen({ form, tint = '#f0b45e', label }: { form: Form; tint?: string; label: string }) {
  const q = useAxon((s) => s.quality)
  return (
    <div className="specimen" role="img" aria-label={label}>
      <Canvas dpr={q === 'light' ? 1 : [1, 1.75]} camera={{ position: [0, 0, 3.2], fov: 40 }} gl={{ alpha: true, antialias: true }}>
        <Body form={form} tint={tint} />
        <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={0.6} />
      </Canvas>
    </div>
  )
}
