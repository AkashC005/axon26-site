import { lazy } from 'react'
import { Link } from 'react-router-dom'
import { ConceptPage } from '../shared/Page'
import { Stage, useFocus } from '../shared/Stage'
import { Sheet, Essentials } from '../shared/Sheet'
import { CHAPTERS } from '../shared/content'
import { goToChapter, useActive } from '../shared/scroll'
import { EVENT } from '../../data/axon'
import { useAxon } from '../../store'
import { ORDER } from './Scene'

const Scene = lazy(() => import('./Scene'))
const FONTS = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500&family=Spectral:ital,wght@0,300;0,400;1,300&display=swap'

// Each complication on the dial: what the mechanism is and what it does when engaged.
const MECH: Record<string, { name: string; does: string }> = {
  workshop: { name: 'The Cerebral Chamber', does: 'The glass opens and the hemispheres part, ready to be learned by hand.' },
  quiz: { name: 'The Gear Train', does: 'Three wheels mesh and race. Answers move faster than you think.' },
  sherlocked: { name: 'The Clinical Lens', does: 'A loupe swings over a beating heart. Find the cause.' },
  conference: { name: 'The Orrery', does: 'Ideas in orbit around one centre. Panels and talks.' },
  scientific: { name: 'The Optical Bench', does: 'Lenses separate and a beam passes through. Research in focus.' },
  oratory: { name: 'The Resonator', does: 'Strike the fork and the voice carries outward.' },
  meraki: { name: 'The Prism', does: 'One light, split into every colour. Art and writing.' },
  visit: { name: 'The Compass', does: 'The needle settles on Coimbatore. Food, stay and travel.' },
}

export default function Machine() {
  const reduced = useAxon((s) => s.reducedMotion)
  const active = useActive()
  const open = useFocus((s) => s.open)
  const chapters = ORDER.map((id) => CHAPTERS.find((c) => c.id === id)!)
  const cur = active > 0 ? chapters[active - 1] : null
  return (
    <ConceptPage name="machine" fonts={FONTS} poster="assets/concepts/machine.jpg" scene={<Stage bg="#0b0d12" fov={40} far={60} shadows exposure={1}><Scene /></Stage>}>
      <header className="x-top">
        <Link to="/" className="x-mark">AXON ’26</Link>
        <Essentials className="x-ess" />
      </header>
      <nav className="x-dial" aria-label="Mechanisms">
        <ol>
          {chapters.map((c, i) => (
            <li key={c.id} style={{ '--a': `${i * 45 - 90}deg` } as React.CSSProperties}>
              <button aria-current={active === i + 1 ? 'step' : undefined} aria-label={c.title} title={c.title} onClick={() => goToChapter(i + 1, reduced)}><span aria-hidden="true">{i + 1}</span></button>
            </li>
          ))}
        </ol>
        <p className="x-dial-c" aria-live="polite">{cur ? cur.title : 'Wind'}</p>
      </nav>
      <main id="main">
        <section className="x-sec x-hero" data-chapter={0}>
          <p className="x-over">{EVENT.dates} · PSGIMS&amp;R</p>
          <h1>The AXON<br />Machine</h1>
          <p className="x-lede">{EVENT.theme}. Eight mechanisms turn around the emblem. Scroll to wind the dial; each one opens a part of the conference.</p>
        </section>
        {chapters.map((c, i) => (
          <section key={c.id} className="x-sec" data-chapter={i + 1} aria-labelledby={`x-h-${c.id}`}>
            <article className="x-plate">
              <p className="x-num">Complication {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i]} · {MECH[c.id].name}</p>
              <h2 id={`x-h-${c.id}`}>{c.title}</h2>
              <p className="x-does">{MECH[c.id].does}</p>
              <p>{c.blurb}</p>
              <button className="x-open" onClick={() => open(c.id)}>{c.id === 'visit' ? 'Stay, travel and registration' : `Engage · ${c.events.length} event${c.events.length === 1 ? '' : 's'}`}</button>
            </article>
          </section>
        ))}
      </main>
      <Sheet theme="x-sheet" side="right" />
    </ConceptPage>
  )
}
