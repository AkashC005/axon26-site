import { NavLink, Link, useLocation } from 'react-router-dom'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useAxon, type Quality } from '../store'
import { EVENT } from '../data/axon'

const NAV = [
  { to: '/', label: '3D campus' },
  { to: '/concourse', label: 'Concourse' },
  { to: '/workshops', label: 'Workshops' },
  { to: '/schedule', label: 'Schedule' },
  { to: '/itinerary', label: 'My plan' },
  { to: '/register', label: 'Register' },
]

const MORE = [
  ['/about', 'About AXON'], ['/psgimsr', 'About PSGIMS&R'], ['/quiz', 'Quizardry'], ['/sherlocked', 'Sherlocked'], ['/conference', 'Conference'],
  ['/scientific', 'Scientific'], ['/oratory', 'Oratory'], ['/meraki', 'Meraki'], ['/faculty', 'Faculty & committee'], ['/points', 'Points table'],
  ['/hospitality', 'Hospitality'], ['/contacts', 'Contacts'], ['/brochure', 'Brochure'], ['/notes', 'Brochure notes'],
]

/** Signature effect C: liquid glass navigation. */
function Nav() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => setOpen(false), [loc.pathname])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [open])
  return (
    <header className="nav-wrap">
      <nav className="nav glass" aria-label="Main">
        <Link to="/classic" className="brand" aria-label="AXON '26 home">
          <img src="assets/emblem.png" alt="" width="30" height="33" />
          <span>AXON<em>’26</em></span>
        </Link>
        <ul className="nav-links">
          {NAV.map((n) => <li key={n.to}><NavLink to={n.to} end={n.to === "/"}>{n.label}</NavLink></li>)}
        </ul>
        <button className="menu-btn" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>
          <span>{open ? 'Close' : 'Menu'}</span>
        </button>
      </nav>
      <div id="menu" className={`menu glass ${open ? 'open' : ''}`} hidden={!open}>
        <ul>
          {[...NAV.map((n) => [n.to, n.label]), ...MORE].map(([to, label]) => <li key={to}><NavLink to={to}>{label}</NavLink></li>)}
        </ul>
        <Settings />
      </div>
    </header>
  )
}

function Settings() {
  const { quality, setQuality, reducedMotion, setReduced } = useAxon()
  return (
    <div className="settings">
      <fieldset>
        <legend>Visual quality</legend>
        {(['cinematic', 'balanced', 'light'] as Quality[]).map((q) => (
          <label key={q}><input type="radio" name="q" checked={quality === q} onChange={() => setQuality(q)} /> {q === 'light' ? 'Lightweight' : q[0].toUpperCase() + q.slice(1)}</label>
        ))}
      </fieldset>
      <label className="switch"><input type="checkbox" checked={reducedMotion} onChange={(e) => setReduced(e.target.checked)} /> Reduce motion</label>
    </div>
  )
}

/** Signature effect A: neural cursor — a short axon that trails the pointer and branches at rest. */
function NeuralCursor() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useAxon((s) => s.reducedMotion)
  useEffect(() => {
    const c = ref.current; if (!c || reduced || !matchMedia('(pointer: fine)').matches) return
    const ctx = c.getContext('2d')!; let raf = 0
    const pts: { x: number; y: number }[] = []
    let mx = -100, my = -100, still = 0
    const resize = () => { c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio }
    resize(); addEventListener('resize', resize)
    const mv = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; still = 0 }
    addEventListener('pointermove', mv)
    const loop = () => {
      still++
      pts.unshift({ x: mx, y: my }); if (pts.length > 18) pts.pop()
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
      ctx.clearRect(0, 0, innerWidth, innerHeight)
      ctx.lineCap = 'round'
      for (let i = 1; i < pts.length; i++) {
        ctx.strokeStyle = `rgba(240,180,94,${0.5 * (1 - i / pts.length)})`
        ctx.lineWidth = 2 * (1 - i / pts.length)
        ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke()
      }
      // dendrites appear when the pointer rests
      const k = Math.min(1, Math.max(0, (still - 20) / 30))
      if (k > 0) {
        ctx.strokeStyle = `rgba(236,228,212,${0.35 * k})`; ctx.lineWidth = 1
        for (let b = 0; b < 5; b++) {
          const a = b * 1.2566 + performance.now() / 4000
          ctx.beginPath(); ctx.moveTo(mx, my)
          ctx.quadraticCurveTo(mx + Math.cos(a + 0.4) * 10 * k, my + Math.sin(a + 0.4) * 10 * k, mx + Math.cos(a) * 18 * k, my + Math.sin(a) * 18 * k); ctx.stroke()
        }
      }
      ctx.fillStyle = 'rgba(240,180,94,.9)'; ctx.beginPath(); ctx.arc(mx, my, 2.5, 0, 7); ctx.fill()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', mv); removeEventListener('resize', resize) }
  }, [reduced])
  return <canvas ref={ref} className="neural-cursor" aria-hidden="true" />
}

/** Signature effects E + P: liquid wipe between routes. */
function RouteWipe() {
  const loc = useLocation()
  const [k, setK] = useState(0)
  const first = useRef(true)
  useEffect(() => {
    window.scrollTo(0, 0)
    if (first.current) { first.current = false; return }
    setK((v) => v + 1)
    const h = document.querySelector<HTMLElement>('main h1')
    h?.setAttribute('tabindex', '-1'); h?.focus({ preventScroll: true })
  }, [loc.pathname])
  const reduced = useAxon((s) => s.reducedMotion)
  if (reduced || k === 0) return null
  return <div key={k} className="wipe" aria-hidden="true" />
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <p className="f-title">AXON<em>’26</em></p>
          <p>{EVENT.kind}<br />{EVENT.dates}<br />{EVENT.host}, Peelamedu, Coimbatore</p>
        </div>
        <div>
          <p className="f-h">Official</p>
          <p><a href="https://www.axonpsg.org" target="_blank" rel="noreferrer">axonpsg.org</a><br /><Link to="/brochure">About the brochure</Link><br /><Link to="/notes">Brochure notes</Link></p>
        </div>
        <div>
          <p className="f-h">About this site</p>
          <p>An unofficial companion built from the AXON ’26 brochure. Registration and payment happen only on axonpsg.org.</p>
        </div>
      </div>
      <p className="f-small">Artwork and photographs from the AXON ’26 brochure, designed by Gowtham Seenivasan and Bharani N E.</p>
    </footer>
  )
}

export default function Shell({ children }: { children: ReactNode }) {
  const reduced = useAxon((s) => s.reducedMotion)
  useEffect(() => { document.documentElement.dataset.motion = reduced ? 'reduce' : 'full' }, [reduced])
  const loc = useLocation()
  if (loc.pathname === '/' || /^\/(v(\d|ersions)|c[abc]$|x[abcs]|cortex|studio)/.test(loc.pathname)) return <>{children}</>
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <Nav />
      <RouteWipe />
      {children}
      <Footer />
      <NeuralCursor />
    </>
  )
}
