// Scientific events — a folded research paper opens out panel by panel; atoms lift off its
// surface and reconstruct themselves as a double helix; then a chemistry set rises through a
// stack of glass slides and separates into an exploded view before closing up again.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { useModel } from '../../world/model'
import { SCIENTIFIC } from '../../data/axon'
import { useClock, useNarrow, useSmoothProg, type Prog } from '../../xp/kit'
import { FONT, io3, mix, out5, rng, seg, ss, useCanvasTexture, wrap } from '../util3d'

const W = 2.1, H = 2.9 // the sheet, in three panels across

function usePaper() {
  return useCanvasTexture(1260, 1740, (c, w, h) => {
    c.fillStyle = '#f4efe6'; c.fillRect(0, 0, w, h)
    const R = rng(3); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(60,50,30,${R() * 0.04})`; c.fillRect(R() * w, R() * h, 2, 2) }
    c.fillStyle = '#1a140f'; c.font = `22px ${FONT.mono}`; c.fillText('AXON ’26 · SCIENTIFIC EVENTS', 80, 100)
    c.font = `92px ${FONT.display}`; c.fillText('Research,', 80, 230); c.font = `italic 92px ${FONT.display}`; c.fillStyle = '#7d4a22'; c.fillText('presented.', 80, 330)
    c.fillStyle = '#5e5246'; c.font = `26px ${FONT.body}`
    wrap(c, 'Paper, proposal, case and model presentations and a surgery symposium. Abstracts were due on 1 May 2026; only finalists need a delegate pass.', 80, 420, w - 160, 38)
    c.strokeStyle = 'rgba(26,20,15,.2)'; c.beginPath(); c.moveTo(80, 540); c.lineTo(w - 80, 540); c.stroke()
    let y = 610
    SCIENTIFIC.forEach((e, i) => {
      c.fillStyle = '#7d4a22'; c.font = `20px ${FONT.mono}`; c.fillText(String(i + 1).padStart(2, '0') + '  ' + e.kind.toUpperCase(), 80, y)
      c.fillStyle = '#1a140f'; c.font = `46px ${FONT.display}`; c.fillText(e.name, 80, y + 58)
      if (e.tagline) { c.fillStyle = '#5e5246'; c.font = `italic 26px ${FONT.display}`; c.fillText(e.tagline, 80, y + 98) }
      y += 170
    })
    // a figure in the margin: a small bar chart
    c.fillStyle = 'rgba(125,74,34,.75)'; [60, 110, 85, 140, 120].forEach((b, i) => c.fillRect(w - 300 + i * 40, 500 - b, 26, b))
  })
}

/** Atom positions for a double helix, plus which pairs are bonded. */
function useHelix() {
  return useMemo(() => {
    const pts: THREE.Vector3[] = [], col: THREE.Color[] = [], bonds: [number, number][] = []
    const turns = 2.2, n = 26, r = 0.62, len = 3.2
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = t * turns * Math.PI * 2, y = (t - 0.5) * len
      const ia = pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)) - 1; col.push(new THREE.Color('#ffcf9e'))
      const ib = pts.push(new THREE.Vector3(Math.cos(a + Math.PI) * r, y, Math.sin(a + Math.PI) * r)) - 1; col.push(new THREE.Color('#8fe3d6'))
      // the base pair: two inner atoms on the rung
      const ma = pts.push(new THREE.Vector3(Math.cos(a) * r * 0.38, y, Math.sin(a) * r * 0.38)) - 1; col.push(new THREE.Color(i % 2 ? '#e8a0a0' : '#f2ebe1'))
      const mb = pts.push(new THREE.Vector3(Math.cos(a + Math.PI) * r * 0.38, y, Math.sin(a + Math.PI) * r * 0.38)) - 1; col.push(new THREE.Color(i % 2 ? '#a0b8e8' : '#f2ebe1'))
      bonds.push([ia, ma], [ma, mb], [mb, ib])
      if (i > 0) bonds.push([ia - 4, ia], [ib - 4, ib])
    }
    return { pts, col, bonds }
  }, [])
}

export function Research({ prog }: { prog: Prog }) {
  const p = useSmoothProg(prog, 3)
  const narrow = useNarrow()
  const clock = useClock()
  const paperTex = usePaper()
  const helix = useHelix()
  const chem = useModel('chemistry_set.glb')

  // three panels of the same texture, each showing its own third
  const panels = useMemo(() => [0, 1, 2].map((i) => {
    const g = new THREE.PlaneGeometry(W / 3, H, 1, 1), uv = g.attributes.uv as THREE.BufferAttribute
    for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / 3)
    return g
  }), [])
  const paperMat = useMemo(() => new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.85, side: THREE.DoubleSide }), [paperTex])

  // atoms: start scattered flat on the paper, end on the helix
  const atoms = useMemo(() => {
    const n = helix.pts.length, R = rng(21)
    const geo = new THREE.SphereGeometry(1, 20, 14)
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, metalness: 0.1 }), n)
    const from = helix.pts.map(() => new THREE.Vector3((R() - 0.5) * W * 0.9, 0.01, (R() - 0.5) * H * 0.9))
    helix.col.forEach((c, i) => mesh.setColorAt(i, c))
    return { mesh, from, delay: helix.pts.map(() => R()) }
  }, [helix])
  const bondGeo = useMemo(() => {
    const gs = helix.bonds.map(([a, b]) => {
      const A = helix.pts[a], B = helix.pts[b], len = A.distanceTo(B)
      const g = new THREE.CylinderGeometry(0.025, 0.025, len, 6, 1, true)
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2)
      return g.toNonIndexed()
    })
    const merged = new THREE.BufferGeometry(), arrays = gs.map((g) => g.attributes.position.array as Float32Array)
    const pos = new Float32Array(arrays.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of arrays) { pos.set(a, o); o += a.length }
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3)); merged.computeVertexNormals(); return merged
  }, [helix])
  const bondMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8cfc0', roughness: 0.4, transparent: true, opacity: 0 }), [])

  // chemistry set: each top-level part, with an outward direction for the exploded view
  const parts = useMemo(() => {
    const root = chem.scene.clone(), list: { o: THREE.Object3D; base: THREE.Vector3; dir: THREE.Vector3 }[] = []
    root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; const mm = m.material as THREE.MeshStandardMaterial; if (mm.name?.includes('glass')) m.material = new THREE.MeshPhysicalMaterial({ color: '#e8f4f4', roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false }) } })
    const c = new THREE.Box3().setFromObject(root).getCenter(new THREE.Vector3())
    root.children.forEach((o, i) => { const b = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); const d = b.sub(c); d.y = d.y * 0.6 + 0.02 * (i % 3); if (d.lengthSq() < 1e-6) d.set(Math.cos(i), 0.4, Math.sin(i)); list.push({ o, base: o.position.clone(), dir: d.normalize() }) })
    return { root, list }
  }, [chem])

  const sheet = useRef<THREE.Group>(null), lp = useRef<THREE.Group>(null), rp = useRef<THREE.Group>(null)
  const helixG = useRef<THREE.Group>(null), chemG = useRef<THREE.Group>(null), slides = useRef<(THREE.Mesh | null)[]>([])
  const cam = useRef<THREE.PerspectiveCamera>(null)
  const m4 = useMemo(() => new THREE.Matrix4(), []), v3 = useMemo(() => new THREE.Vector3(), [])

  useFrame((s) => {
    const v = p.current, t = clock(s)
    // Act A: the paper opens (left panel, then right), then tilts back to lie under what rises
    const uL = io3(seg(0.02, 0.16, v)), uR = io3(seg(0.1, 0.24, v))
    if (lp.current) lp.current.rotation.y = mix(Math.PI * 0.98, 0, uL)
    if (rp.current) rp.current.rotation.y = mix(-Math.PI * 0.98, 0, uR)
    if (sheet.current) { sheet.current.rotation.x = mix(-0.25, -Math.PI / 2, io3(seg(0.24, 0.36, v))); sheet.current.position.y = mix(1.4, 0, io3(seg(0.24, 0.36, v))); sheet.current.visible = v < 0.72 }
    // Act B: atoms lift off and reconstruct as a helix
    const asm = seg(0.3, 0.52, v)
    if (helixG.current) { helixG.current.rotation.y = t * 0.25 + v * 2; helixG.current.position.y = 1.9; helixG.current.visible = v > 0.29 && v < 0.78; helixG.current.scale.setScalar(1 - io3(seg(0.66, 0.76, v)) * 0.85) }
    helix.pts.forEach((pt, i) => {
      const k = out5(seg(atoms.delay[i] * 0.4, atoms.delay[i] * 0.4 + 0.6, asm))
      const f = atoms.from[i]
      // start: on the (flat) paper, in helix-local space under the helix
      v3.set(mix(f.x, pt.x, k), mix(-1.9, pt.y, k) + Math.sin(k * Math.PI) * 0.6, mix(f.z, pt.z, k))
      const r = (i % 4 < 2 ? 0.09 : 0.065) * (0.4 + 0.6 * k)
      m4.makeScale(r, r, r).setPosition(v3); atoms.mesh.setMatrixAt(i, m4)
    })
    atoms.mesh.instanceMatrix.needsUpdate = true
    bondMat.opacity = ss(0.47, 0.56, v)
    // Act C: slides part, the chemistry set rises through them and explodes, then closes
    const rise = io3(seg(0.66, 0.8, v)), ex = Math.sin(Math.PI * seg(0.8, 1.0, v)) * 0.9 + (v > 0.97 ? 0 : 0)
    slides.current.forEach((m, i) => { if (m) { m.position.set((i - 2) * io3(seg(0.62, 0.74, v)) * 0.55, 0.4 + i * 0.32, (i - 2) * 0.08); m.rotation.set(-Math.PI / 2, 0, 0.1 * i); m.visible = v > 0.6 && v < 0.98; (m.material as THREE.MeshPhysicalMaterial).opacity = 0.22 * ss(0.6, 0.66, v) * (1 - ss(0.9, 0.98, v)) } })
    if (chemG.current) { chemG.current.visible = v > 0.64; chemG.current.position.y = mix(-2.2, 0, rise); chemG.current.rotation.y = -0.6 + t * 0.08 + v * 0.8 }
    parts.list.forEach(({ o, base, dir }) => o.position.copy(base).addScaledVector(dir, ex * 0.14))
    if (cam.current) {
      const k = io3(v)
      cam.current.position.set(mix(0, 1.2, k) + Math.sin(t * 0.1) * 0.06, mix(1.6, 3.2, ss(0.2, 0.5, v)) - ss(0.62, 0.85, v) * 1.6, mix(5.4, 7.2, ss(0.25, 0.5, v)) - ss(0.62, 0.85, v) * 2.4)
      cam.current.lookAt(narrow ? 0 : -1.1 + k * 0.2, mix(1.3, 1.6, ss(0.3, 0.5, v)) - ss(0.62, 0.85, v) * 1.1, 0)
    }
  })

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={narrow ? 50 : 36} position={[0, 1.6, 5.4]} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.4} color="#fff3e2" position={[2, 4, 3]} scale={[5, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#8fe3d6" position={[-4, 1, 1]} scale={[2, 5, 1]} />
        <Lightformer form="ring" intensity={1.5} color="#ffcf9e" position={[0, -2, 3]} scale={2} />
      </Environment>
      <directionalLight position={[3, 6, 3]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} />
      <group position={[narrow ? 0 : 1.75, narrow ? 0.4 : 0.1, 0]} scale={narrow ? 0.6 : 0.78}>
        <group ref={sheet}>
          <mesh geometry={panels[1]} material={paperMat} castShadow receiveShadow />
          <group ref={lp} position={[-W / 6, 0, 0]}><mesh geometry={panels[0]} material={paperMat} position={[-W / 6, 0, 0.002]} castShadow /></group>
          <group ref={rp} position={[W / 6, 0, 0]}><mesh geometry={panels[2]} material={paperMat} position={[W / 6, 0, 0.004]} castShadow /></group>
        </group>
        <group ref={helixG}>
          <primitive object={atoms.mesh} />
          <mesh geometry={bondGeo} material={bondMat} />
        </group>
        {[0, 1, 2, 3, 4].map((i) => <mesh key={i} ref={(r) => { slides.current[i] = r }}><planeGeometry args={[1.6, 0.6]} /><meshPhysicalMaterial color="#cfeee9" transparent opacity={0} roughness={0.05} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} /></mesh>)}
        <group ref={chemG} scale={4.6}><primitive object={parts.root} /></group>
      </group>
    </>
  )
}
