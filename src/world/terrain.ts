import * as THREE from 'three'

// The landscape is one deterministic height function shared by the terrain mesh, the
// vegetation scatter and the explore camera's ground collision.
// Layout: the campus sits on a levelled plateau at the origin. The Western Ghats rise to the
// west (-X), so at sunset the sun drops behind them. A lake lies south-east, and the arrival
// avenue runs in from the east (+X).

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
  return s - Math.floor(s)
}
function vnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1)
  return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1
}
export function fbm(x: number, y: number, oct = 5) {
  let s = 0, a = 0.5, f = 1
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5 }
  return s
}
function ridged(x: number, y: number, oct = 6) {
  let s = 0, a = 0.5, f = 1, w = 1
  for (let i = 0; i < oct; i++) {
    let n = 1 - Math.abs(vnoise(x * f, y * f)); n *= n; n *= w; w = Math.min(1, Math.max(0, n * 1.6))
    s += n * a; f *= 2.1; a *= 0.5
  }
  return s
}
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export const WATER_Y = -2.6
export const LAKE = { x: 270, z: 190, r: 125 }
export const PLATEAU = 175

export function height(x: number, z: number) {
  const r = Math.hypot(x, z)
  // rolling foothills
  let h = fbm(x * 0.0042 + 11, z * 0.0042 - 7, 5) * 22 + fbm(x * 0.017, z * 0.017, 3) * 3.5
  h += 6
  // the Western Ghats: a ridged range that climbs as you go west, with a softer northern arm
  const west = sstep(-420, -1250, x)
  const north = sstep(-500, -1300, z) * 0.55
  const range = Math.max(west, north * (1 - sstep(200, 900, x)))
  h += range * ((fbm(x * 0.0014 + 3.1, z * 0.0016 - 1.7, 5) * 0.5 + 0.5) * 300 + ridged(x * 0.0019 + 3.1, z * 0.0021 - 1.7, 5) * 230 + 40)
  // distant eastern hills so the horizon is never flat
  h += sstep(900, 1500, x) * (ridged(x * 0.002, z * 0.0024, 4) * 160)
  h += sstep(900, 1500, Math.abs(z)) * (ridged(x * 0.0023 + 9, z * 0.002, 4) * 200) * (1 - west)
  // lake basin
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z) + fbm(x * 0.02, z * 0.02, 2) * 18
  const basin = 1 - sstep(LAKE.r * 0.55, LAKE.r * 1.15, dl)
  h = h * (1 - basin) + -9 * basin
  // arrival avenue from the east gate
  const road = (1 - sstep(7, 26, Math.abs(z))) * sstep(90, 140, x) * (1 - sstep(560, 700, x))
  h = h * (1 - road) + 0.3 * road
  // the levelled campus plateau
  const flat = sstep(PLATEAU, PLATEAU + 120, r)
  return h * flat + (1 - flat) * (fbm(x * 0.05, z * 0.05, 2) * 0.12)
}

export function normalAt(x: number, z: number, out = new THREE.Vector3()) {
  const e = 1.5
  return out.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize()
}

// ---------------------------------------------------------------------------------------
// Campus layout. The concourse is a ring at the origin, like the wheel on brochure page 9;
// eight pavilions sit on its spokes. The arrival avenue enters between the first and last.

export type Dest = {
  id: string; room: string; cat: string; title: string; world: string
  angle: number; r: number; x: number; z: number; color: string; route: string
}

const D = (i: number, id: string, room: string, cat: string, title: string, world: string, color: string, route: string): Dest => {
  const angle = THREE.MathUtils.degToRad(22.5 + i * 45)
  const r = 104
  return { id, room, cat, title, world, angle, r, x: Math.cos(angle) * r, z: -Math.sin(angle) * r, color, route }
}

export const DESTS: Dest[] = [
  D(0, 'workshops', 'lab', 'workshop', 'Workshops', 'The Anatomy Laboratory', '#d9a35b', '/workshops'),
  D(1, 'quiz', 'arcade', 'quiz', 'Quizardry', 'The Retro Arcade', '#c7735e', '/quiz'),
  D(2, 'sherlocked', 'noir', 'sherlocked', 'Sherlocked', 'The Diagnostic Mystery Wing', '#7e8f86', '/sherlocked'),
  D(3, 'conference', 'auditorium', 'conference', 'Conference', 'The Innovation Auditorium', '#b98a62', '/conference'),
  D(4, 'scientific', 'museum', 'scientific', 'Scientific', 'The Research Museum', '#9fa6a8', '/scientific'),
  D(5, 'oratory', 'chamber', 'oratory', 'Oratory', 'The Diplomatic Chamber', '#a7766b', '/oratory'),
  D(6, 'meraki', 'gallery', 'meraki', 'Meraki', 'The Creative Gallery', '#c79a6e', '/meraki'),
  D(7, 'hospitality', 'pavilion', 'hospitality', 'Hospitality', 'The Visitor Pavilion', '#8ea06c', '/hospitality'),
]
export const destById = (id: string) => DESTS.find((d) => d.id === id) || DESTS.find((d) => d.room === id)

export const RING = { inner: 27, outer: 42, height: 15 }
// circular colliders the explore camera may not enter (x, z, radius)
export const COLLIDERS: [number, number, number][] = [
  ...DESTS.map((d) => [d.x, d.z, 19] as [number, number, number]),
]
