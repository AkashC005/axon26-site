// One scroll/resize listener and one animation frame for every scroll-linked thing on the page.
// Subscribers read layout once per frame; nothing intercepts the wheel or touch.
type Fn = () => void
const subs = new Set<Fn>()
let raf = 0
const run = () => { raf = 0; subs.forEach((f) => f()) }
const on = () => { if (!raf) raf = requestAnimationFrame(run) }
let bound = false
export function subscribe(f: Fn) {
  subs.add(f)
  if (!bound && typeof window !== 'undefined') {
    bound = true
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
  }
  on()
  return () => { subs.delete(f) }
}
export const kick = on

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
/** 0 when the element's top reaches the bottom of the viewport, 1 when its bottom leaves the top. */
export const passProgress = (el: Element) => { const r = el.getBoundingClientRect(), h = window.innerHeight; return clamp01((h - r.top) / (h + r.height)) }
/** 0..1 across a tall section whose child is sticky (0 when it pins, 1 when it unpins). */
export const pinProgress = (el: Element) => { const r = el.getBoundingClientRect(); return clamp01(-r.top / Math.max(1, r.height - window.innerHeight)) }

export const reducedMotion = () => typeof window !== 'undefined' && (window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce')
