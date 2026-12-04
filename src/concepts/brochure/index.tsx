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
const FONTS = 'https://fonts.googleapis.com/css2?family=Libre+Caslon+Text:ital,wght@0,400;1,400&family=Work+Sans:wght@400;500&display=swap'

// What rises out of each spread.
const POP: Record<string, string> = {
  workshop: 'A paper brain unfolds from the gutter.',
  quiz: 'A question mark stands up, then an exclamation.',
  sherlocked: 'A heart and a magnifying glass, cut from card.',
  conference: 'A stage arch and a microphone.',
  scientific: 'A microscope and a flask, inked then coloured.',
  oratory: 'A lectern and a speech bubble.',
  meraki: 'Polaroids of delegates’ work. Hover to lift one.',
  visit: 'A slip prints out with what you need to know.',
}

export default function Brochure() {
  const reduced = useAxon((s) => s.reducedMotion)
  const active = useActive()
  const open = useFocus((s) => s.open)
  const chapters = ORDER.map((id) => CHAPTERS.find((c) => c.id === id)!)
  return (
    <ConceptPage name="brochure" fonts={FONTS} poster="assets/concepts/brochure.jpg" scene={<Stage bg="#1b1410" fov={36} far={30} shadows exposure={1}><Scene /></Stage>}>
      <header className="b-top">
        <Link to="/" className="b-mark">AXON ’26</Link>
        <Essentials className="b-ess" />
      </header>
      <nav className="b-toc" aria-label="Contents">
        <p className="b-toc-h">Contents</p>
        <ol>
          {chapters.map((c, i) => (
            <li key={c.id}><button aria-current={active === i + 1 ? 'step' : undefined} onClick={() => goToChapter(i + 1, reduced)}><span className="b-toc-t">{c.title}</span><span className="b-toc-l" aria-hidden="true" /><span className="b-toc-n">{i * 2 + 2}</span></button></li>
          ))}
        </ol>
      </nav>
      <main id="main">
        <section className="b-sec b-hero" data-chapter={0}>
          <p className="b-over">The programme · {EVENT.dates}</p>
          <h1>The Living<br /><em>Brochure</em></h1>
          <p className="b-lede">{EVENT.theme}. Scroll and the book opens. Every chapter is one part of AXON ’26, and each spread has something that stands up off the page.</p>
        </section>
        {chapters.map((c, i) => (
          <section key={c.id} className="b-sec" data-chapter={i + 1} aria-labelledby={`b-h-${c.id}`}>
            <article className="b-note">
              <p className="b-chap">Chapter {String(i + 1).padStart(2, '0')}</p>
              <h2 id={`b-h-${c.id}`}>{c.title}</h2>
              <p className="b-pop">{POP[c.id]}</p>
              <p>{c.blurb}</p>
              <button className="b-open" onClick={() => open(c.id)}>{c.id === 'visit' ? 'Stay, travel and registration' : `Read the ${c.events.length} event${c.events.length === 1 ? '' : 's'}`}</button>
            </article>
          </section>
        ))}
      </main>
      <Sheet theme="b-sheet" side="right" />
    </ConceptPage>
  )
}
