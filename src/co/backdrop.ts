// The page's background is one fixed layer whose colour follows the section at the middle of the
// screen, blending across each boundary, so the light changes as the visitor moves down the page.
import { useEffect } from 'react'
import { subscribe } from './ticker'

const hex = (s: string) => { s = s.trim().replace('#', ''); if (s.length === 3) s = s.split('').map((c) => c + c).join(''); const n = parseInt(s, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
const lerp = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t))

export function useBackdrop(root: React.RefObject<HTMLElement>, bg: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const secs = [...root.current!.querySelectorAll<HTMLElement>('[data-tone]')]
    const cols = secs.map((s) => hex(getComputedStyle(s).getPropertyValue('--bg') || '#061416'))
    return subscribe(() => {
      const mid = window.innerHeight * 0.5, w = window.innerHeight * 0.14
      let i = 0
      for (let k = 0; k < secs.length; k++) if (secs[k].getBoundingClientRect().top <= mid) i = k
      let c = cols[i]
      const next = secs[i + 1]
      if (next) { const d = next.getBoundingClientRect().top - mid; if (d < w) c = lerp(cols[i], cols[i + 1], Math.min(1, (w - d) / (2 * w))) }
      const prevTop = secs[i].getBoundingClientRect().top - mid
      if (i > 0 && prevTop > -w) c = lerp(cols[i - 1], cols[i], Math.min(1, 0.5 + (-prevTop) / (2 * w)))
      bg.current!.style.setProperty('--bgc', `rgb(${c.join(',')})`)
    })
  }, [root, bg])
}
