import { create } from 'zustand'

export type Quality = 'cinematic' | 'balanced' | 'light'

const safe = <T,>(fn: () => T, fb: T): T => { try { return fn() } catch { return fb } }
const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function detectQuality(): Quality {
  const saved = safe(() => localStorage.getItem('axon.quality') as Quality | null, null)
  if (saved) return saved
  const cores = navigator.hardwareConcurrency || 4
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4
  const small = window.innerWidth < 760
  if (reduced || cores <= 4 || mem <= 3) return 'light'
  if (small || cores <= 8) return 'balanced'
  return 'cinematic'
}

export const hasWebGL = (() => {
  if (typeof document === 'undefined') return false
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
})()

type S = {
  quality: Quality
  reducedMotion: boolean
  night: number // 0 day … 1 night, for the building
  hoverWindow: number
  itinerary: string[] // "eventId@sessionIndex"
  setQuality: (q: Quality, auto?: boolean) => void
  setReduced: (r: boolean) => void
  setNight: (n: number) => void
  setHoverWindow: (i: number) => void
  toggle: (key: string) => void
  clear: () => void
}

const loadIt = () => safe(() => JSON.parse(localStorage.getItem('axon.itinerary') || '[]') as string[], [])
const saveIt = (v: string[]) => safe(() => localStorage.setItem('axon.itinerary', JSON.stringify(v)), undefined)

export const useAxon = create<S>((set, get) => ({
  quality: typeof window === 'undefined' ? 'balanced' : detectQuality(),
  reducedMotion: !!reduced || safe(() => localStorage.getItem('axon.reduced') === '1', false),
  night: 1,
  hoverWindow: -1,
  itinerary: typeof window === 'undefined' ? [] : loadIt(),
  setQuality: (q, auto) => { if (!auto) safe(() => localStorage.setItem('axon.quality', q), undefined); set({ quality: q }) },
  setReduced: (r) => { safe(() => localStorage.setItem('axon.reduced', r ? '1' : '0'), undefined); set({ reducedMotion: r }) },
  setNight: (n) => set({ night: n }),
  setHoverWindow: (i) => set({ hoverWindow: i }),
  toggle: (key) => { const it = get().itinerary; const next = it.includes(key) ? it.filter((k) => k !== key) : [...it, key]; saveIt(next); set({ itinerary: next }) },
  clear: () => { saveIt([]); set({ itinerary: [] }) },
}))
