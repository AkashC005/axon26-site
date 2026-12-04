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
const FONTS = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@300;400;500&display=swap'

// Each chapter is a scale of the body. The label reads like a documentary caption.
const SCALE: Record<string, { scale: string; where: string; line: string }> = {
  workshop: { scale: '× 1', where: 'Cerebral cortex', line: 'Sixteen billion neurons, and you train your hands on every one of them.' },
  quiz: { scale: '× 10³', where: 'Myelinated axon', line: 'An impulse jumps node to node at 120 m/s. So do quiz answers.' },
  sherlocked: { scale: '× 10⁻¹', where: 'Heart and great vessels', line: 'Seven stations, one patient, and the clock is beating.' },
  conference: { scale: '× 10⁴', where: 'Cell populations', line: 'Ideas spread the way cells talk: by meeting.' },
  scientific: { scale: '× 10⁷', where: 'Double helix', line: 'Papers, proposals, cases and models, down to the base pair.' },
  oratory: { scale: '× 10²', where: 'Light microscope', line: 'Argue it, defend it, bring it into focus.' },
  meraki: { scale: '× 10⁵', where: 'Intestinal villi', line: 'Art and writing: a landscape nobody has drawn yet.' },
  visit: { scale: '× 1', where: 'The whole body', line: 'Food, stay and travel for delegates, all in one place.' },
}

export default function Neural() {
  const reduced = useAxon((s) => s.reducedMotion)
  const active = useActive()
  const open = useFocus((s) => s.open)
  const chapters = ORDER.map((id) => CHAPTERS.find((c) => c.id === id)!)
  return (
    <ConceptPage name="neural" fonts={FONTS} poster="assets/concepts/neural.jpg" scene={<Stage bg="#04060c" fov={34} far={300}><Scene /></Stage>}>
      <header className="n-top">
        <Link to="/" className="n-mark">AXON<span>’26</span></Link>
        <Essentials className="n-ess" />
      </header>
      <nav className="n-index" aria-label="Chapters">
        <ol>
          {chapters.map((c, i) => (
            <li key={c.id}><button aria-current={active === i + 1 ? 'step' : undefined} onClick={() => goToChapter(i + 1, reduced)}><span className="n-idx-scale">{SCALE[c.id].scale}</span><span className="n-idx-t">{c.title}</span></button></li>
          ))}
        </ol>
      </nav>
      <main id="main">
        <section className="n-sec n-hero" data-chapter={0}>
          <p className="n-cap">{EVENT.dates} · PSGIMS&amp;R, Coimbatore</p>
          <h1>A journey through<br />the living body.</h1>
          <p className="n-lede">AXON ’26, the {EVENT.kind.toLowerCase()}. Scroll to travel from the brain down to a single molecule. Each scale is one part of the conference.</p>
          <p className="n-theme">{EVENT.theme}</p>
          <span className="n-scroll" aria-hidden="true">Scroll</span>
        </section>
        {chapters.map((c, i) => (
          <section key={c.id} className="n-sec" data-chapter={i + 1} aria-labelledby={`n-h-${c.id}`}>
            <div className="n-card">
              <p className="n-cap"><span>{SCALE[c.id].scale}</span> {SCALE[c.id].where}</p>
              <h2 id={`n-h-${c.id}`}>{c.title}</h2>
              <p>{SCALE[c.id].line}</p>
              <p className="n-blurb">{c.blurb}</p>
              <button className="n-open" onClick={() => open(c.id)}>{c.id === 'visit' ? 'Stay, travel and registration' : `See ${c.events.length} event${c.events.length === 1 ? '' : 's'}`}</button>
            </div>
          </section>
        ))}
      </main>
      <Sheet theme="n-sheet" />
    </ConceptPage>
  )
}
