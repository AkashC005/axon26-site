// Prototype B — Paper City. The institute rises from the brochure; day turns to night.
import { Link } from 'react-router-dom'
import { ABOUT, EVENT_INDEX, HERO } from '../cinematic/content'
import { Stage, usePageSetup, Go } from './kit'
import { PROTOS, stillSrc } from './protos'
import './xp.css'

const FONTS = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;1,6..96,400&family=Instrument+Sans:wght@400;500;600&family=Fragment+Mono&display=swap'

export default function ProtoB() {
  usePageSetup('xb', 'AXON ’26 · Paper City (prototype B)', FONTS)
  const d = PROTOS.b
  return (
    <div className="xp xb">
      <header className="xp-top">
        <Link to="/versions" className="xp-mark">AXON <em>’26</em></Link>
        <nav aria-label="Prototype"><Go to="inside">Programme</Go><Link to="/ca">Full site</Link></nav>
      </header>

      <Stage height={540} camera={d.camera} scene={d.scene} stills={d.stills.map((p) => ({ at: p, src: stillSrc('b', p), m: stillSrc('b', p, true) }))}>
        <div className="xp-scrim" data-from="0" data-to="0.14" data-fade="0.08" aria-hidden="true" />
        <div className="xp-scrim xp-scrim--tl" data-from="0.22" data-to="0.4" aria-hidden="true" />
        <div className="xb-hero" data-from="0" data-to="0.14" data-fade="0.08" data-drift="50">
          <h1 className="xp-vh">AXON ’26</h1>
          <p className="xp-label">{HERO.edition}</p>
          <p className="xb-theme">Redefining Care. <em>Medicine in the Age of Innovation.</em></p>
          <p className="xb-meta"><span>{HERO.dates}</span><span>{HERO.host}</span></p>
          <div className="xb-actions">
            <Link to="/ca" className="xp-btn">Explore Events</Link>
            <Link to="/ca" className="xp-btn xp-btn--line">Registration Information</Link>
          </div>
        </div>

        <div className="xb-say xb-say--l" data-from="0.22" data-to="0.4" data-drift="60">
          <p className="xp-label">The cover, built</p>
          <p className="xb-big">The building<br />on the cover<br /><em>stands up.</em></p>
        </div>
        <div className="xb-say xb-say--r" data-from="0.5" data-to="0.7" data-drift="60">
          <p className="xb-big">Seventeen workshops.<br />Twenty-one events.<br /><em>Three days.</em></p>
        </div>
        <div className="xb-say xb-say--c" data-from="0.84" data-to="0.97" data-fade="0.05" data-drift="20">
          <p className="xb-big">Step inside.</p>
        </div>
      </Stage>

      <main id="main">
        <section className="xb-inside" id="inside" aria-labelledby="xb-in-h">
          <div className="xp-wrap">
            <p className="xp-label">The programme</p>
            <h2 id="xb-in-h">Seven rooms, <em>lit at once.</em></h2>
            <ol className="xb-rooms">
              {EVENT_INDEX.map((e, i) => (
                <li key={e.id}><Link to="/ca"><span className="xb-rn">{String(i + 1).padStart(2, '0')}</span><span className="xb-rt">{e.label}</span><span className="xb-rc">{e.count}</span></Link></li>
              ))}
            </ol>
            <div className="xb-about">
              <p className="xb-pull">{ABOUT.line}</p>
              <p>{ABOUT.psg}</p>
            </div>
          </div>
        </section>
        <footer className="xp-foot">
          <p>Prototype B of three. Building, lettering and lighting made for this site; desk wood, shrubs and lamps from Poly Haven (CC0); pages from the AXON ’26 brochure.</p>
          <p><Link to="/xa">Prototype A</Link> · <Link to="/xc">Prototype C</Link> · <Link to="/versions">All versions</Link></p>
        </footer>
      </main>
    </div>
  )
}
