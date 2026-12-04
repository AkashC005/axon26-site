import * as THREE from 'three'
import type { RoomId } from '../state'

// Composed camera views for each interior. Rooms are built around their own origin with the
// entrance in the +Z wall; `entry` is where the camera lands after the doorway, `overview`
// the resting composition, and the rest are close views of individual exhibits.
export type View = { pos: THREE.Vector3; look: THREE.Vector3 }
const v = (px: number, py: number, pz: number, lx: number, ly: number, lz: number): View => ({ pos: new THREE.Vector3(px, py, pz), look: new THREE.Vector3(lx, ly, lz) })

export const ROOM_VIEWS: Record<RoomId, Record<string, View> & { overview: View; entry?: View }> = {
  hall: {
    entry: v(0, 2.2, 15.2, 0, 2.6, 0), overview: v(0, 2.6, 10.5, 0, 2.8, 0),
    pedestal: v(2.2, 2.4, 4.4, 0, 1.6, 0),
  },
  lab: {
    entry: v(0, 1.9, 11.5, 0, 1.8, 0), overview: v(0.5, 2.5, 7.6, -0.6, 1.6, -3.5),
    brain: v(1.6, 2.15, 2.6, 0, 2.05, -0.2), heart: v(5.6, 1.85, 1.6, 4.6, 1.5, -1.2), xray: v(-4.6, 2.6, 2.2, -5.6, 1.1, -1.4),
    jars: v(-6.5, 2.1, -1.6, -12.2, 1.9, -1.6), screens: v(0, 2.4, -2.5, 0, 2.6, -8.6), benches: v(7, 2.6, 4.5, 10, 1, -2),
  },
  arcade: { entry: v(0, 1.8, 9.5, 0, 1.6, 0), overview: v(0, 2.2, 6.2, 0, 1.5, -3), senior: v(-2.3, 1.75, -1.2, -2.3, 1.55, -4.8), junior: v(2.3, 1.75, -1.2, 2.3, 1.55, -4.8) },
  noir: { entry: v(0, 1.75, 7.5, 0, 1.5, 0), overview: v(0.4, 1.9, 4.4, -0.4, 1.2, -2), board: v(-1.6, 1.8, -1.6, -1.6, 1.8, -5.6), desk: v(0.8, 1.9, 0.6, 0.6, 0.9, -1.6), drawer: v(3.2, 1.5, -0.6, 4.4, 0.7, -2.6) },
  auditorium: { entry: v(0, 3.4, 14, 0, 2.4, 0), overview: v(0, 4, 8.5, 0, 2.6, -6), stage: v(0, 2.6, -2.5, 0, 2.6, -9) },
  museum: { entry: v(0, 1.9, 10.5, 0, 1.7, 0), overview: v(0, 2.6, 7.4, 0, 1.4, -2) },
  chamber: { entry: v(0, 2, 12.5, 0, 2.2, 0), overview: v(0, 3, 8.6, 0, 2, -1), globe: v(0, 2.2, 3, 0, 1.9, 0) },
  gallery: { entry: v(0, 1.8, 10, 0, 1.7, 0), overview: v(0, 2.1, 6.6, 0, 1.8, -3), wall: v(0, 1.9, 0.5, 0, 2, -6), book: v(4.4, 1.7, 1.4, 4.4, 1.0, -0.6) },
  pavilion: {
    entry: v(0, 1.8, 10, 0, 1.6, 0), overview: v(0, 2.6, 7.6, 0, 1.2, -1.5),
    model: v(0, 2.2, 2.3, 0, 1.0, 0), printer: v(-5.2, 1.7, 0.4, -5.8, 1.1, -1.8), boards: v(4.2, 1.9, 1.4, 6.4, 1.8, -3.4), brochure: v(-2.3, 1.55, 3.4, -2.6, 0.9, 2.1),
  },
}

// Museum cases are laid out in a ring; their close views are derived from the layout.
export const CASES = Array.from({ length: 6 }, (_, i) => {
  const x = -6.5 + (i % 3) * 6.5, z = i < 3 ? -3.2 : 1.6
  return { x, z }
})
CASES.forEach((c, i) => { ROOM_VIEWS.museum['case' + i] = v(c.x, 1.9, c.z + 2.7, c.x, 1.3, c.z) })

// Workshop jars: 17 on two shelving units along the west wall (x = -12.6).
export const JAR_SLOTS = Array.from({ length: 17 }, (_, i) => {
  const unit = i < 9 ? 0 : 1, k = unit ? i - 9 : i
  const col = k % 3, row = Math.floor(k / 3)
  return { x: -12.15, y: 0.62 + row * 0.66 + (unit ? 0 : 0), z: (unit ? 1.6 : -4.6) + col * 0.85 }
})
JAR_SLOTS.forEach((s, i) => { ROOM_VIEWS.lab['jar' + i] = v(s.x + 2.3, s.y + 0.35, s.z + 0.2, s.x, s.y + 0.1, s.z) })
