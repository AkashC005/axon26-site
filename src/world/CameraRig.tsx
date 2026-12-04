import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { COLLIDERS, DESTS, RING, destById, height } from './terrain'
import { useWorld, type RoomId } from './state'
import { doorTarget } from './Campus'
import { useAxon } from '../store'
import { ROOM_VIEWS } from './rooms/views'

// ---------------------------------------------------------------------------------------
// Shared input, written by the keyboard, the pointer and the on-screen pad.
export const input = { f: 0, b: 0, l: 0, r: 0, u: 0, d: 0, fast: false, dx: 0, dy: 0, zoom: 0 }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const sineIO = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2

// ---------------------------------------------------------------------------------------
// The arrival: a flight from high over the foothills, across the lake, down the palm avenue,
// over the gate, into the courtyard and up to the bronze doors.
const ARRIVE_POS = new THREE.CatmullRomCurve3([
  V(980, 360, 560), V(700, 230, 330), V(430, 120, 120), V(220, 52, 14), V(96, 30, 0), V(30, 13, -2), V(-6, 5.6, -0.5), V(-24.5, 4.4, 0),
], false, 'centripetal')
const ARRIVE_LOOK = new THREE.CatmullRomCurve3([
  V(-60, 40, -60), V(-40, 25, -30), V(-30, 14, -6), V(-20, 8, 0), V(-28, 7, 0), V(-30, 7.5, 0), V(-30, 6.4, 0), V(-40, 4.6, 0),
], false, 'centripetal')
export const ARRIVAL_SECONDS = 19

// ---------------------------------------------------------------------------------------
// Director stations: composed viewpoints the scroll moves between.
export type Station = { id: string; pos: THREE.Vector3; look: THREE.Vector3 }
function destView(i: number, dist = 46, side = 20, up = 15) {
  const d = DESTS[i]
  const toC = V(-Math.cos(d.angle), 0, Math.sin(d.angle))
  const tan = V(Math.sin(d.angle), 0, Math.cos(d.angle))
  const pos = V(d.x, 0, d.z).addScaledVector(toC, dist).addScaledVector(tan, side); pos.y = up
  return { id: d.id, pos, look: V(d.x, 7, d.z) }
}
export const STATIONS: Station[] = [
  { id: 'arrive', pos: V(300, 96, 150), look: V(-30, 18, -20) },
  { id: 'concourse', pos: V(74, 52, 62), look: V(-6, 3, 0) },
  ...DESTS.map((_, i) => destView(i)),
  { id: 'neural', pos: V(DESTS[0].x + 4, 64, DESTS[0].z + 4), look: V(DESTS[0].x, 8, DESTS[0].z) },
  { id: 'plan', pos: V(380, 34, 300), look: V(0, 12, 0) },
]
export const viewFor = (id: string) => destView(DESTS.findIndex((d) => d.id === id), 52, 8, 11)

// ---------------------------------------------------------------------------------------
type Tw = { from: THREE.Vector3; fromQ: THREE.Quaternion; to: THREE.Vector3; toQ: THREE.Quaternion; t: number; dur: number; arc: number; then?: () => void }

const lookQ = (pos: THREE.Vector3, look: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, look, V(0, 1, 0)))

export default function CameraRig() {
  const { camera, gl, size } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const tw = useRef<Tw | null>(null)
  const yaw = useRef(0), pitch = useRef(-0.12)
  const vel = useRef(new THREE.Vector3())
  const veil = useRef<THREE.Mesh>(null)
  const veilT = useRef(0), veilGoal = useRef(0)
  const swap = useRef<(() => void) | null>(null)
  const lastRoom = useRef<RoomId | null>(useWorld.getState().room)
  const portrait = size.width / size.height < 0.9

  // pointer: drag to look anywhere on the canvas; wheel and pinch move
  useEffect(() => {
    const el = gl.domElement
    let down = false, px = 0, py = 0, moved = 0
    const pts = new Map<number, { x: number; y: number }>()
    let pinch = 0
    const pd = (e: PointerEvent) => { down = true; moved = 0; px = e.clientX; py = e.clientY; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }) }
    const pm = (e: PointerEvent) => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size === 2) {
        const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch) input.zoom += (d - pinch) * 0.06
        pinch = d; return
      }
      if (!down) return
      const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; moved += Math.abs(dx) + Math.abs(dy)
      if (moved > 4) { input.dx += dx; input.dy += dy }
    }
    const pu = (e: PointerEvent) => { down = false; pts.delete(e.pointerId); pinch = 0 }
    const wh = (e: WheelEvent) => { if (useWorld.getState().mode === 'director' && !useWorld.getState().room) return; input.zoom -= e.deltaY * 0.02 }
    el.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu); el.addEventListener('wheel', wh, { passive: true })
    const key = (v: number) => (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      const k = e.key.toLowerCase()
      if (k === 'w' || k === 'arrowup') input.f = v
      else if (k === 's' || k === 'arrowdown') input.b = v
      else if (k === 'a' || k === 'arrowleft') input.l = v
      else if (k === 'd' || k === 'arrowright') input.r = v
      else if (k === 'e' || k === 'pageup') input.u = v
      else if (k === 'q' || k === 'pagedown') input.d = v
      else if (k === 'shift') input.fast = !!v
      else return
      if (useWorld.getState().mode === 'explore' && (k.startsWith('arrow') || k === 'pageup' || k === 'pagedown')) e.preventDefault()
    }
    const kd = key(1), ku = key(0)
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    return () => { el.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); el.removeEventListener('wheel', wh); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [gl])

  // initial pose
  useEffect(() => {
    const st = useWorld.getState()
    if (st.room) { const v = ROOM_VIEWS[st.room].overview; cam.position.copy(v.pos); cam.quaternion.copy(lookQ(v.pos, v.look)) }
    else if (st.pose) { cam.position.copy(st.pose.pos); cam.quaternion.copy(st.pose.quat) }
    else { cam.position.copy(ARRIVE_POS.getPointAt(st.arrival)); cam.lookAt(ARRIVE_LOOK.getPointAt(st.arrival)) }
    const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); yaw.current = e.y; pitch.current = e.x
    return () => { if (!useWorld.getState().room) useWorld.getState().setPose({ pos: cam.position.clone(), quat: cam.quaternion.clone() }) }
  }, [cam])

  const startTween = (to: THREE.Vector3, look: THREE.Vector3, dur?: number, then?: () => void, arc?: number) => {
    const d = cam.position.distanceTo(to)
    const reduced = useAxon.getState().reducedMotion
    tw.current = { from: cam.position.clone(), fromQ: cam.quaternion.clone(), to: to.clone(), toQ: lookQ(to, look), t: 0, dur: reduced ? 0.001 : dur ?? THREE.MathUtils.clamp(d / 45, 1.1, 4.2), arc: arc ?? Math.min(40, d * 0.18), then }
  }
  const fadeSwap = (fn: () => void) => { swap.current = fn; veilGoal.current = 1; if (useAxon.getState().reducedMotion) veilT.current = 1 }

  const tmpV = useMemo(() => new THREE.Vector3(), [])
  const tmpQ = useMemo(() => new THREE.Quaternion(), [])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const W = useWorld.getState()
    const reduced = useAxon.getState().reducedMotion
    cam.fov = THREE.MathUtils.damp(cam.fov, W.room ? 58 : portrait ? 60 : 42, 3, dt); cam.updateProjectionMatrix()

    // ---- doorway veil ---------------------------------------------------------------
    veilT.current = THREE.MathUtils.damp(veilT.current, veilGoal.current, reduced ? 50 : 9, dt)
    if (veilGoal.current === 1 && veilT.current > 0.985) { swap.current?.(); swap.current = null; veilGoal.current = 0 }
    if (veil.current) { (veil.current.material as THREE.MeshBasicMaterial).opacity = veilT.current; veil.current.visible = veilT.current > 0.002 }

    // ---- room changes requested by HUD / doors -----------------------------------------
    if (W.pending && !swap.current) {
      const target = W.pending
      W.request(null)
      fadeSwap(() => {
        tw.current = null
        if (target === 'out') {
          const from = lastRoom.current
          W.setRoom(null)
          const d = from === 'hall' ? null : DESTS.find((x) => x.room === from)
          const v = d ? viewFor(d.id) : { pos: V(-8, 4.5, 0), look: V(30, 5, 0) }
          cam.position.copy(v.pos); cam.quaternion.copy(lookQ(v.pos, v.look))
          for (const k in doorTarget) doorTarget[k] = 0
          if (W.mode === 'arrival') { W.setMode('explore'); W.setArrived(true) }
        } else {
          W.setRoom(target)
          const v = ROOM_VIEWS[target].entry ?? ROOM_VIEWS[target].overview
          cam.position.copy(v.pos); cam.quaternion.copy(lookQ(v.pos, v.look))
          const o = ROOM_VIEWS[target].overview
          if (!reduced) startTween(o.pos, o.look, 1.6, undefined, 0)
          else { cam.position.copy(o.pos); cam.quaternion.copy(lookQ(o.pos, o.look)) }
        }
        lastRoom.current = useWorld.getState().room
        const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); yaw.current = e.y; pitch.current = e.x
      })
    }

    // ---- travel requests ----------------------------------------------------------------
    if (W.travel && !W.room) {
      const { to, enter } = W.travel
      W.clearTravel()
      const st = STATIONS.find((x) => x.id === to)
      if (!destById(to) && st) { if (W.mode === 'arrival') { W.setMode('explore'); W.setArrived(true) } startTween(st.pos, st.look) }
      const d = destById(to)
      if (d) {
        const v = viewFor(d.id)
        if (W.mode === 'arrival') { W.setMode('explore'); W.setArrived(true) }
        startTween(v.pos, v.look, undefined, enter ? () => {
          doorTarget[d.id] = 1
          const doorPos = V(d.x, 2.4, d.z).addScaledVector(V(-Math.cos(d.angle), 0, Math.sin(d.angle)), 14)
          startTween(doorPos, V(d.x, 2.2, d.z), 1.6, () => W.request(d.room as RoomId), 0)
        } : undefined)
      }
    }

    // any manual input cancels a flight (but not the short push through a doorway)
    const manual = input.f || input.b || input.l || input.r || input.u || input.d || Math.abs(input.dx) + Math.abs(input.dy) > 2
    if (manual && tw.current && tw.current.dur > 1.7 && W.mode === 'explore') tw.current = null

    if (tw.current) {
      const T = tw.current
      T.t += dt / T.dur
      const k = easeIO(Math.min(1, T.t))
      tmpV.lerpVectors(T.from, T.to, k); tmpV.y += Math.sin(Math.PI * k) * T.arc
      cam.position.copy(tmpV)
      cam.quaternion.slerpQuaternions(T.fromQ, T.toQ, sineIO(Math.min(1, T.t * 1.15)))
      if (T.t >= 1) { tw.current = null; const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); yaw.current = e.y; pitch.current = e.x; T.then?.() }
      input.dx = input.dy = 0; input.zoom = 0
      return
    }

    // ---- inside a room: look around, dolly, focus exhibits -----------------------------
    if (W.room) {
      const views = ROOM_VIEWS[W.room]
      const f = W.focus && views[W.focus] ? views[W.focus] : views.overview
      const key = W.room + ':' + (W.focus || '')
      if (cam.userData.view !== key) { cam.userData.view = key; cam.userData.oy = 0; cam.userData.op = 0; cam.userData.dz = 0; startTween(f.pos, f.look, reduced ? 0.01 : 1.2, undefined, 0); return }
      yaw.current -= input.dx * 0.0025; pitch.current = THREE.MathUtils.clamp(pitch.current - input.dy * 0.002, -0.7, 0.5)
      input.dx = input.dy = 0
      const base = lookQ(f.pos, f.look); const be = new THREE.Euler().setFromQuaternion(base, 'YXZ')
      // free look is a gentle offset around the composed view, pulled back when released
      cam.userData.oy = THREE.MathUtils.clamp((cam.userData.oy ?? 0) + (yaw.current - be.y), -1.2, 1.2); yaw.current = be.y
      cam.userData.op = THREE.MathUtils.clamp((cam.userData.op ?? 0) + (pitch.current - be.x), -0.5, 0.4); pitch.current = be.x
      cam.userData.dz = THREE.MathUtils.clamp((cam.userData.dz ?? 0) + input.zoom * 0.08 + (input.f - input.b) * dt * 3, -2.5, 3.5); input.zoom = 0
      const e = new THREE.Euler(be.x + cam.userData.op, be.y + cam.userData.oy, 0, 'YXZ')
      tmpQ.setFromEuler(e); cam.quaternion.slerp(tmpQ, 1 - Math.exp(-dt * 8))
      const fwd = V(0, 0, -1).applyQuaternion(cam.quaternion); fwd.y = 0; fwd.normalize()
      tmpV.copy(f.pos).addScaledVector(fwd, cam.userData.dz)
      cam.position.lerp(tmpV, 1 - Math.exp(-dt * 6))
      if (!input.dx && !input.dy) { cam.userData.oy *= Math.exp(-dt * 0.15); cam.userData.op *= Math.exp(-dt * 0.15) }
      return
    }
    cam.userData.view = null

    // ---- arrival flight ----------------------------------------------------------------
    if (W.mode === 'arrival') {
      const p = W.arrival
      cam.position.copy(ARRIVE_POS.getPointAt(p))
      tmpQ.copy(lookQ(cam.position, ARRIVE_LOOK.getPointAt(Math.min(1, p))))
      cam.quaternion.slerp(tmpQ, p === 0 ? 1 : 1 - Math.exp(-dt * 5))
      doorTarget.hall = p > 0.86 ? 1 : 0
      if (p >= 1 && !swap.current && !useWorld.getState().pending) { W.setArrived(true); W.setMode('explore'); W.request('hall') }
      return
    }

    // ---- director: scroll position picks a point between two composed stations ----------
    if (W.mode === 'director') {
      const s = THREE.MathUtils.clamp(W.station, 0, STATIONS.length - 1)
      const i = Math.min(STATIONS.length - 2, Math.floor(s)), k = sineIO(s - i)
      const A = STATIONS[i], B = STATIONS[i + 1]
      const mid = A.pos.clone().add(B.pos).multiplyScalar(0.5); mid.y += A.pos.distanceTo(B.pos) * 0.18 + 6
      const q = (a: THREE.Vector3, m: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(m, 2 * (1 - t) * t).addScaledVector(b, t * t)
      const pos = q(A.pos, mid, B.pos, k)
      if (portrait) pos.add(pos.clone().sub(A.look.clone().lerp(B.look, k)).multiplyScalar(0.3))
      const look = A.look.clone().lerp(B.look, k)
      cam.position.lerp(pos, reduced ? 1 : 1 - Math.exp(-dt * 3.2))
      cam.quaternion.slerp(lookQ(cam.position, look), reduced ? 1 : 1 - Math.exp(-dt * 4))
      const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); yaw.current = e.y; pitch.current = e.x
      input.dx = input.dy = 0; input.zoom = 0
      return
    }

    // ---- explore: a drone with inertia, ground and building collision -------------------
    yaw.current -= input.dx * 0.0032; pitch.current = THREE.MathUtils.clamp(pitch.current - input.dy * 0.0026, -1.25, 0.6)
    input.dx = input.dy = 0
    tmpQ.setFromEuler(new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ'))
    cam.quaternion.slerp(tmpQ, 1 - Math.exp(-dt * 14))
    const fwd = V(-Math.sin(yaw.current), 0, -Math.cos(yaw.current)), right = V(Math.cos(yaw.current), 0, -Math.sin(yaw.current))
    const groundH = Math.max(height(cam.position.x, cam.position.z), -2.6)
    const alt = cam.position.y - groundH
    const speed = (input.fast ? 3 : 1) * THREE.MathUtils.clamp(8 + alt * 0.9, 8, 120)
    const want = V(0, 0, 0).addScaledVector(fwd, input.f - input.b + input.zoom * 0.6).addScaledVector(right, input.r - input.l)
    want.y = input.u - input.d
    input.zoom *= Math.exp(-dt * 6)
    if (Math.abs(input.zoom) < 0.01) input.zoom = 0
    vel.current.lerp(want.multiplyScalar(speed), 1 - Math.exp(-dt * 3.5))
    cam.position.addScaledVector(vel.current, dt)
    // ground and sky limits
    const gh = Math.max(height(cam.position.x, cam.position.z), -2.6)
    cam.position.y = THREE.MathUtils.clamp(cam.position.y, gh + 1.8, 260)
    const r = Math.hypot(cam.position.x, cam.position.z)
    if (r > 900) cam.position.multiplyScalar(900 / r)
    // pavilions and the concourse ring
    for (const [cx, cz, cr] of COLLIDERS) {
      const dx = cam.position.x - cx, dz = cam.position.z - cz, dd = Math.hypot(dx, dz)
      if (dd < cr && cam.position.y < 24) { cam.position.x = cx + (dx / dd) * cr; cam.position.z = cz + (dz / dd) * cr }
    }
    const rr = Math.hypot(cam.position.x, cam.position.z)
    const inGate = cam.position.x > 0 && Math.abs(cam.position.z) < 5.5
    if (cam.position.y < 15.5 && rr > RING.inner - 2 && rr < RING.outer + 1.5 && !inGate) {
      const target = rr < (RING.inner + RING.outer) / 2 ? RING.inner - 2 : RING.outer + 1.5
      cam.position.x *= target / rr; cam.position.z *= target / rr
    }
  })

  return (
    <mesh ref={veil} position={[0, 0, -0.6]} renderOrder={9999} frustumCulled={false} onUpdate={(m) => { if (m.parent !== cam) cam.add(m) }}>
      <planeGeometry args={[4, 4]} />
      <meshBasicMaterial color="#07090d" transparent opacity={0} depthTest={false} depthWrite={false} fog={false} />
    </mesh>
  )
}
