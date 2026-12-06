// Concept C — The Living Brochure. The brochure's own pages, printed and pinned: each section
// takes its colour from its brochure chapter and shows that chapter's artwork as paper prints.
import type { CSSProperties } from 'react'
import { CONFERENCE, ORATORY, QUIZZES, SCIENTIFIC, SHERLOCKED, MERAKI } from '../data/axon'
import { Jump, Live, useFonts, usePage } from './kit'
import { SCENES, still } from './scenes'
import { TopNav, Foot } from './Frame'
import {
  ABOUT, CommitteeWall, ContactList, Entry, EVENT_INDEX, FacultyGrid, HERO, HospitalityInfo, merakiRules, RegistrationInfo, Schedule, WorkshopLedger,
} from './content'
import './cinematic.css'
import './c.css'

const FONTS = 'https://fonts.googleapis.com/css2?family=Gloock&family=Familjen+Grotesk:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap'
const P = (n: number) => `assets/cine/pages/p${String(n).padStart(2, '0')}.webp`
const n2 = (i: number) => String(i + 1).padStart(2, '0')
// A fixed, gentle scatter so the prints look pinned by hand, the same on every visit.
const TILT = [-2.4, 1.6, -0.8, 2.2, -1.8, 0.9, -2.8, 1.2, -1.1, 2.6, -0.6, 1.9, -2.1, 0.7, -1.5, 2.3, -0.9]
const Prints = ({ pages, className = '' }: { pages: number[]; className?: string }) => (
  <ul className={`cc-prints ${className}`} aria-hidden="true">
    {pages.map((p, i) => <li key={p} style={{ '--r': `${TILT[i % TILT.length]}deg` } as CSSProperties}><img src={P(p)} alt="" loading="lazy" /></li>)}
  </ul>
)
const Chapter = ({ n, name }: { n: string; name: string }) => <p className="cc-chap"><span>{n}</span>{name}</p>

export default function ConceptC() {
  usePage('c', "AXON ’26 · Redefining Care")
  useFonts(FONTS)
  return (
    <div className="cine cc">
      <TopNav />
      <section className="cc-hero" id="top" aria-labelledby="cc-title">
        <Live still={still('c-hero')} stillM={still('c-hero-m')} className="cc-hero-live" camera={{ fov: SCENES['c-hero'].fov, position: [0, 0, 6] }} eager>{SCENES['c-hero'].el()}</Live>
        <div className="cc-hero-text" data-enter>
          <p className="cc-eyebrow">{HERO.edition}</p>
          <h1 id="cc-title">AXON<span>’26</span></h1>
          <p className="cc-theme">{HERO.theme[0]}<br />{HERO.theme[1]}</p>
          <p className="cc-when"><span>{HERO.dates}</span><span>{HERO.host}</span></p>
          <div className="cc-actions">
            <Jump to="events" className="cx-btn">Explore Events</Jump>
            <Jump to="register" className="cx-btn cx-btn--ghost">Registration Information</Jump>
          </div>
        </div>
      </section>

      <main id="main">
        <section className="cc-sec tone-paper" id="about" aria-labelledby="cc-about-h">
          <div className="wrap cc-about">
            <div className="cc-about-text">
              <Chapter n="01" name="About AXON" />
              <h2 id="cc-about-h">The fifteenth edition.</h2>
              {ABOUT.axon.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
              <p className="cc-pull">{ABOUT.line}</p>
              <p className="cc-small">{ABOUT.psg}</p>
            </div>
            <Prints pages={[1, 2]} className="cc-prints--pair" />
            <dl className="cc-stats">{ABOUT.stats.map((s) => <div key={s.l}><dt>{s.n}</dt><dd>{s.l}</dd></div>)}</dl>
          </div>
        </section>

        <section className="cc-sec tone-navy" id="events" aria-labelledby="cc-ev-h">
          <div className="wrap">
            <Chapter n="02" name="Contents" />
            <h2 id="cc-ev-h">What’s inside.</h2>
            <ol className="cc-toc">
              {EVENT_INDEX.map((e, i) => (
                <li key={e.id}><Jump to={e.id}><span className="cc-tn">{n2(i)}</span><span className="cc-tt">{e.label}</span><span className="cc-td" aria-hidden="true" /><span className="cc-tc">{e.count}</span></Jump></li>
              ))}
            </ol>
          </div>
        </section>

        <section className="cc-sec tone-black" id="workshops" aria-labelledby="cc-w-h">
          <div className="wrap">
            <div className="cc-head">
              <div><Chapter n="03" name="Workshops" /><h2 id="cc-w-h">Seventeen workshops.</h2></div>
              <p>Fifteen specialties, from EEG to suturing to ICU monitoring, on Day 1 and Day 2. Every poster below is a workshop; open one in the list for its programme, seats, fees and coordinators.</p>
            </div>
            <Prints pages={[14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]} className="cc-prints--wall" />
            <WorkshopLedger />
          </div>
        </section>

        <section className="cc-sec tone-green" id="quiz" aria-labelledby="cc-q-h">
          <div className="wrap cc-split">
            <Prints pages={[31, 32, 35]} className="cc-prints--stack" />
            <div>
              <Chapter n="04" name="Quizardry" />
              <h2 id="cc-q-h">Two quizzes.</h2>
              {QUIZZES.map((q) => <Entry key={q.id} e={q} />)}
            </div>
          </div>
        </section>

        <section className="cc-sec tone-black" id="sherlocked" aria-labelledby="cc-s-h">
          <div className="wrap cc-split cc-split--flip">
            <Prints pages={[33, 34]} className="cc-prints--stack" />
            <div>
              <Chapter n="05" name="Clinical escape room" />
              <h2 id="cc-s-h">Sherlocked</h2>
              <p className="cc-pull">“{SHERLOCKED.tagline}”</p>
              <Entry e={SHERLOCKED} />
            </div>
          </div>
        </section>

        <section className="cc-sec tone-cream" id="scientific" aria-labelledby="cc-sci-h">
          <div className="wrap">
            <div className="cc-head">
              <div><Chapter n="06" name="Scientific events" /><h2 id="cc-sci-h">Research, presented.</h2></div>
              <p>Paper, proposal, case and model presentations and a surgery symposium. Abstracts were due on 1 May 2026; only finalists need a delegate pass.</p>
            </div>
            <Prints pages={[40, 41, 42, 43, 44, 45, 46]} className="cc-prints--row" />
            <div className="cc-grid2">{SCIENTIFIC.map((e, i) => <Entry key={e.id} e={e} n={n2(i)} />)}</div>
          </div>
        </section>

        <section className="cc-sec tone-sand" id="conference" aria-labelledby="cc-c-h">
          <div className="wrap">
            <div className="cc-head">
              <div><Chapter n="07" name="Conference · Main Auditorium" /><h2 id="cc-c-h">Conference events.</h2></div>
              <Prints pages={[36, 37, 38, 39]} className="cc-prints--row cc-prints--small" />
            </div>
            <div className="cc-grid3">{CONFERENCE.map((e) => <Entry key={e.id} e={e} />)}</div>
          </div>
        </section>

        <section className="cc-sec tone-blue" id="oratory" aria-labelledby="cc-o-h">
          <div className="wrap cc-split">
            <Prints pages={[47, 48, 49]} className="cc-prints--stack" />
            <div>
              <Chapter n="08" name="Oratory" />
              <h2 id="cc-o-h">Oratory events.</h2>
              {ORATORY.map((e) => <Entry key={e.id} e={e} />)}
            </div>
          </div>
        </section>

        <section className="cc-sec cc-mer tone-yellow" id="meraki" aria-labelledby="cc-m-h">
          <div className="cc-mer-art"><Live still={still('c-meraki')} className="cc-fill" camera={{ fov: SCENES['c-meraki'].fov, position: [0, 0, 6] }}>{SCENES['c-meraki'].el()}</Live></div>
          <div className="wrap">
            <div className="cc-head">
              <div><Chapter n="09" name="Arts" /><h2 id="cc-m-h">Meraki</h2></div>
              <p>Seven online art and writing events, in English and Tamil. No delegate pass needed; submissions closed on 8 May 2026. Judge’s Choice Rs 1,000 and People’s Choice Rs 500 in each.</p>
            </div>
            <ul className="cc-mer-list">
              {MERAKI.map((e) => (
                <li key={e.id}>
                  <h3>{e.tamil ? <span lang="ta">{e.tamil}</span> : e.name}</h3>
                  <p className="cx-kind">{e.kind} · Rs {e.fee?.flat}</p>
                  <p className="cx-tag" lang={e.tamil ? 'ta' : undefined}>{e.tagline}</p>
                </li>
              ))}
            </ul>
            <details className="cc-rules"><summary>Meraki rules</summary><ul>{merakiRules.map((r) => <li key={r}>{r}</li>)}</ul></details>
          </div>
        </section>

        <section className="cc-sec tone-paper" id="schedule" aria-labelledby="cc-sc-h">
          <div className="wrap">
            <Chapter n="10" name="Schedule" />
            <h2 id="cc-sc-h">Three days, hour by hour.</h2>
            <Schedule />
          </div>
        </section>

        <section className="cc-sec tone-navy" id="people" aria-labelledby="cc-p-h">
          <div className="wrap">
            <Chapter n="11" name="Faculty organisers and advisors" />
            <h2 id="cc-p-h">The people behind it.</h2>
            <FacultyGrid />
            <h2 className="cc-sub">Organising committee</h2>
            <CommitteeWall />
          </div>
        </section>

        <section className="cc-sec tone-rose" id="hospitality" aria-labelledby="cc-h-h">
          <div className="wrap cc-split">
            <Prints pages={[60, 61, 63]} className="cc-prints--stack" />
            <div>
              <Chapter n="12" name="Hospitality at PSGIMS&R" />
              <h2 id="cc-h-h">Stay, eat, arrive.</h2>
              <HospitalityInfo />
            </div>
          </div>
        </section>

        <section className="cc-sec tone-navy" id="register" aria-labelledby="cc-r-h">
          <div className="wrap cc-reg">
            <div>
              <Chapter n="13" name="Registration" />
              <h2 id="cc-r-h">Registration and contacts.</h2>
              <RegistrationInfo />
            </div>
            <div>
              <h2 className="cc-sub">Contacts</h2>
              <ContactList />
            </div>
          </div>
        </section>
      </main>
      <Foot />
    </div>
  )
}
