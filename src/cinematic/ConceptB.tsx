// Concept B — The White Exhibition. A daylit gallery: porcelain anatomy, plaster arches,
// moving window light. Each section is hung like a room, with a wall label beside the work.
import { CONFERENCE, ORATORY, QUIZZES, SCIENTIFIC, SHERLOCKED, MERAKI } from '../data/axon'
import { Jump, Live, useFonts, usePage } from './kit'
import { SCENES, still } from './scenes'
import { TopNav, Foot } from './Frame'
import {
  ABOUT, CommitteeWall, ContactList, Entry, EVENT_INDEX, FacultyGrid, HERO, HospitalityInfo, merakiRules, RegistrationInfo, Schedule, WorkshopLedger,
} from './content'
import './cinematic.css'
import './b.css'

const FONTS = 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Public+Sans:wght@400;500;600&display=swap'
const live = (k: string, cls = '') => <Live still={still(k)} className={cls} camera={{ fov: SCENES[k].fov, position: [0, 0, 6] }}>{SCENES[k].el()}</Live>
const n2 = (i: number) => String(i + 1).padStart(2, '0')
const Room = ({ n, name }: { n: string; name: string }) => <p className="cb-room"><span>Room {n}</span>{name}</p>

export default function ConceptB() {
  usePage('b', "AXON ’26 · Redefining Care")
  useFonts(FONTS)
  return (
    <div className="cine cb">
      <TopNav />
      <section className="cb-hero" id="top" aria-labelledby="cb-title">
        <Live still={still('b-hero')} stillM={still('b-hero-m')} className="cb-hero-live" camera={{ fov: SCENES['b-hero'].fov, position: [0, 0, 6] }} eager>{SCENES['b-hero'].el()}</Live>
        <div className="cb-hero-text" data-enter>
          <p className="cb-eyebrow">{HERO.edition}</p>
          <h1 id="cb-title">AXON <em>’26</em></h1>
          <p className="cb-theme">{HERO.theme[0]} <em>{HERO.theme[1]}</em></p>
          <dl className="cb-label-card">
            <div><dt>Dates</dt><dd>{HERO.dates}</dd></div>
            <div><dt>Venue</dt><dd>{HERO.host}</dd></div>
          </dl>
          <div className="cb-actions">
            <Jump to="events" className="cx-btn">Explore Events</Jump>
            <Jump to="register" className="cx-btn cx-btn--ghost">Registration Information</Jump>
          </div>
        </div>
      </section>

      <main id="main">
        <section className="cb-sec tone-ivory" id="about" aria-labelledby="cb-about-h">
          <div className="wrap cb-about">
            <div>
              <Room n="I" name="About AXON" />
              <h2 id="cb-about-h">Medicine, <em>on view.</em></h2>
              <p className="cb-lede">{ABOUT.line}</p>
            </div>
            <div className="cb-about-body">
              {ABOUT.axon.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
              <p className="cb-small">{ABOUT.psg}</p>
              <dl className="cb-stats">{ABOUT.stats.map((s) => <div key={s.l}><dt>{s.n}</dt><dd>{s.l}</dd></div>)}</dl>
            </div>
            <figure className="cb-about-art"><img src="assets/building.jpg" alt="PSG Institute of Medical Sciences and Research at night, from the brochure cover" loading="lazy" /></figure>
          </div>
        </section>

        <section className="cb-sec tone-plaster" id="events" aria-labelledby="cb-ev-h">
          <div className="wrap">
            <Room n="II" name="The programme" />
            <h2 id="cb-ev-h">Seven rooms.</h2>
            <ol className="cb-index">
              {EVENT_INDEX.map((e, i) => (
                <li key={e.id}><Jump to={e.id}><span className="cb-in">{n2(i)}</span><span className="cb-it">{e.label}</span><span className="cb-ic">{e.count}</span></Jump></li>
              ))}
            </ol>
          </div>
        </section>

        <section className="cb-sec tone-ivory" id="workshops" aria-labelledby="cb-w-h">
          <div className="wrap">
            <div className="cb-hang">
              <div className="cb-hang-art">{live('b-workshops', 'cb-fill')}</div>
              <aside className="cb-wall-label">
                <Room n="III" name="Workshops" />
                <h2 id="cb-w-h">Seventeen <em>hands-on</em> workshops.</h2>
                <p>Fifteen specialties, from EEG to suturing to ICU monitoring, on Day 1 and Day 2. Open a workshop for its programme, seats, fees and coordinators.</p>
              </aside>
            </div>
            <WorkshopLedger />
          </div>
        </section>

        <section className="cb-sec tone-plaster" id="quiz" aria-labelledby="cb-q-h">
          <div className="wrap cb-pair">
            <figure className="cb-pair-art"><img src={still('b-quiz')} alt="" loading="lazy" /></figure>
            <div>
              <Room n="IV" name="Quizardry" />
              <h2 id="cb-q-h">Two quizzes.</h2>
              {QUIZZES.map((q) => <Entry key={q.id} e={q} />)}
            </div>
          </div>
        </section>

        <section className="cb-sec tone-night" id="sherlocked" aria-labelledby="cb-s-h">
          <div className="wrap cb-pair cb-pair--flip">
            <figure className="cb-pair-art cb-tall"><img src={still('b-sherlocked')} alt="" loading="lazy" /></figure>
            <div>
              <Room n="V" name="Clinical escape room" />
              <h2 id="cb-s-h"><em>Sherlocked</em></h2>
              <p className="cb-lede">“{SHERLOCKED.tagline}”</p>
              <Entry e={SHERLOCKED} />
            </div>
          </div>
        </section>

        <section className="cb-sec tone-ivory" id="scientific" aria-labelledby="cb-sci-h">
          <div className="wrap">
            <div className="cb-banner"><img src={still('b-scientific')} alt="" loading="lazy" /></div>
            <div className="cb-head">
              <div><Room n="VI" name="Scientific events" /><h2 id="cb-sci-h">Research, <em>presented.</em></h2></div>
              <p>Paper, proposal, case and model presentations and a surgery symposium. Abstracts were due on 1 May 2026; only finalists need a delegate pass.</p>
            </div>
            <div className="cb-grid2">{SCIENTIFIC.map((e, i) => <Entry key={e.id} e={e} n={n2(i)} />)}</div>
          </div>
        </section>

        <section className="cb-sec tone-plaster" id="conference" aria-labelledby="cb-c-h">
          <div className="wrap">
            <Room n="VII" name="Conference · Main Auditorium" />
            <h2 id="cb-c-h">The auditorium.</h2>
            <div className="cb-grid3">{CONFERENCE.map((e) => <Entry key={e.id} e={e} />)}</div>
          </div>
        </section>

        <section className="cb-sec tone-ivory" id="oratory" aria-labelledby="cb-o-h">
          <div className="wrap cb-pair">
            <figure className="cb-pair-art cb-tall"><img src={still('b-oratory')} alt="" loading="lazy" /></figure>
            <div>
              <Room n="VIII" name="Oratory" />
              <h2 id="cb-o-h">Argue. Assert. <em>Ascend.</em></h2>
              {ORATORY.map((e) => <Entry key={e.id} e={e} />)}
            </div>
          </div>
        </section>

        <section className="cb-sec tone-sage" id="meraki" aria-labelledby="cb-m-h">
          <div className="wrap">
            <div className="cb-head">
              <div><Room n="IX" name="Arts" /><h2 id="cb-m-h"><em>Meraki</em></h2></div>
              <p>Seven online art and writing events, in English and Tamil. No delegate pass needed; submissions closed on 8 May 2026. Judge’s Choice Rs 1,000 and People’s Choice Rs 500 in each.</p>
            </div>
            <ul className="cb-salon" aria-hidden="true">
              {[52, 53, 54, 55, 56, 57, 58].map((p) => <li key={p}><img src={`assets/cine/pages/p${p}.webp`} alt="" loading="lazy" /></li>)}
            </ul>
            <ul className="cb-mer-list">
              {MERAKI.map((e) => (
                <li key={e.id}>
                  <h3>{e.tamil ? <span lang="ta">{e.tamil}</span> : e.name}</h3>
                  <p className="cx-kind">{e.kind} · Rs {e.fee?.flat}</p>
                  <p className="cx-tag" lang={e.tamil ? 'ta' : undefined}>{e.tagline}</p>
                </li>
              ))}
            </ul>
            <details className="cb-rules"><summary>Meraki rules</summary><ul>{merakiRules.map((r) => <li key={r}>{r}</li>)}</ul></details>
          </div>
        </section>

        <section className="cb-sec tone-ivory" id="schedule" aria-labelledby="cb-sc-h">
          <div className="wrap">
            <Room n="X" name="Schedule" />
            <h2 id="cb-sc-h">Three days, hour by hour.</h2>
            <Schedule />
          </div>
        </section>

        <section className="cb-sec tone-plaster" id="people" aria-labelledby="cb-p-h">
          <div className="wrap">
            <Room n="XI" name="Faculty organisers and advisors" />
            <h2 id="cb-p-h">The people behind it.</h2>
            <FacultyGrid />
            <h2 className="cb-sub">Organising committee</h2>
            <CommitteeWall />
          </div>
        </section>

        <section className="cb-sec tone-ivory" id="hospitality" aria-labelledby="cb-h-h">
          <div className="wrap cb-pair">
            <figure className="cb-pair-art cb-print"><img src="assets/covers/hospitality.jpg" alt="Hospitality page from the AXON ’26 brochure" loading="lazy" /></figure>
            <div>
              <Room n="XII" name="Hospitality at PSGIMS&R" />
              <h2 id="cb-h-h">Stay, eat, <em>arrive.</em></h2>
              <HospitalityInfo />
            </div>
          </div>
        </section>

        <section className="cb-sec tone-night" id="register" aria-labelledby="cb-r-h">
          <div className="wrap cb-reg">
            <div>
              <Room n="XIII" name="Registration" />
              <h2 id="cb-r-h">Registration and contacts.</h2>
              <RegistrationInfo />
            </div>
            <div>
              <h2 className="cb-sub">Contacts</h2>
              <ContactList />
            </div>
          </div>
        </section>
      </main>
      <Foot />
    </div>
  )
}
