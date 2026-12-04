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
const FONTS = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Instrument+Sans:wght@400;500&display=swap'
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']

// Museum wall labels: the installation, its materials, and one line of curatorial text.
const LABEL: Record<string, { work: string; medium: string; line: string }> = {
  workshop: { work: 'Held Apart', medium: 'Gilded bronze, marble plinth', line: 'A brain opened so the hands can learn it. Fourteen workshops across the specialties.' },
  quiz: { work: 'Field of Answers', medium: 'Brass, steel wire, motion', line: 'Two hundred and sixty-four spheres move as one thought. The quizzes, senior and junior.' },
  sherlocked: { work: 'Specimen Under Glass', medium: 'Glass, gilded rings, muscle', line: 'A heart kept beating behind glass. Solve the case before it stops.' },
  conference: { work: 'Forum', medium: 'Stone tiers, dark monolith', line: 'A room built for listening. Panels, talks and the road beyond MBBS.' },
  scientific: { work: 'Suspended Proceedings', medium: 'Glass plates, fine wire', line: 'Every plate is a presentation. Papers, proposals, cases and models.' },
  oratory: { work: 'Carrying Voice', medium: 'Bronze rings, lectern', line: 'A voice, made visible as it fills the hall. Debate and model diplomacy.' },
  meraki: { work: 'The Gallery Wall', medium: 'Works on paper, light', line: 'Art and writing by delegates, hung where they belong.' },
  visit: { work: 'Atrium', medium: 'Water, sky, stone', line: 'Rest here. Food, stay and travel for every delegate.' },
}

export default function Museum() {
  const reduced = useAxon((s) => s.reducedMotion)
  const active = useActive()
  const open = useFocus((s) => s.open)
  const chapters = ORDER.map((id) => CHAPTERS.find((c) => c.id === id)!)
  return (
    <ConceptPage name="museum" fonts={FONTS} poster="assets/concepts/museum.jpg" scene={<Stage bg="#e8dfd2" fov={40} far={140} shadows exposure={1.05}><Scene /></Stage>}>
      <header className="m-top">
        <Link to="/" className="m-mark">AXON <em>’26</em></Link>
        <nav className="m-rooms" aria-label="Rooms">
          <ol>
            {chapters.map((c, i) => (
              <li key={c.id}><button aria-current={active === i + 1 ? 'step' : undefined} onClick={() => goToChapter(i + 1, reduced)} title={c.title}><span>{ROMAN[i]}</span><span className="m-room-t">{c.title}</span></button></li>
            ))}
          </ol>
        </nav>
        <Essentials className="m-ess" />
      </header>
      <main id="main">
        <section className="m-sec m-hero" data-chapter={0}>
          <p className="m-over">{EVENT.dates} · PSGIMS&amp;R, Coimbatore</p>
          <h1>The Museum<br /><em>of Tomorrow</em></h1>
          <p className="m-lede">{EVENT.theme}. Eight rooms, one for each part of AXON ’26. Walk through by scrolling, or open any room from the list above.</p>
          <span className="m-scroll" aria-hidden="true">Enter the gallery</span>
        </section>
        {chapters.map((c, i) => (
          <section key={c.id} className="m-sec m-r" data-chapter={i + 1} aria-labelledby={`m-h-${c.id}`}>
            <article className="m-label">
              <p className="m-room">Room {ROMAN[i]}</p>
              <h2 id={`m-h-${c.id}`}>{c.title}</h2>
              <p className="m-work"><em>{LABEL[c.id].work}</em>, {LABEL[c.id].medium.toLowerCase()}</p>
              <p>{LABEL[c.id].line}</p>
              <button className="m-open" onClick={() => open(c.id)}>{c.id === 'visit' ? 'Stay, travel and registration' : `View ${c.events.length} event${c.events.length === 1 ? '' : 's'}`}<span aria-hidden="true">→</span></button>
            </article>
          </section>
        ))}
      </main>
      <Sheet theme="m-sheet" />
    </ConceptPage>
  )
}
