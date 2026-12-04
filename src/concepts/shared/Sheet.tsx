import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { CHAPTERS, VISIT, fee, when } from './content'
import { useFocus } from './Stage'
import { routeFor, EVENT } from '../../data/axon'

// The information panel for an opened chapter. The same facts in every concept, dressed by
// each concept's stylesheet (the `theme` class). It is a real dialog: Escape closes it and
// focus returns to whatever opened it.
export function Sheet({ theme, side = 'right' }: { theme: string; side?: 'right' | 'bottom' | 'left' }) {
  const id = useFocus((s) => s.id)
  const open = useFocus((s) => s.open)
  const ref = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!id) { back.current?.focus?.(); return }
    back.current = document.activeElement as HTMLElement
    ref.current?.querySelector<HTMLElement>('h2')?.focus()
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') open(null) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [id, open])
  const ch = CHAPTERS.find((c) => c.id === id)
  return (
    <div className={`csheet ${theme} csheet--${side} ${ch ? 'is-open' : ''}`} aria-hidden={!ch}>
      {ch && (
        <div ref={ref} className="csheet-panel" role="dialog" aria-modal="false" aria-labelledby="csheet-title">
          <button className="csheet-close" onClick={() => open(null)} aria-label="Close and keep scrolling">Close</button>
          <p className="csheet-kicker">{ch.id === 'visit' ? 'Hospitality' : `${ch.events.length} event${ch.events.length === 1 ? '' : 's'}`}</p>
          <h2 id="csheet-title" tabIndex={-1}>{ch.title}</h2>
          <p className="csheet-blurb">{ch.blurb}</p>
          {ch.id === 'visit' ? (
            <div className="csheet-visit">
              <p><strong>Food.</strong> {VISIT.food}</p>
              <p><strong>Stay.</strong> {VISIT.stay.slice(0, 3).join(' ')}</p>
              <p><strong>Travel.</strong> {VISIT.travel.slice(0, 2).map((t) => `${t.place}: ${t.dist}, about ${t.time}`).join('. ')}.</p>
              <p className="csheet-note">AXON ’26 took place on {EVENT.dates}. Check the official site to see whether registration is open.</p>
            </div>
          ) : (
            <ul className="csheet-list">
              {ch.events.map((e) => (
                <li key={e.id}>
                  <Link to={routeFor(e)} className="csheet-ev">
                    <span className="csheet-name">{e.name}</span>
                    <span className="csheet-meta">{e.kind}</span>
                    <span className="csheet-meta">{when(e)}</span>
                    <span className="csheet-fee">{fee(e)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="csheet-links">
            <Link to={ch.route}>Full {ch.title.toLowerCase()} page</Link>
            <Link to="/schedule">Schedule</Link>
            <Link to="/register">Registration</Link>
          </div>
        </div>
      )}
    </div>
  )
}

// The essentials row each concept places somewhere in its own design.
export function Essentials({ className = '' }: { className?: string }) {
  return (
    <nav className={'cess ' + className} aria-label="Essentials">
      <Link to="/schedule">Schedule</Link>
      <Link to="/register">Registration</Link>
      <Link to="/classic">All information</Link>
    </nav>
  )
}
