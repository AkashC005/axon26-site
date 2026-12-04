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
const FONTS = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600&family=Manrope:wght@400;500;600&display=swap'

// Each island has a name on the chart and a one-line description of its miniature world.
const ISLE: Record<string, { isle: string; line: string }> = {
  workshop: { isle: 'Hall Island', line: 'A teaching hall under a lantern roof, a waterfall running off its edge.' },
  quiz: { isle: 'Beacon Rock', line: 'A lighthouse sweeping the sky. The quizzes start here.' },
  sherlocked: { isle: 'The Maze', line: 'Hedges, dead ends, and one lit room at the centre.' },
  conference: { isle: 'Forum Isle', line: 'An open-air amphitheatre for panels and talks.' },
  scientific: { isle: 'Observatory', line: 'The dome is open. Research, cases and models.' },
  oratory: { isle: 'Stone Circle', line: 'Where arguments are made standing up.' },
  meraki: { isle: 'Studio Grove', line: 'An artist’s cottage in the trees, above two falls.' },
  visit: { isle: 'Harbour Village', line: 'Lanterns, houses and a place to stay at golden hour.' },
}

export default function Archipelago() {
  const reduced = useAxon((s) => s.reducedMotion)
  const active = useActive()
  const open = useFocus((s) => s.open)
  const chapters = ORDER.map((id) => CHAPTERS.find((c) => c.id === id)!)
  return (
    <ConceptPage name="archipelago" fonts={FONTS} poster="assets/concepts/archipelago.jpg" scene={<Stage bg="#cfdbe2" fov={44} far={5000} shadows exposure={0.9}><Scene /></Stage>}>
      <header className="a-top">
        <Link to="/" className="a-mark">AXON ’26</Link>
        <Essentials className="a-ess" />
      </header>
      <nav className="a-chart" aria-label="Islands">
        <ol>
          {chapters.map((c, i) => (
            <li key={c.id}><button aria-current={active === i + 1 ? 'step' : undefined} onClick={() => goToChapter(i + 1, reduced)}><span className="a-dot" aria-hidden="true" /><span className="a-chart-t">{c.title}</span></button></li>
          ))}
        </ol>
      </nav>
      <main id="main">
        <section className="a-sec a-hero" data-chapter={0}>
          <p className="a-over">{EVENT.dates} · Coimbatore</p>
          <h1>Eight islands.<br />One conference.</h1>
          <p className="a-lede">{EVENT.theme}. Each island is one part of AXON ’26. Scroll to fly between them, or tap an island to land.</p>
          <span className="a-scroll" aria-hidden="true">Scroll to fly</span>
        </section>
        {chapters.map((c, i) => (
          <section key={c.id} className="a-sec" data-chapter={i + 1} aria-labelledby={`a-h-${c.id}`}>
            <article className="a-card">
              <p className="a-isle"><span>{String(i + 1).padStart(2, '0')}</span>{ISLE[c.id].isle}</p>
              <h2 id={`a-h-${c.id}`}>{c.title}</h2>
              <p>{ISLE[c.id].line}</p>
              <p className="a-blurb">{c.blurb}</p>
              <button className="a-open" onClick={() => open(c.id)}>{c.id === 'visit' ? 'Stay, travel and registration' : `Land · ${c.events.length} event${c.events.length === 1 ? '' : 's'}`}</button>
            </article>
          </section>
        ))}
      </main>
      <Sheet theme="a-sheet" side="left" />
    </ConceptPage>
  )
}
