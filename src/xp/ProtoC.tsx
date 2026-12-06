// Prototype C — Foundry. Liquid chrome becomes a bronze emblem; the type is cast behind it.
import { Link } from 'react-router-dom'
import { ABOUT, EVENT_INDEX, HERO } from '../cinematic/content'
import { Stage, usePageSetup, Go } from './kit'
import { PROTOS, stillSrc } from './protos'
import './xp.css'

const FONTS = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,600;1,6..96,400&family=Archivo:wght@400;500;600&family=Fragment+Mono&display=swap'

export default function ProtoC() {
  usePageSetup('xc', 'AXON ’26 · Foundry (prototype C)', FONTS)
  const d = PROTOS.c
  const behind = (
    <div className="xc-cast" aria-hidden="true">
      <span className="xc-word">AXON</span>
      <span className="xc-yr">’26</span>
    </div>
  )
  return (
    <div className="xp xc">
      <header className="xp-top">
        <Link to="/versions" className="xp-mark">AXON <em>’26</em></Link>
        <nav aria-label="Prototype"><Go to="cast">Programme</Go><Link to="/ca">Full site</Link></nav>
      </header>

      <Stage height={520} alpha behind={behind} camera={d.camera} scene={d.scene} stills={d.stills.map((p) => ({ at: p, src: stillSrc('c', p), m: stillSrc('c', p, true) }))}>
        <div className="xc-hero" data-from="0" data-to="0.12" data-fade="0.07" data-drift="40">
          <h1 className="xp-vh">AXON ’26</h1>
          <p className="xc-col"><span className="xp-label">{HERO.edition}</span><span>{HERO.dates}</span><span>{HERO.host}</span></p>
          <p className="xc-theme">Redefining Care. <em>Medicine in the Age of Innovation.</em></p>
          <div className="xc-actions">
            <Link to="/ca" className="xp-btn">Explore Events</Link>
            <Link to="/ca" className="xp-btn xp-btn--line">Registration Information</Link>
          </div>
        </div>

        <div className="xc-say xc-say--t" data-from="0.18" data-to="0.36" data-drift="50">
          <p className="xp-label">Melt</p>
          <p className="xc-big">Every edition starts<br /><em>as something liquid.</em></p>
        </div>
        <div className="xc-say xc-say--b" data-from="0.5" data-to="0.72" data-drift="40">
          <p className="xp-label">Cast</p>
          <p className="xc-big">Fifteen years,<br /><em>set in bronze.</em></p>
        </div>
        <div className="xc-say xc-say--c" data-from="0.86" data-to="1" data-fade="0.06" data-drift="20">
          <p className="xc-big">Now, the work.</p>
        </div>
      </Stage>

      <main id="main">
        <section className="xc-next" id="cast" aria-labelledby="xc-h">
          <div className="xp-wrap">
            <p className="xp-label">The programme · {HERO.dates}</p>
            <h2 id="xc-h">Seven disciplines, <em>one casting.</em></h2>
            <ol className="xc-list">
              {EVENT_INDEX.map((e) => (
                <li key={e.id}><Link to="/ca"><span className="xc-n">{e.count}</span><span className="xc-t">{e.label}</span></Link></li>
              ))}
            </ol>
            <div className="xc-about">
              <p className="xc-pull">{ABOUT.line}</p>
              <p>{ABOUT.psg}</p>
            </div>
          </div>
        </section>
        <footer className="xp-foot">
          <p>Prototype C of three. Chrome, bronze fragments and lettering made for this site; instruments from Poly Haven (CC0); emblem from the AXON ’26 brochure.</p>
          <p><Link to="/xa">Prototype A</Link> · <Link to="/xb">Prototype B</Link> · <Link to="/versions">All versions</Link></p>
        </footer>
      </main>
    </div>
  )
}
