// About AXON — the emblem as a mosaic of bronze hexagonal tiles. They arrive out of the dark
// from deep in the frame, lock into the medallion while a light sweeps across the metal, then
// turn over in a wave to show the institution (the brochure's building) on their backs, and
// finally separate into floors of depth. All instance motion runs in the vertex shader.
import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { glslNoise } from '../../xp/noise'
import { ss } from '../util3d'

const R = 3.2, T = 0.078

function useTiles() {
  return useMemo(() => {
    const cells: number[] = []
    const dx = T * Math.sqrt(3) * 1.02, dy = T * 1.5 * 1.02
    for (let row = -60; row <= 60; row++) for (let col = -60; col <= 60; col++) {
      const x = col * dx + (row & 1 ? dx / 2 : 0), y = row * dy
      if (Math.hypot(x, y) < R) cells.push(x, y)
    }
    const n = cells.length / 2
    const geo = new THREE.InstancedBufferGeometry()
    const base = new THREE.CylinderGeometry(T, T, 0.09, 6, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 6)
    geo.index = base.index; geo.attributes.position = base.attributes.position; geo.attributes.normal = base.attributes.normal
    const cell = new Float32Array(n * 2), seed = new Float32Array(n)
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < n; i++) { cell[i * 2] = cells[i * 2]; cell[i * 2 + 1] = cells[i * 2 + 1]; seed[i] = rnd() }
    geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2))
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1))
    geo.instanceCount = n
    return geo
  }, [])
}

export function Emblem({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3.5)
  const narrow = useNarrow()
  const clock = useClock()
  const geo = useTiles()
  const [emb, bld] = useLoader(THREE.TextureLoader, ['assets/emblem.png', 'assets/building-sm.jpg'])
  const g = useRef<THREE.Group>(null)
  const mat = useMemo(() => {
    bld.colorSpace = THREE.SRGBColorSpace
    return new THREE.ShaderMaterial({
      uniforms: { uEmb: { value: emb }, uBld: { value: bld }, uAsm: { value: 0 }, uFlip: { value: 0 }, uLay: { value: 0 }, uT: { value: 0 }, uSweep: { value: 0 } },
      vertexShader: /* glsl */`
        attribute vec2 aCell; attribute float aSeed;
        uniform float uAsm, uFlip, uLay, uT;
        varying vec3 vN; varying vec3 vON; varying vec2 vCell; varying vec3 vW; varying float vSeed; varying float vF;
        mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
        mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
        void main(){
          vCell = aCell; vSeed = aSeed; vON = normal;
          float a = clamp((uAsm * 1.5 - aSeed * 0.5), 0.0, 1.0); a = 1.0 - pow(1.0 - a, 4.0);
          float f = clamp(uFlip * 1.9 - ((aCell.x + ${R.toFixed(1)}) / ${(2 * R).toFixed(1)}) * 0.75 - aSeed * 0.15, 0.0, 1.0); f = f * f * (3.0 - 2.0 * f);
          vF = f;
          float tumble = (1.0 - a) * 7.0 * (aSeed - 0.5);
          mat3 r = rotY(f * 3.14159265 + tumble) * rotX(tumble * 0.8 + sin(uT * 0.6 + aSeed * 30.0) * 0.04 * (1.0 - a));
          vec3 p = r * position;
          vec3 home = vec3(aCell, 0.0);
          vec3 far = vec3(aCell * (2.6 + aSeed * 2.0) + vec2(sin(aSeed * 91.0), cos(aSeed * 57.0)) * 3.0, -26.0 - aSeed * 30.0);
          vec3 pos = mix(far, home, a);
          float ring = floor(length(aCell) / 0.8);
          pos.z += uLay * (1.4 - ring * 0.45) + uLay * sin(aCell.y * 1.7) * 0.15;
          pos.z += sin(uT * 0.8 + aCell.x * 1.3 + aCell.y) * 0.025 * a;  // a slow breath across the surface
          vec4 w = modelMatrix * vec4(p + pos, 1.0);
          vW = w.xyz; vN = normalize(mat3(modelMatrix) * (r * normal));
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uEmb, uBld; uniform float uT, uSweep, uAsm;
        varying vec3 vN; varying vec3 vON; varying vec2 vCell; varying vec3 vW; varying float vSeed; varying float vF;
        ${glslNoise}
        vec3 env(vec3 r){
          float y = r.y * 0.5 + 0.5;
          vec3 c = mix(vec3(0.05,0.07,0.08), vec3(0.95,0.72,0.48), smoothstep(0.35, 0.9, y));
          c += vec3(0.55,0.85,0.8) * smoothstep(0.75, 1.0, -r.x * 0.5 + 0.5) * 0.25;
          float band = exp(-pow((r.x - (uSweep * 3.2 - 1.6)) * 3.2, 2.0));   // the travelling light
          c += vec3(1.0,0.86,0.62) * band * 1.6;
          return c;
        }
        void main(){
          vec3 V = normalize(cameraPosition - vW), N = normalize(vN);
          vec3 Rf = reflect(-V, N);
          vec2 euv = vec2(vCell.x / ${(2 * R * 0.92).toFixed(2)} + 0.5, vCell.y / ${(2 * R * 0.92 * 1.09).toFixed(2)} + 0.47);
          float inEmb = texture2D(uEmb, euv).a;
          float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
          vec3 col;
          if (vON.z > 0.5) {               // face: polished relief where the emblem is, darker patina elsewhere
            vec3 base = mix(vec3(0.07,0.045,0.03), vec3(1.0,0.76,0.46), smoothstep(0.2, 0.8, inEmb));
            float rough = mix(0.75, 0.1, inEmb) + 0.08 * snoise(vec3(vCell * 9.0, 1.0));
            vec3 e = env(normalize(mix(Rf, N, rough)));
            col = base * e * 1.25 + fres * mix(0.1, 0.35, inEmb);
          } else if (vON.z < -0.5) {       // back: the building, as a photograph on each tile
            vec2 buv = vec2(vCell.x / 6.8 + 0.5, vCell.y / 9.6 + 0.56);
            vec3 ph = texture2D(uBld, buv).rgb;
            col = ph * (0.85 + 0.35 * max(dot(N, normalize(vec3(-0.3, 0.5, 1.0))), 0.0)) + fres * 0.12;
          } else {                          // edges: raw bronze
            col = vec3(0.55,0.33,0.16) * env(Rf) * 0.9;
          }
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  }, [emb, bld])

  useFrame((s) => {
    const v = p.current, t = clock(s)
    mat.uniforms.uT.value = t
    mat.uniforms.uAsm.value = ss(0.0, 0.42, v)
    mat.uniforms.uSweep.value = (ss(0.25, 0.6, v) + t * 0.035) % 1.4 // light sweeps on scroll and drifts slowly at rest
    mat.uniforms.uFlip.value = ss(0.5, 0.82, v)
    mat.uniforms.uLay.value = ss(0.8, 1.0, v)
    if (g.current) {
      g.current.position.x = narrow ? 0 : 2.6
      g.current.position.y = narrow ? 1.5 : 0
      g.current.rotation.y = -0.35 + ss(0.0, 0.5, v) * 0.35 + ss(0.8, 1.0, v) * 0.45 + Math.sin(t * 0.2) * 0.03
      g.current.rotation.x = -0.12 * ss(0.8, 1.0, v) + Math.sin(t * 0.16) * 0.02
      const k = narrow ? 0.44 : 1
      g.current.scale.setScalar(k * (0.92 + 0.08 * ss(0.3, 0.6, v)))
    }
  })

  return (
    <>
      <PerspectiveCamera makeDefault fov={30} position={[0, 0, 14]} />
      <group ref={g}><mesh geometry={geo} material={mat} frustumCulled={false} /></group>
    </>
  )
}
