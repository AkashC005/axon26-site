import { useEffect, useRef, useState } from 'react'
import { useAxon } from '../store'

/** Opening: a neural field fires from the centre outwards and settles into the emblem (≈2.4 s, skippable). */
export default function Opening() {
  const reduced = useAxon((s) => s.reducedMotion)
  const [show, setShow] = useState(() => { try { return !sessionStorage.getItem('axon.opened') } catch { return true } })
  const [leaving, setLeaving] = useState(false)
  const ref = useRef<HTMLCanvasElement>(null)

  const done = () => {
    try { sessionStorage.setItem('axon.opened', '1') } catch { /* private mode */ }
    setLeaving(true); setTimeout(() => setShow(false), 500)
  }

  useEffect(() => {
    if (!show) return
    if (reduced) { done(); return }
    const c = ref.current!; const ctx = c.getContext('2d')!
    const W = (c.width = innerWidth * devicePixelRatio), H = (c.height = innerHeight * devicePixelRatio)
    const N = Math.min(140, Math.floor((innerWidth * innerHeight) / 9000))
    const nodes = Array.from({ length: N }, () => ({ x: Math.random() * W, y: Math.random() * H, t: 0 }))
    nodes.forEach((n) => (n.t = Math.hypot(n.x - W / 2, n.y - H / 2) / Math.hypot(W / 2, H / 2)))
    const start = performance.now(); let raf = 0
    const draw = (now: number) => {
      const p = (now - start) / 1600
      ctx.clearRect(0, 0, W, H)
      for (let i = 0; i < N; i++) {
        const a = nodes[i]; if (a.t > p) continue
        for (let j = i + 1; j < N; j++) {
          const b = nodes[j]; if (b.t > p) continue
          const d = Math.hypot(a.x - b.x, a.y - b.y); if (d > 180 * devicePixelRatio) continue
          ctx.strokeStyle = `rgba(240,180,94,${0.22 * (1 - d / (180 * devicePixelRatio))})`; ctx.lineWidth = devicePixelRatio
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
        }
        ctx.fillStyle = `rgba(236,228,212,${Math.min(1, (p - a.t) * 4)})`
        ctx.beginPath(); ctx.arc(a.x, a.y, 1.6 * devicePixelRatio, 0, 7); ctx.fill()
      }
      if (now - start < 2400) raf = requestAnimationFrame(draw); else done()
    }
    raf = requestAnimationFrame(draw)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') done() }
    addEventListener('keydown', key)
    return () => { cancelAnimationFrame(raf); removeEventListener('keydown', key) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, reduced])

  if (!show) return null
  return (
    <div className={`opening ${leaving ? 'leaving' : ''}`} role="dialog" aria-label="Opening animation">
      <canvas ref={ref} aria-hidden="true" />
      <div className="opening-mark">
        <img src="assets/emblem.png" alt="" />
        <p>15th edition · May 21–23, 2026</p>
      </div>
      <button className="opening-skip" onClick={done}>Skip intro</button>
    </div>
  )
}
