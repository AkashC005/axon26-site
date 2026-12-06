// Page frame shared by the concepts: skip link, a plain top navigation (full-screen menu on
// phones) and the footer. Each concept styles it through its own root class.
import { useEffect, useState, type ReactNode } from 'react'
import { CREDITS, EVENT } from '../data/axon'
import { Jump } from './kit'
import { EVENT_INDEX, LINKS, NAV, Ext } from './content'

export function TopNav({ mark }: { mark?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const on = () => setSolid(window.scrollY > window.innerHeight * 0.6)
    on(); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [open])
  const close = () => setOpen(false)
  return (
    <header className={`cn ${solid ? 'is-solid' : ''} ${open ? 'is-open' : ''}`}>
      <Jump to="main" className="cn-skip">Skip to content</Jump>
      <div className="cn-bar">
        <Jump to="top" className="cn-brand"><img src="assets/emblem.png" alt="" width={26} height={28} /><span>AXON <em>’26</em></span></Jump>
        <nav aria-label="Main" className="cn-links">
          <ul>{NAV.map((n) => <li key={n.id}><Jump to={n.id}>{n.label}</Jump></li>)}</ul>
        </nav>
        <button type="button" className="cn-menu" aria-expanded={open} aria-controls="cn-sheet" onClick={() => setOpen((o) => !o)}>{open ? 'Close' : 'Menu'}</button>
      </div>
      <div id="cn-sheet" className="cn-sheet" hidden={!open} onClick={(e) => { if ((e.target as HTMLElement).closest('a')) close() }}>
        <nav aria-label="Menu">
          <ul className="cn-sheet-main">{NAV.map((n) => <li key={n.id}><Jump to={n.id}>{n.label}</Jump></li>)}</ul>
          <ul className="cn-sheet-events">{EVENT_INDEX.map((n) => <li key={n.id}><Jump to={n.id}>{n.label}</Jump></li>)}</ul>
        </nav>
      </div>
      {mark}
    </header>
  )
}

export function Foot() {
  return (
    <footer className="cf">
      <div className="cf-in">
        <div className="cf-id">
          <img src="assets/emblem.png" alt="" width={44} height={48} />
          <p><strong>AXON ’26</strong> · {EVENT.kind}<br />{EVENT.host}, Peelamedu, Coimbatore · 21–23 May 2026</p>
        </div>
        <ul className="cf-links">
          <li><Ext href={LINKS.site} className="cf-a">axonpsg.org</Ext></li>
          <li><Ext href={LINKS.whatsapp} className="cf-a">WhatsApp group</Ext></li>
          <li><a className="cf-a" href="#/classic">Full information site</a></li>
        </ul>
        <p className="cf-credit">Brochure design: {CREDITS.design.join(', ')} · Logo: {CREDITS.logo.join(', ')} · Editorial: {CREDITS.editorial[0].replace(' (co-ordinator)', '')} and team. 3D props from Poly Haven (CC0); anatomy, architecture and medallion modelled for this site.</p>
      </div>
    </footer>
  )
}
