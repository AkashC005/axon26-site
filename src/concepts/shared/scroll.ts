import { useEffect, useState } from 'react'

// One scroll state per page. `target` follows the document scroll; `p` is the smoothed value
// the 3D scene reads every frame (the HTML never waits for it).
export const scroll = { p: 0, target: 0, v: 0 }

export function useScrollDriver(reduced: boolean) {
  useEffect(() => {
    const read = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight)
      scroll.target = Math.min(1, Math.max(0, scrollY / max))
      if (reduced) scroll.p = scroll.target
    }
    read()
    addEventListener('scroll', read, { passive: true }); addEventListener('resize', read)
    return () => { removeEventListener('scroll', read); removeEventListener('resize', read); scroll.p = scroll.target = 0 }
  }, [reduced])
}

// Smoothly follow the target. Called from inside the render loop.
export function stepScroll(dt: number, reduced: boolean, k = 3.2) {
  if (reduced) { scroll.p = scroll.target; return scroll.p }
  const a = 1 - Math.exp(-k * Math.min(dt, 0.05))
  const prev = scroll.p
  scroll.p += (scroll.target - scroll.p) * a
  scroll.v = (scroll.p - prev) / Math.max(dt, 1e-3)
  return scroll.p
}

// Which section (an element with data-chapter) is in view.
export function useActive(selector = '[data-chapter]') {
  const [active, setActive] = useState(-1)
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>(selector)]
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.chapter))
    }, { rootMargin: '-45% 0px -45% 0px' })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [selector])
  return active
}

export function goToChapter(i: number, reduced: boolean) {
  const el = document.querySelector<HTMLElement>(`[data-chapter="${i}"]`)
  el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
}

// Load a concept's own typefaces only when that concept is opened.
export function useFonts(href: string) {
  useEffect(() => {
    if (document.querySelector(`link[data-font="${href}"]`)) return
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.dataset.font = href
    document.head.appendChild(l)
  }, [href])
}

export function useBodyConcept(name: string) {
  useEffect(() => {
    document.body.dataset.concept = name; document.body.classList.add('in-concept')
    return () => { delete document.body.dataset.concept; document.body.classList.remove('in-concept') }
  }, [name])
}
