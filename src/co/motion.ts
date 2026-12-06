// The DOM half of the motion system: headings reveal letter by letter through a mask, tilting up
// out of depth; the big display words tighten as they pass; portraits open with a clean wipe and a
// sweep of light (uniform scale only, faces are never stretched). Everything is driven by
// GSAP ScrollTrigger, plays once per element, and is skipped entirely under reduced motion.
import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reducedMotion } from './ticker'

gsap.registerPlugin(ScrollTrigger)

/** Wrap every character of an element's text in a masked span, keeping inline markup such as <em>. */
function split(el: HTMLElement) {
  if (el.dataset.split) return [] as HTMLElement[]
  el.dataset.split = '1'
  el.setAttribute('aria-label', el.textContent?.replace(/\s+/g, ' ').trim() || '')
  const chars: HTMLElement[] = []
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent || ''
        const frag = document.createDocumentFragment()
        for (const word of text.split(/(\s+)/)) {
          if (!word) continue
          if (/^\s+$/.test(word)) { frag.appendChild(document.createTextNode(word)); continue }
          const w = document.createElement('span'); w.className = 'co-w'; w.setAttribute('aria-hidden', 'true')
          for (const ch of word) { const c = document.createElement('span'); c.className = 'co-ch'; c.textContent = ch; w.appendChild(c); chars.push(c) }
          frag.appendChild(w)
        }
        child.replaceWith(frag)
      } else if (child.nodeType === Node.ELEMENT_NODE) walk(child)
    }
  }
  walk(el)
  return chars
}

export function useCoMotion(root: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const el = root.current
    if (!el || reducedMotion()) return
    const ctx = gsap.context(() => {
      // headings: masked, split by character, rising and tilting up out of the page
      el.querySelectorAll<HTMLElement>('.co-head h2, .co-h2s, .co-mega, .co-beat-h').forEach((h) => {
        const chars = split(h)
        if (!chars.length) return
        gsap.set(chars, { yPercent: 115, rotateX: -70, opacity: 0, transformOrigin: '50% 100% -20px' })
        ScrollTrigger.create({
          trigger: h, start: 'top 88%', once: true,
          onEnter: () => gsap.to(chars, { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: { each: 0.022, from: 'start' } }),
        })
      })
      // display words tighten and settle as they cross the screen
      el.querySelectorAll<HTMLElement>('.co-mega').forEach((m) => {
        gsap.fromTo(m, { letterSpacing: '-0.02em' }, { letterSpacing: '-0.06em', ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: 0.6 } })
      })
      // the large roman numerals sit deeper than the text and drift slower
      el.querySelectorAll<HTMLElement>('.co-num').forEach((n) => {
        gsap.fromTo(n, { yPercent: 18 }, { yPercent: -18, ease: 'none', scrollTrigger: { trigger: n, start: 'top bottom', end: 'bottom top', scrub: true } })
      })
      // portraits: a vertical wipe opens each frame, the photo settles from a slight zoom, a light sweeps across
      const frames = el.querySelectorAll<HTMLElement>('.cx-faculty figure, .cx-committee li')
      frames.forEach((f) => f.classList.add('co-reveal'))
      ScrollTrigger.batch(Array.from(frames), {
        start: 'top 90%', once: true,
        onEnter: (batch) => {
          gsap.fromTo(batch, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.25, ease: 'expo.inOut', stagger: 0.09 })
          gsap.fromTo(batch.map((b) => b.querySelector('img')).filter(Boolean), { scale: 1.14 }, { scale: 1, duration: 1.8, ease: 'expo.out', stagger: 0.09 })
          batch.forEach((b, i) => setTimeout(() => b.classList.add('is-lit'), 500 + i * 90))
        },
      })
    }, el)
    const refresh = () => ScrollTrigger.refresh()
    const t = setTimeout(refresh, 1200)
    window.addEventListener('load', refresh)
    return () => { clearTimeout(t); window.removeEventListener('load', refresh); ctx.revert() }
  }, [root])
}
