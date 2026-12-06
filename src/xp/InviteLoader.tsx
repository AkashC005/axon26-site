// Opening screen for the Cortex site: an invitation that opens by itself.
// It plays once per visit (per tab), dismisses itself after the page has loaded (or after a
// few seconds at most), and can be skipped at once with the button or the Escape key.
import { useEffect, useRef, useState } from 'react'
import './invite.css'

const KEY = 'axon.invited'

export default function InviteLoader() {
  const [state, setState] = useState<'off' | 'in' | 'open' | 'out'>(() => {
    try { return sessionStorage.getItem(KEY) ? 'off' : 'in' } catch { return 'in' }
  })
  const btn = useRef<HTMLButtonElement>(null)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const leave = () => setState((s) => (s === 'off' || s === 'out' ? s : 'out'))

  useEffect(() => {
    if (state === 'off') return
    try { sessionStorage.setItem(KEY, '1') } catch { /* private mode */ }
    document.documentElement.classList.add('inv-lock')
    btn.current?.focus({ preventScroll: true })
    const t1 = window.setTimeout(() => setState((s) => (s === 'in' ? 'open' : s)), reduced ? 200 : 900)
    // leave once the page has loaded and the card has been seen, never later than 5 s
    let loaded = document.readyState === 'complete'
    const onLoad = () => { loaded = true }
    window.addEventListener('load', onLoad)
    const start = Date.now()
    const tick = window.setInterval(() => {
      const t = Date.now() - start
      if ((loaded && t > (reduced ? 1200 : 3200)) || t > 5000) leave()
    }, 200)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') leave() }
    window.addEventListener('keydown', key)
    return () => { clearTimeout(t1); clearInterval(tick); window.removeEventListener('load', onLoad); window.removeEventListener('keydown', key) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (state !== 'out') return
    const t = window.setTimeout(() => { setState('off'); document.documentElement.classList.remove('inv-lock') }, reduced ? 300 : 1100)
    return () => clearTimeout(t)
  }, [state, reduced])

  useEffect(() => () => document.documentElement.classList.remove('inv-lock'), [])

  if (state === 'off') return null
  return (
    <div className={`inv is-${state}`} role="dialog" aria-modal="true" aria-label="Invitation to AXON ’26">
      <p className="inv-top">PSG Institute of Medical Sciences and Research<br /><span>requests the pleasure of your company</span></p>

      <div className="inv-env" aria-hidden="true">
        <div className="inv-back" />
        <div className="inv-card">
          <p className="inv-card-k">The 15th edition of</p>
          <p className="inv-card-h">AXON <em>’26</em></p>
          <p className="inv-card-i">You are invited</p>
          <p className="inv-card-d">21 — 23 May 2026 · Coimbatore</p>
        </div>
        <div className="inv-pocket" />
        <div className="inv-flap"><span className="inv-seal"><img src="assets/emblem.png" alt="" /></span></div>
      </div>

      <button ref={btn} type="button" className="inv-enter" onClick={leave}>
        <span aria-hidden="true">✦</span> Enter AXON ’26 <span aria-hidden="true">✦</span>
      </button>
    </div>
  )
}
