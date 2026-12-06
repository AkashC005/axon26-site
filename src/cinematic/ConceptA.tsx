// Concept A — Bronze & Anatomy. A dark, sculptural exhibition: bronze under raking light,
// light running through anatomy, ivory editorial pages between the dark rooms.
import { CONFERENCE, ORATORY, QUIZZES, SCIENTIFIC, SHERLOCKED, MERAKI } from '../data/axon'
import { Jump, Live, useFonts, usePage } from './kit'
import { SCENES, still } from './scenes'
import { TopNav, Foot } from './Frame'
import {
  ABOUT, CommitteeWall, ContactList, Entry, EVENT_INDEX, FacultyGrid, HERO, HospitalityInfo, merakiRules, RegistrationInfo, Schedule, WorkshopLedger,
} from './content'
import './cinematic.css'
import './a.css'

const FONTS = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400&family=Hanken+Grotesk:wght@400;500;600&display=swap'
const live = (k: string, cls = '') => <Live still={still(k)} className={cls} camera={{ fov: SCENES[k].fov, position: [0, 0, 6] }}>{SCENES[k].el()}</Live>
const n2 = (i: number) => String(i + 1).padStart(2, '0')

export default function ConceptA() {
  usePage('a', "AXON ’26 · Redefining Care")
  useFonts(FONTS)
  return (
    <div className="cine ca">
      <TopNav />
      <section className="ca-hero" id="top" aria-labelledby="ca-title">
        <Live still={still('a-hero')} stillM={still('a-hero-m')} className="ca-hero-live" camera={{ fov: SCENES['a-hero'].fov, position: [0, 0, 6] }} eager>{SCENES['a-hero'].el()}</Live>
        <div className="ca-hero-text" data-enter>
          <p className="ca-eyebrow">{HERO.edition}</p>
          <h1 id="ca-title">AXON <span>’26</span></h1>
          <p className="ca-theme">{HERO.theme[0]}<br /><em>{HERO.theme[1]}</em></p>
          <p className="ca-when"><span>{HERO.dates}</span><span>{HERO.host}</span></p>
          <div className="ca-actions">
            <Jump to="events" className="cx-btn">Explore Events</Jump>
            <Jump to="register" className="cx-btn cx-btn--ghost">Registration Information</Jump>
          </div>
        </div>
      </section>

      <main id="main">
        <section className="ca-sec ca-about tone-ivory" id="about" aria-labelledby="ca-about-h">
          <div className="wrap ca-about-grid">
            <div className="ca-about-text">
              <p className="ca-label">About AXON</p>
              <h2 id="ca-about-h">Where medicine meets <em>what comes next.</em></h2>
              {ABOUT.axon.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
              <p className="ca-pull">{ABOUT.line}</p>
              <p className="ca-small">{ABOUT.psg}</p>
            </div>
            <figure className="ca-about-art">
              <img className="ca-about-building" src="assets/building-sm.jpg" alt="PSG Institute of Medical Sciences and Research at night, from the brochure cover" loading="lazy" />
              <img className="ca-about-medal" src="assets/medallion.png" alt="" loading="lazy" />
            </figure>
            <dl className="ca-stats">{ABOUT.stats.map((s) => <div key={s.l}><dt>{s.n}</dt><dd>{s.l}</dd></div>)}</dl>
          </div>
        </section>

        <section className="ca-sec ca-index tone-ink" id="events" aria-labelledby="ca-ev-h">
          <div className="wrap">
            <p className="ca-label">The programme</p>
            <h2 id="ca-ev-h">Seven ways in.</h2>
            <ol className="ca-index-list">
              {EVENT_INDEX.map((e, i) => (
                <li key={e.id}><Jump to={e.id}><span className="ca-in">{n2(i)}</span><span className="ca-it">{e.label}</span><span className="ca-ic">{e.count} {e.count === '1' ? 'event' : 'events'}</span></Jump></li>
              ))}
            </ol>
          </div>
        </section>

        <section className="ca-sec ca-work tone-ink" id="workshops" aria-labelledby="ca-w-h">
          <div className="ca-work-art">{live('a-workshops', 'ca-frame-wide')}</div>
          <div className="wrap">
            <div className="ca-head-split">
              <h2 id="ca-w-h">Workshops</h2>
              <p>Seventeen hands-on workshops across fifteen specialties, from EEG to suturing to ICU monitoring. Day 1 and Day 2. Open a workshop for its programme, seats, fees and coordinators.</p>
            </div>
            <WorkshopLedger />
          </div>
        </section>

        <section className="ca-sec ca-quiz tone-coal" id="quiz" aria-labelledby="ca-q-h">
          <div className="wrap ca-split">
            <div className="ca-split-art">{live('a-quiz', 'ca-frame-land')}</div>
            <div className="ca-split-text">
              <p className="ca-label">Quizardry</p>
              <h2 id="ca-q-h">Two quizzes. <em>One buzzer.</em></h2>
              {QUIZZES.map((q) => <Entry key={q.id} e={q} />)}
            </div>
          </div>
        </section>

        <section className="ca-sec ca-sher tone-black" id="sherlocked" aria-labelledby="ca-s-h">
          <div className="wrap ca-sher-grid">
            <div className="ca-sher-text">
              <p className="ca-label">Clinical escape room</p>
              <h2 id="ca-s-h">Sherlocked</h2>
              <p className="ca-quote">“{SHERLOCKED.tagline}”</p>
              <Entry e={SHERLOCKED} />
            </div>
            <figure className="ca-sher-art"><img src={still('a-sherlocked')} alt="" loading="lazy" /></figure>
          </div>
        </section>

        <section className="ca-sec ca-sci tone-cream" id="scientific" aria-labelledby="ca-sci-h">
          <div className="wrap">
            <div className="ca-sci-head">
              <div>
                <p className="ca-label">Scientific events</p>
                <h2 id="ca-sci-h">Research, <em>presented.</em></h2>
                <p>Paper, proposal, case and model presentations and a surgery symposium. Abstracts were due on 1 May 2026; only finalists need a delegate pass.</p>
              </div>
              <figure><img src={still('a-scientific')} alt="" loading="lazy" /></figure>
            </div>
            <div className="ca-entries">{SCIENTIFIC.map((e, i) => <Entry key={e.id} e={e} n={n2(i)} />)}</div>
          </div>
        </section>

        <section className="ca-sec ca-conf tone-ink" id="conference" aria-labelledby="ca-c-h">
          <div className="wrap">
            <p className="ca-label">Conference · Main Auditorium</p>
            <h2 id="ca-c-h">The auditorium.</h2>
            <div className="ca-three">{CONFERENCE.map((e) => <Entry key={e.id} e={e} />)}</div>
          </div>
        </section>

        <section className="ca-sec ca-ora tone-ivory" id="oratory" aria-labelledby="ca-o-h">
          <div className="wrap ca-ora-grid">
            <figure className="ca-ora-art"><img src={still('a-oratory')} alt="" loading="lazy" /></figure>
            <div>
              <p className="ca-label">Oratory</p>
              <h2 id="ca-o-h">Argue. Assert. <em>Ascend.</em></h2>
              {ORATORY.map((e) => <Entry key={e.id} e={e} />)}
            </div>
          </div>
        </section>

        <section className="ca-sec ca-mer tone-teal" id="meraki" aria-labelledby="ca-m-h">
          <div className="wrap">
            <div className="ca-head-split">
              <h2 id="ca-m-h">Meraki</h2>
              <p>Seven online art and writing events, in English and Tamil. No delegate pass needed; submissions closed on 8 May 2026. Judge’s Choice Rs 1,000 and People’s Choice Rs 500 in each.</p>
            </div>
            <ul className="ca-mer-art" aria-hidden="true">
              {[52, 53, 54, 55, 56, 57, 58].map((p) => <li key={p}><img src={`assets/cine/pages/p${p}.webp`} alt="" loading="lazy" /></li>)}
            </ul>
            <ul className="ca-mer-list">
              {MERAKI.map((e) => (
                <li key={e.id}>
                  <h3>{e.tamil ? <span lang="ta">{e.tamil}</span> : e.name}</h3>
                  <p className="cx-kind">{e.kind} · Rs {e.fee?.flat}</p>
                  <p className="cx-tag" lang={e.tamil ? 'ta' : undefined}>{e.tagline}</p>
                </li>
              ))}
            </ul>
            <details className="ca-mer-rules"><summary>Meraki rules</summary><ul>{merakiRules.map((r) => <li key={r}>{r}</li>)}</ul></details>
          </div>
        </section>

        <section className="ca-sec ca-sched tone-ivory" id="schedule" aria-labelledby="ca-sc-h">
          <div className="wrap">
            <p className="ca-label">Schedule</p>
            <h2 id="ca-sc-h">Three days, hour by hour.</h2>
            <Schedule />
          </div>
        </section>

        <section className="ca-sec ca-people tone-coal" id="people" aria-labelledby="ca-p-h">
          <div className="wrap">
            <p className="ca-label">Faculty organisers and advisors</p>
            <h2 id="ca-p-h">The people behind it.</h2>
            <FacultyGrid />
            <h2 className="ca-sub">Organising committee</h2>
            <CommitteeWall />
          </div>
        </section>

        <section className="ca-sec ca-hosp tone-cream" id="hospitality" aria-labelledby="ca-h-h">
          <div className="wrap ca-hosp-grid">
            <figure className="ca-hosp-art"><img src="assets/covers/hospitality.jpg" alt="Hospitality page from the AXON ’26 brochure" loading="lazy" /></figure>
            <div>
              <p className="ca-label">Hospitality at PSGIMS&R</p>
              <h2 id="ca-h-h">Stay, eat, <em>arrive.</em></h2>
              <HospitalityInfo />
            </div>
          </div>
        </section>

        <section className="ca-sec ca-reg tone-ink" id="register" aria-labelledby="ca-r-h">
          <div className="wrap ca-reg-grid">
            <div>
              <p className="ca-label">Registration</p>
              <h2 id="ca-r-h">Registration and contacts.</h2>
              <RegistrationInfo />
            </div>
            <div>
              <h2 className="ca-sub">Contacts</h2>
              <ContactList />
            </div>
          </div>
        </section>
      </main>
      <Foot />
    </div>
  )
}

