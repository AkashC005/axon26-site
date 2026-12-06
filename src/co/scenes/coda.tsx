// Footer — the closing image. Specks in the colours of every section drift in from the edges and
// settle into the AXON emblem, which then breathes slowly while the theme line sits beside it.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { io3, rng, seg } from '../util3d'

const PALETTE = ['#e2b07a', '#8fe3d6', '#c9a77c', '#93401f', '#efe9df', '#5fb8a9', '#d8b07a']

/** Sample points from the emblem's alpha so the particles have somewhere to land. */
function useEmblemPoints(n: number) {
  return useMemo(() => {
    const target = new Float32Array(n * 3), start = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = new Float32Array(n)
    const r = rng(7)
    const img = new Image(); img.src = 'assets/emblem.png'
    const fill = () => {
      const c = document.createElement('canvas'); c.width = 260; c.height = 284
      const x = c.getContext('2d')!; x.drawImage(img, 0, 0, 260, 284)
      const d = x.getImageData(0, 0, 260, 284).data, pts: [number, number][] = []
      for (let y = 0; y < 284; y += 2) for (let xx = 0; xx < 260; xx += 2) if (d[(y * 260 + xx) * 4 + 3] > 120) pts.push([xx, y])
      for (let i = 0; i < n; i++) { const q = pts[Math.floor(r() * pts.length)] || [130, 142]; target[i * 3] = (q[0] - 130) / 284 * 2.4; target[i * 3 + 1] = -(q[1] - 142) / 284 * 2.4; target[i * 3 + 2] = (r() - 0.5) * 0.06 }
      geo.attributes.aTarget.needsUpdate = true
    }
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, rad = 3 + r() * 4
      start[i * 3] = Math.cos(a) * rad * 1.6; start[i * 3 + 1] = Math.sin(a) * rad; start[i * 3 + 2] = (r() - 0.5) * 4
      const cc = new THREE.Color(PALETTE[i % PALETTE.length]); col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; seed[i] = r()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(start, 3))
    geo.setAttribute('aTarget', new THREE.BufferAttribute(target, 3))
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12)
    if (img.complete) fill(); else img.onload = fill
    return geo
  }, [n])
}

export function Coda({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 2.5)
  const narrow = useNarrow()
  const clock = useClock()
  const geo = useEmblemPoints(narrow ? 2600 : 5200)
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uK: { value: 0 }, uT: { value: 0 }, uPx: { value: Math.min(2, window.devicePixelRatio) } },
    vertexShader: `attribute vec3 aTarget; attribute vec3 aColor; attribute float aSeed; uniform float uK, uT, uPx; varying vec3 vC; varying float vA;
      void main(){
        float k = smoothstep(aSeed * 0.35, aSeed * 0.35 + 0.65, uK); k = k * k * (3.0 - 2.0 * k);
        vec3 swirl = vec3(sin(uT * 0.3 + aSeed * 40.0), cos(uT * 0.25 + aSeed * 30.0), 0.0) * 0.25 * (1.0 - k);
        vec3 pos = mix(position + swirl, aTarget, k);
        pos.z += sin(uT * 0.8 + aSeed * 20.0) * 0.015 * k;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = (1.6 + aSeed * 1.8) * uPx * (5.0 / -mv.z);
        vC = mix(aColor, vec3(0.86, 0.72, 0.52), k * 0.75); vA = 0.35 + 0.65 * k;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q); if (d > 0.5) discard; gl_FragColor = vec4(vC, vA * smoothstep(0.5, 0.15, d)); }`,
  }), [])
  const pts = useRef<THREE.Points>(null)

  useFrame((s) => {
    const v = p.current, t = clock(s)
    mat.uniforms.uK.value = io3(seg(0.1, 0.75, v)); mat.uniforms.uT.value = t
    if (pts.current) { pts.current.rotation.y = Math.sin(t * 0.2) * 0.08 * mat.uniforms.uK.value; pts.current.position.z = Math.sin(t * 0.9) * 0.03 }
  })

  return (
    <>
      <PerspectiveCamera makeDefault fov={narrow ? 46 : 34} position={[0, 0, 5]} />
      <points ref={pts} geometry={geo} material={mat} position={[narrow ? 0 : 1.25, narrow ? 0.55 : 0, 0]} scale={narrow ? 0.8 : 0.82} />
    </>
  )
}
