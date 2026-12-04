import { create } from 'zustand'
import * as THREE from 'three'

// One store for the 3D world. Classic mode reads the same conference data module, and
// this store lives at module level, so leaving for Classic and coming back keeps the
// camera, the time of day and the room you were in.

export type Mode = 'arrival' | 'director' | 'explore'
export type Tod = 'sunrise' | 'day' | 'sunset' | 'night'
export type RoomId = 'hall' | 'lab' | 'arcade' | 'noir' | 'auditorium' | 'museum' | 'chamber' | 'gallery' | 'pavilion'

export type Pose = { pos: THREE.Vector3; quat: THREE.Quaternion }

type W = {
  mode: Mode
  tod: Tod
  room: RoomId | null // null = outdoors
  station: number // director station, 0…n-1 (float while scrolling)
  focus: string | null // exhibit id inside a room
  arrival: number // 0…1 progress of the arrival flight
  arrived: boolean
  audio: boolean
  hudOpen: boolean
  pose: Pose | null // last outdoor explore pose
  travel: { to: string; enter: boolean } | null // pending flight to a destination
  pending: RoomId | 'out' | null // room swap requested by a door or portal
  setMode: (m: Mode) => void
  setTod: (t: Tod) => void
  setRoom: (r: RoomId | null) => void
  setStation: (s: number) => void
  setFocus: (f: string | null) => void
  setArrival: (p: number) => void
  setArrived: (a: boolean) => void
  setAudio: (a: boolean) => void
  setPose: (p: Pose | null) => void
  go: (to: string, enter?: boolean) => void
  clearTravel: () => void
  request: (r: RoomId | 'out' | null) => void
}

const ss = (k: string) => { try { return sessionStorage.getItem(k) } catch { return null } }
const arrivedBefore = ss('axon.arrived') === '1'

export const useWorld = create<W>((set) => ({
  mode: arrivedBefore ? 'explore' : 'arrival',
  tod: 'sunset',
  room: arrivedBefore ? 'hall' : null,
  station: 0,
  focus: null,
  arrival: arrivedBefore ? 1 : 0,
  arrived: arrivedBefore,
  audio: false,
  hudOpen: false,
  pose: null,
  travel: null,
  pending: null,
  setMode: (mode) => set({ mode }),
  setTod: (tod) => set({ tod }),
  setRoom: (room) => set({ room, focus: null }),
  setStation: (station) => set({ station }),
  setFocus: (focus) => set({ focus }),
  setArrival: (arrival) => set({ arrival }),
  setArrived: (arrived) => { try { sessionStorage.setItem('axon.arrived', arrived ? '1' : '0') } catch { /* private mode */ } set({ arrived }) },
  setAudio: (audio) => set({ audio }),
  setPose: (pose) => set({ pose }),
  go: (to, enter = false) => set({ travel: { to, enter } }),
  clearTravel: () => set({ travel: null }),
  request: (pending) => set({ pending }),
}))

// ---------------------------------------------------------------------------------------
// Time of day. Each preset is a full lighting state; the renderer eases the live state
// towards the selected preset every frame, so a change sweeps across the whole world.

export type Light = {
  sunElev: number; sunAz: number // degrees; azimuth 0 = +X (east), 90 = -Z (north)
  turbidity: number; rayleigh: number; mie: number; mieG: number
  sun: THREE.Color; sunI: number
  sky: THREE.Color; ground: THREE.Color; hemiI: number
  fog: THREE.Color; fogD: number // density for the height fog
  env: number // environment-map intensity
  exposure: number
  windows: number // 0…1 how many lit windows
  lamps: number // artificial light 0…1
  stars: number
  cloudLit: THREE.Color; cloudShade: THREE.Color
  water: THREE.Color
  mist: number
}

const c = (h: string) => new THREE.Color(h)

export const PRESETS: Record<Tod, Light> = {
  sunrise: {
    sunElev: 7, sunAz: 12, turbidity: 6, rayleigh: 2.2, mie: 0.006, mieG: 0.86,
    sun: c('#ffc993'), sunI: 2.4, sky: c('#b9c6dd'), ground: c('#6d5a46'), hemiI: 0.75,
    fog: c('#d9cbbd'), fogD: 0.7, env: 0.7, exposure: 0.62,
    windows: 0.35, lamps: 0.25, stars: 0, cloudLit: c('#ffd7b0'), cloudShade: c('#8d8aa0'), water: c('#5f7d8c'), mist: 1,
  },
  day: {
    sunElev: 58, sunAz: 110, turbidity: 3.2, rayleigh: 1.1, mie: 0.004, mieG: 0.8,
    sun: c('#fff3df'), sunI: 3.4, sky: c('#a9c8ec'), ground: c('#6b6a4a'), hemiI: 0.9,
    fog: c('#c3d3e2'), fogD: 0.38, env: 1, exposure: 0.5,
    windows: 0.05, lamps: 0, stars: 0, cloudLit: c('#ffffff'), cloudShade: c('#a8b5c6'), water: c('#3f6e86'), mist: 0.15,
  },
  sunset: {
    sunElev: 3.2, sunAz: 186, turbidity: 9, rayleigh: 3, mie: 0.009, mieG: 0.9,
    sun: c('#ff9a52'), sunI: 2.6, sky: c('#a58bb0'), ground: c('#5a3e33'), hemiI: 0.7,
    fog: c('#cfa48e'), fogD: 0.55, env: 0.75, exposure: 0.68,
    windows: 0.75, lamps: 0.6, stars: 0.05, cloudLit: c('#ffb27a'), cloudShade: c('#7a5f86'), water: c('#6b5a6e'), mist: 0.45,
  },
  night: {
    sunElev: 34, sunAz: 40, turbidity: 2, rayleigh: 0.3, mie: 0.002, mieG: 0.8,
    sun: c('#9fb4ff'), sunI: 0.5, sky: c('#2c3f70'), ground: c('#141a2c'), hemiI: 0.75,
    fog: c('#1a2440'), fogD: 0.6, env: 0.3, exposure: 1.15,
    windows: 1, lamps: 1, stars: 1, cloudLit: c('#3a4a70'), cloudShade: c('#151c30'), water: c('#0f1a2e'), mist: 0.35,
  },
}

export const TOD_ORDER: Tod[] = ['sunrise', 'day', 'sunset', 'night']
export const TOD_LABEL: Record<Tod, string> = { sunrise: 'Sunrise', day: 'Daylight', sunset: 'Sunset', night: 'Night' }

export const cloneLight = (l: Light): Light => ({
  ...l, sun: l.sun.clone(), sky: l.sky.clone(), ground: l.ground.clone(), fog: l.fog.clone(),
  cloudLit: l.cloudLit.clone(), cloudShade: l.cloudShade.clone(), water: l.water.clone(),
})

// The live lighting state, shared by every material and light. Eased each frame.
export const live: Light = cloneLight(PRESETS.sunset)
export const liveSunDir = new THREE.Vector3()

const NUM: (keyof Light)[] = ['sunElev', 'sunAz', 'turbidity', 'rayleigh', 'mie', 'mieG', 'sunI', 'hemiI', 'fogD', 'env', 'exposure', 'windows', 'lamps', 'stars', 'mist']
const COL: (keyof Light)[] = ['sun', 'sky', 'ground', 'fog', 'cloudLit', 'cloudShade', 'water']

export function stepLight(target: Light, k: number) {
  const L = live as unknown as Record<string, number | THREE.Color>
  const T = target as unknown as Record<string, number | THREE.Color>
  for (const n of NUM) {
    let a = L[n] as number, b = T[n] as number
    if (n === 'sunAz') { let d = ((b - a + 540) % 360) - 180; b = a + d }
    L[n] = a + (b - a) * k
  }
  for (const n of COL) (L[n] as THREE.Color).lerp(T[n] as THREE.Color, k)
  const el = THREE.MathUtils.degToRad(live.sunElev), az = THREE.MathUtils.degToRad(live.sunAz)
  liveSunDir.set(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az)).normalize()
}
stepLight(PRESETS.sunset, 1)

// Shared uniforms so many custom shaders read one value.
export const U = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uWindows: { value: live.windows },
  uLamps: { value: live.lamps },
}
