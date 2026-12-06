// Prototype C — "Foundry". A breathing mass of liquid chrome; as the visitor scrolls it melts and
// releases ~1,600 bronze fragments that fly in arcs and assemble into the AXON emblem as a relief
// mosaic. Instruments settle round it; at the end the fragments burst past the camera.
import { useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { useModel } from '../../world/model'
import { glslNoise } from '../noise'
import { mix, smooth, useClock, useNarrow, useSmoothProg, type Prog } from '../kit'

const R_DISC = 2.25

/** Liquid chrome: a sphere displaced by moving noise, with normals rebuilt per vertex. */
function useLiquid() {
  return useMemo(() => {
    const u = { uT: { value: 0 }, uMelt: { value: 0 } }
    const m = new THREE.MeshPhysicalMaterial({ color: '#dfe3e8', metalness: 1, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.05 })
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u)
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        uniform float uT; uniform float uMelt;
        ${glslNoise}
        vec3 disp(vec3 p){
          vec3 n = normalize(p);
          float a = snoise(n * 1.15 + vec3(0.0, uT * 0.18, uT * 0.07)) * (0.24 + uMelt * 0.4);
          float b = snoise(n * 2.9 - vec3(uT * 0.21, 0.0, uT * 0.12)) * 0.05;
          float drip = smoothstep(0.2, -1.0, n.y) * uMelt * 0.9;
          return n * (1.0 + a + b) - vec3(0.0, drip, 0.0);
        }`)
        .replace('#include <beginnormal_vertex>', `
          vec3 P0 = disp(position);
          vec3 nn = normalize(position);
          vec3 t1 = normalize(cross(nn, abs(nn.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
          vec3 t2 = cross(nn, t1);
          float e = 0.01;
          vec3 objectNormal = normalize(cross(disp(position + t1 * e) - P0, disp(position + t2 * e) - P0));
          #ifdef USE_TANGENT
            vec3 objectTangent = vec3(tangent.xyz);
          #endif`)
        .replace('#include <begin_vertex>', 'vec3 transformed = P0;')
    }
    return { m, u, g: new THREE.IcosahedronGeometry(1, 64) }
  }, [])
}

type Shard = { kind: number; s: THREE.Vector3; t: THREE.Vector3; q0: THREE.Quaternion; size: number; delay: number; spin: number; out: THREE.Vector3 }

/** Sample the emblem into mosaic targets: relief tiles where the emblem is, a flat field elsewhere, a rim. */
function useShards(img: HTMLImageElement) {
  return useMemo(() => {
    const S = 220, c = document.createElement('canvas'); c.width = c.height = S
    const x = c.getContext('2d')!
    const k = (S * 0.84) / Math.max(img.width, img.height), w = img.width * k, h = img.height * k
    x.drawImage(img, (S - w) / 2, (S - h) / 2, w, h)
    const a = x.getImageData(0, 0, S, S).data
    x.filter = 'blur(3px)'; x.clearRect(0, 0, S, S); x.drawImage(img, (S - w) / 2, (S - h) / 2, w, h)
    const b = x.getImageData(0, 0, S, S).data
    let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const out: Shard[] = []
    const add = (tx: number, ty: number, tz: number, size: number, kind: number) => {
      const dir = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize()
      out.push({
        kind, s: dir.clone().multiplyScalar(0.6 + R() * 0.5), t: new THREE.Vector3(tx, ty, tz),
        q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6.3, R() * 6.3, R() * 6.3)),
        size, delay: 0, spin: (R() - 0.5) * 2, out: new THREE.Vector3(tx, ty, 0).normalize().add(new THREE.Vector3(0, 0, 1.4)).normalize(),
      })
    }
    // relief: dense where the emblem is drawn
    const st = 3
    for (let j = 0; j < S; j += st) for (let i = 0; i < S; i += st) {
      const ox = (j / st) % 2 ? st / 2 : 0 // hex packing
      const ii = Math.min(S - 1, Math.round(i + ox)), p = (j * S + ii) * 4, u = (ii / S - 0.5) * 2, v = -(j / S - 0.5) * 2
      if (u * u + v * v > 0.88) continue
      if (a[p + 3] > 110) add(u * R_DISC, v * R_DISC, 0.06 + (b[p + 3] / 255) * 0.26, 0.034, 1)
      else add(u * R_DISC, v * R_DISC, -0.03, 0.033, 0)
    }
    // rim
    for (let i = 0; i < 260; i++) { const t = (i / 260) * Math.PI * 2; add(Math.cos(t) * R_DISC * 0.97, Math.sin(t) * R_DISC * 0.97, 0.12, 0.05, 2) }
    const maxR = R_DISC * 1.05
    out.forEach((sh) => { sh.delay = 0.05 + 0.4 * (sh.t.length() / maxR) * 0.7 + R() * 0.12 }) // assemble from the centre out
    return out
  }, [img])
}

function Shards({ img, p, clock }: { img: HTMLImageElement; p: { current: number }; clock: (s: { clock: THREE.Clock }) => number }) {
  const list = useShards(img)
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => { const g = new THREE.CylinderGeometry(1, 0.86, 0.7, 6); g.rotateX(Math.PI / 2); return g }, [])
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 1, roughness: 0.26, clearcoat: 0.6, clearcoatRoughness: 0.15 }), [])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), flat: new THREE.Quaternion(), v: new THREE.Vector3(), sc: new THREE.Vector3(), axis: new THREE.Vector3(0, 1, 0), col: new THREE.Color() }), [])
  useFrame((s) => {
    const mesh = ref.current; if (!mesh) return
    const v = p.current, t = clock(s)
    const A = smooth(0.1, 0.6, v), X = smooth(0.82, 1.0, v)
    for (let i = 0; i < list.length; i++) {
      const sh = list[i]
      const e0 = THREE.MathUtils.clamp((A - sh.delay) / 0.45, 0, 1), e = e0 < 0.5 ? 4 * e0 ** 3 : 1 - (-2 * e0 + 2) ** 3 / 2
      tmp.v.copy(sh.s).lerp(sh.t, e)
      // arc outwards and swirl round the vertical axis while travelling
      const arc = Math.sin(e * Math.PI)
      tmp.v.addScaledVector(sh.s, arc * 1.6)
      tmp.v.applyAxisAngle(tmp.axis, (1 - e) * sh.spin * 2.4)
      tmp.v.z += arc * 0.6
      // idle shimmer once assembled
      tmp.v.z += e * Math.sin(t * 1.3 + sh.t.x * 2 + sh.t.y * 3) * 0.012
      // the burst at the end
      if (X > 0) tmp.v.addScaledVector(sh.out, X * X * (6 + sh.spin * 4))
      tmp.q.copy(sh.q0).slerp(tmp.flat, e)
      if (X > 0) tmp.q.multiply(new THREE.Quaternion().setFromAxisAngle(tmp.axis, X * sh.spin * 6))
      const sc = sh.size * (e0 <= 0 ? 0.0001 : mix(0.4, 1, e))
      tmp.sc.set(sc, sc, sc)
      tmp.m.compose(tmp.v, tmp.q, tmp.sc)
      mesh.setMatrixAt(i, tmp.m)
    }
    mesh.instanceMatrix.needsUpdate = true
  })
  const colored = useMemo(() => {
    const arr = new Float32Array(list.length * 3), c = new THREE.Color()
    const pal = [[new THREE.Color('#3a2417'), new THREE.Color('#563622')], [new THREE.Color('#f3c98a'), new THREE.Color('#c98b52')], [new THREE.Color('#e7b77e'), new THREE.Color('#b9804c')]]
    list.forEach((sh, i) => { const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; c.copy(pal[sh.kind][0]).lerp(pal[sh.kind][1], h); arr.set([c.r, c.g, c.b], i * 3) })
    return new THREE.InstancedBufferAttribute(arr, 3)
  }, [list])
  return <instancedMesh ref={ref} args={[geo, mat, list.length]} instanceColor={colored} frustumCulled={false} />
}

function Instrument({ name, scale, orbit, p, phase, clock }: { name: string; scale: number; orbit: [number, number, number]; p: { current: number }; phase: number; clock: (s: { clock: THREE.Clock }) => number }) {
  const { scene } = useModel(name + '.glb')
  const obj = useMemo(() => scene.clone(true), [scene])
  const g = useRef<THREE.Group>(null)
  useFrame((s) => {
    if (!g.current) return
    const v = p.current, t = clock(s)
    const k = smooth(0.42 + phase * 0.06, 0.7 + phase * 0.04, v), X = smooth(0.84, 1, v)
    const ang = phase * 2.1 + t * 0.05 + (1 - k) * 1.6
    g.current.position.set(Math.cos(ang) * orbit[0] * mix(2.4, 1, k), orbit[1] + Math.sin(t * 0.4 + phase) * 0.06 - (1 - k) * 3, Math.sin(ang) * orbit[2] - (1 - k) * 2 + X * 4)
    g.current.rotation.set(0.25, t * 0.08 + phase, 0.1)
    g.current.scale.setScalar(scale * k * (1 - X))
  })
  return <group ref={g}><primitive object={obj} /></group>
}

export function Foundry({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3)
  const narrow = useNarrow()
  const clock = useClock()
  const liquid = useLiquid()
  const blob = useRef<THREE.Mesh>(null)
  const emblem = useLoader(THREE.TextureLoader, 'assets/emblem.png')
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3() }), [])
  useFrame((s) => {
    const v = p.current, t = clock(s)
    liquid.u.uT.value = t
    const melt = smooth(0.08, 0.42, v)
    liquid.u.uMelt.value = melt
    if (blob.current) {
      const sc = mix(narrow ? 1.05 : 1.25, 0.0001, smooth(0.12, 0.46, v))
      blob.current.scale.setScalar(sc)
      blob.current.position.set(0, mix(narrow ? 1.1 : 0.15, 0, melt), 0)
      blob.current.rotation.y = t * 0.05
      blob.current.visible = sc > 0.01
    }
    camera.fov = narrow ? 52 : 34; camera.updateProjectionMatrix()
    const o = smooth(0.58, 0.8, v), d = smooth(0.84, 1, v)
    tmp.pos.set(o * 2.6 - d * 2.6 * o, 0.2 + o * 0.5, mix(narrow ? 11.5 : 8.6, narrow ? 12.5 : 10.8, smooth(0.2, 0.55, v)) - o * 1 - d * 4.2)
    tmp.tgt.set(narrow ? 0 : 0.85 * smooth(0.42, 0.6, v) * (1 - d), 0, 0)
    camera.position.copy(tmp.pos); camera.lookAt(tmp.tgt)
  })
  const img = emblem.image as HTMLImageElement
  return (
    <>
      <Environment resolution={512} frames={1}>
        <color attach="background" args={['#050506']} />
        <Lightformer form="rect" intensity={6} color="#ffffff" position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 2.5, 1]} />
        <Lightformer form="rect" intensity={4} color="#ffd9b0" position={[-6, 1, 1]} rotation-y={Math.PI / 2} scale={[1.2, 8, 1]} />
        <Lightformer form="rect" intensity={3} color="#cfe3ff" position={[6, 0.5, -1]} rotation-y={-Math.PI / 2} scale={[0.8, 8, 1]} />
        <Lightformer form="ring" intensity={2.5} color="#ffb070" position={[2, -3, 4]} scale={2.5} />
        <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#ffe2c2" position={[0, 1, 9]} rotation-y={Math.PI} scale={[9, 5, 1]} />
        <Lightformer form="rect" intensity={5} color="#fff4e6" position={[-3, 3, 7]} rotation-y={Math.PI} scale={[2.5, 0.6, 1]} />
      </Environment>
      <directionalLight position={[-3, 4, 6]} intensity={2.2} color="#ffe6c8" />
      <mesh ref={blob} geometry={liquid.g} material={liquid.m} />
      <Shards img={img} p={p} clock={clock} />
      <Instrument name="vintage_microscope" scale={5.5} orbit={[2.7, -2.3, 1.6]} p={p} phase={0} clock={clock} />
      <Instrument name="seadogs_compass" scale={10} orbit={[2.8, 1.5, 1.8]} p={p} phase={1.5} clock={clock} />
    </>
  )
}
