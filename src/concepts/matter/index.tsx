import { lazy } from 'react'
import { Link } from 'react-router-dom'
import { ConceptPage } from '../shared/Page'
import { Stage, useFocus } from '../shared/Stage'
import { Sheet, Essentials } from '../shared/Sheet'
import { CHAPTERS } from '../shared/content'
import { goToChapter, useActive } from '../shared/scroll'
import { EVENT } from '../../data/axon'
import { useAxon } from '../../store'
import { FORMS, ORDER } from './Scene'

const Scene = lazy(() => import('./Scene'))
const FONTS = 'https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500&family=Geist+Mono:wght@400&display=swap'

// Why each form follows the last: the theme, told as one transformation.
const WHY: Record<string, string> = {
  workshop: 'The emblem becomes a neuron. Care starts with hands that learn, and learning rewires.',
  quiz: 'The neuron grows into a brain. Knowledge, tested, takes its shape.',
  sherlocked: 'The brain breaks into clues. A diagnosis is pieces put back together.',
  conference: 'The clues link into a network. Ideas move when people meet.',
  scientific: 'The network condenses into a lens. Evidence is how medicine sees.',
  oratory: 'The lens melts into a wave. A finding matters once it is spoken.',
  meraki: 'The wave opens into a bloom. Medicine is also made, by hand and heart.',
  visit: 'Everything settles on a plinth: the emblem again, changed. Care, redefined.',
}

export default function Matter() {
  const reduced = useAxon((s) => s.reducedMotion)
  const active = useActive()
  const open = useFocus((s) => s.open)
  const chapters = ORDER.map((id) => CHAPTERS.find((c) => c.id === id)!)
  return (
    <ConceptPage name="matter" fonts={FONTS} poster="assets/concepts/matter.jpg" scene={<Stage bg="#e9eaec" fov={38} far={50}><Scene /></Stage>}>
      <header className="t-top">
        <Link to="/" className="t-mark">AXON ’26</Link>
        <Essentials className="t-ess" />
      </header>
      <nav className="t-morph" aria-label="Chapters">
        <ol>
          {chapters.map((c, i) => (
            <li key={c.id}><button aria-current={active === i + 1 ? 'step' : undefined} onClick={() => goToChapter(i + 1, reduced)}><span className="t-form">{FORMS[i + 1]}</span><span className="t-name">{c.title}</span></button></li>
          ))}
        </ol>
      </nav>
      <main id="main">
        <section className="t-sec t-hero" data-chapter={0}>
          <p className="t-over">{EVENT.dates}</p>
          <h1>Beyond<br />matter.</h1>
          <p className="t-lede">{EVENT.theme}. One form changes eight times, once for each part of AXON ’26. Scroll to transform it. Drag it to turn it.</p>
        </section>
        {chapters.map((c, i) => (
          <section key={c.id} className="t-sec" data-chapter={i + 1} aria-labelledby={`t-h-${c.id}`}>
            <article className="t-text">
              <p className="t-step"><span>{String(i + 1).padStart(2, '0')}</span> {FORMS[i]} → {FORMS[i + 1]}</p>
              <h2 id={`t-h-${c.id}`}>{c.title}</h2>
              <p className="t-why">{WHY[c.id]}</p>
              <p className="t-blurb">{c.blurb}</p>
              <button className="t-open" onClick={() => open(c.id)}>{c.id === 'visit' ? 'Stay, travel and registration' : `${c.events.length} event${c.events.length === 1 ? '' : 's'}`}<span aria-hidden="true"> ↗</span></button>
            </article>
          </section>
        ))}
      </main>
      <Sheet theme="t-sheet" side="right" />
    </ConceptPage>
  )
}
