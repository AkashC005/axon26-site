export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
let gl: boolean | null = null
export function canWebGL() {
  if (gl !== null) return gl
  try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { gl = false }
  return gl
}
