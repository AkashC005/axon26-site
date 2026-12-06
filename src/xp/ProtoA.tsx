// Prototype A — Cortex. Hero, the scroll-directed descent, and the section it lands in.
import { Link } from 'react-router-dom'
import { ABOUT, HERO } from '../cinematic/content'
import { Stage, usePageSetup, Go } from './kit'
import { PROTOS, stillSrc } from './protos'
import './xp.css'

const FONTS = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400&family=Hanken+Grotesk:wght@400;500;600&family=Fragment+Mono&display=swap'

export default function ProtoA() {
  usePageSetup('xa', 'AXON ’26 · Cortex (prototype A)', FONTS)
  const d = PROTOS.a
  return (
    <div className="xp xa">
      <header className="xp-top">
        <Link to="/versions" className="xp-mark">AXON <em>’26</em></Link>
        <nav aria-label="Prototype"><Go to="about">About</Go><Link to="/ca">Full programme</Link></nav>
      </header>

      <Stage height={560} camera={d.camera} scene={d.scene} stills={d.stills.map((p) => ({ at: p, src: stillSrc('a', p), m: stillSrc('a', p, true) }))}>
        <div className="xp-scrim" data-from="0" data-to="0.14" data-fade="0.08" aria-hidden="true" />
        <div className="xp-scrim xp-scrim--tr" data-from="0.2" data-to="0.36" aria-hidden="true" />
        <div className="xa-hero" data-from="0" data-to="0.14" data-fade="0.08" data-drift="60">
          <h1 className="xp-vh">AXON ’26</h1>
          <p className="xp-label">{HERO.edition}</p>
          <p className="xa-theme">Redefining Care.<br /><em>Medicine in the Age of Innovation.</em></p>
          <p className="xa-meta"><span>{HERO.dates}</span><span>{HERO.host}</span></p>
          <div className="xa-actions">
            <Link to="/ca" className="xp-btn">Explore Events</Link>
            <Link to="/ca" className="xp-btn xp-btn--line">Registration Information</Link>
          </div>
        </div>
        <p className="xa-cue" data-from="0" data-to="0.06" data-fade="0.05" aria-hidden="true">Scroll</p>

        <div className="xa-say xa-say--r" data-from="0.2" data-to="0.36" data-drift="80">
          <p className="xp-label">Fifteenth edition</p>
          <p className="xa-big">Fifteen years<br />of asking<br /><em>what comes next.</em></p>
        </div>

        <div className="xa-say xa-say--c" data-from="0.5" data-to="0.68" data-drift="50">
          <p className="xa-big xa-big--light">From the cortex<br /><em>to the cell.</em></p>
        </div>

        <div className="xa-say xa-say--b" data-from="0.82" data-to="1" data-fade="0.08" data-drift="30">
          <p className="xp-label">{HERO.dates} · Coimbatore</p>
          <p className="xa-mid">Three days of workshops, quizzes, research and debate at {HERO.host}.</p>
        </div>
      </Stage>

      <main id="main">
        <section className="xa-about" id="about" aria-labelledby="xa-about-h">
          <span className="xa-axon" aria-hidden="true" />
          <div className="xp-wrap xa-about-grid">
            <div>
              <p className="xp-label">About AXON</p>
              <h2 id="xa-about-h">Where medicine meets <em>what comes next.</em></h2>
            </div>
            <div className="xa-about-body">
              {ABOUT.axon.map((t) => <p key={t.slice(0, 16)}>{t}</p>)}
              <p className="xa-pull">{ABOUT.line}</p>
              <p className="xa-small">{ABOUT.psg}</p>
            </div>
            <dl className="xa-stats">{ABOUT.stats.map((s) => <div key={s.l}><dt>{s.n}</dt><dd>{s.l}</dd></div>)}</dl>
          </div>
        </section>
        <footer className="xp-foot">
          <p>Prototype A of three. 3D landscape, neurons and lettering made for this site. Bodoni Moda (SIL OFL).</p>
          <p><Link to="/xb">Prototype B</Link> · <Link to="/xc">Prototype C</Link> · <Link to="/versions">All versions</Link></p>
        </footer>
      </main>
    </div>
  )
}
