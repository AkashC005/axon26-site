// AXON ’26 — the Cortex site. The hero is the scroll-directed descent from prototype A; the page
// below continues the dive: the programme is set as the six layers of the cerebral cortex, and the
// practical information (schedule, people, hospitality, registration) sits in the white matter.
import { useEffect, useRef, type ReactNode } from 'react'
import { CONFERENCE, ORATORY, QUIZZES, SCIENTIFIC, SHERLOCKED, MERAKI } from '../data/axon'
import { Jump, useFonts, usePage } from '../cinematic/kit'
import { TopNav, Foot } from '../cinematic/Frame'
import {
  ABOUT, CommitteeWall, ContactList, Entry, EVENT_INDEX, FacultyGrid, HERO, HospitalityInfo, merakiRules, RegistrationInfo, Schedule, WorkshopLedger,
} from '../cinematic/content'
import { Stage } from './kit'
import InviteLoader from './InviteLoader'
import { PROTOS, stillSrc } from './protos'
import '../cinematic/cinematic.css'
import './xp.css'
import './cortex.css'
import '../co/co.css'
import { World, Seq, Pane, Tracked, still, useLive } from '../co/World'
import { useBackdrop } from '../co/backdrop'
import { Emblem } from '../co/scenes/emblem'
import { Anatomy } from '../co/scenes/anatomy'
import { WORKSHOPS } from '../data/axon'
import { CRTWall } from '../co/scenes/crt'
import { CaseFile } from '../co/scenes/casefile'
import { Research } from '../co/scenes/research'
import { Auditorium } from '../co/scenes/auditorium'
import { Oratory } from '../co/scenes/globe'
import { Meraki } from '../co/scenes/meraki'
import { Calendar } from '../co/scenes/calendar'
import { Skyline } from '../co/scenes/skyline'
import { Pass } from '../co/scenes/pass'
import { Coda } from '../co/scenes/coda'
import { useCoMotion } from '../co/motion'
import { subscribe, clamp01 } from '../co/ticker'

const FONTS = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400&family=Hanken+Grotesk:wght@400;500;600&family=Fragment+Mono&display=swap'
const n2 = (i: number) => String(i + 1).padStart(2, '0')

/** A chapter opening: the layer numeral set huge, the layer's anatomical name, then the heading. */
function Layer({ n, name, label, id, children }: { n: string; name: string; label: string; id: string; children: ReactNode }) {
  return (
    <header className="co-head">
      <span className="co-num" aria-hidden="true">{n}</span>
      <p className="co-layer"><span>Layer {n}</span><span>{name}</span></p>
      <p className="co-label">{label}</p>
      <h2 id={id}>{children}</h2>
    </header>
  )
}

/** A full-bleed window back into the 3D world, with one line set over it. */
function Band({ src, children, align = 'l' }: { src: string; children?: ReactNode; align?: 'l' | 'r' | 'c' }) {
  return (
    <div className={`co-band co-band--${align}`}>
      <img src={src} alt="" loading="lazy" decoding="async" />
      {children && <p className="co-band-line">{children}</p>}
    </div>
  )
}

/** Draws the axon down the page as the reader scrolls (decorative). */
function useAxonLine(ref: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const el = ref.current!
    let raf = 0
    const set = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const d = Math.min(1, Math.max(0, (window.innerHeight * 0.62 - r.top) / r.height))
      el.style.setProperty('--d', d.toFixed(4))
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(set) }
    set(); window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [ref])
}

function ScheduleStage() {
  const box = useRef<HTMLDivElement>(null)
  const day = useRef(0)
  useEffect(() => subscribe(() => {
    const el = box.current; if (!el) return
    // the calendar turns its pages as the timetable passes; the matching day is marked
    const r = el.getBoundingClientRect(), v = clamp01((innerHeight * 0.75 - r.top) / Math.max(1, r.height)) * 2.6
    day.current = Math.min(2, v)
    const on = Math.min(2, Math.round(day.current - 0.35))
    el.querySelectorAll('.cx-day').forEach((d, i) => d.classList.toggle('is-today', i === on))
  }), [])
  return (
    <div className="co-sched" ref={box}>
      <div className="co-sched-cal"><Tracked scene={(p) => <Calendar prog={p} />} prog={day} stills={[still('calendar', 0, false)]} /></div>
      <Schedule />
    </div>
  )
}

function HospArt() {
  const live = useLive()
  return live
    ? <Pane className="co-hosp-pane" scene={(p) => <Skyline prog={p} />} />
    : <img className="co-hosp-art" src="assets/covers/hospitality.jpg" alt="Hospitality page from the AXON ’26 brochure" loading="lazy" />
}

export default function SiteCortex() {
  usePage('co', 'AXON ’26 · Redefining Care')
  useFonts(FONTS)
  const main = useRef<HTMLElement>(null), bg = useRef<HTMLDivElement>(null)
  useAxonLine(main)
  useBackdrop(main, bg)
  useCoMotion(main)
  const d = PROTOS.a
  return (
    <div className="cine co xa">
      <div ref={bg} className="co-bg" aria-hidden="true" />
      <World />
      <InviteLoader />
      <TopNav />

      <div id="top">
        <Stage height={460} camera={d.camera} scene={d.scene} stills={d.stills.map((p) => ({ at: p, src: stillSrc('a', p), m: stillSrc('a', p, true) }))}>
          <div className="xp-scrim" data-from="0" data-to="0.15" data-fade="0.08" aria-hidden="true" />
          <div className="xp-scrim xp-scrim--tr" data-from="0.22" data-to="0.42" aria-hidden="true" />
          <div className="xa-hero" data-from="0" data-to="0.15" data-fade="0.08" data-drift="60">
            <h1 className="xp-vh">AXON ’26</h1>
            <p className="xp-label">{HERO.edition}</p>
            <p className="xa-theme">{HERO.theme[0]}<br /><em>{HERO.theme[1]}</em></p>
            <p className="xa-meta"><span>{HERO.dates}</span><span>{HERO.host}, {HERO.place}</span></p>
            <div className="xa-actions">
              <Jump to="events" className="xp-btn">Explore Events</Jump>
              <Jump to="register" className="xp-btn xp-btn--line">Registration Information</Jump>
            </div>
          </div>
          <p className="xa-cue" data-from="0" data-to="0.06" data-fade="0.05" aria-hidden="true">Scroll</p>
          <div className="xa-say xa-say--r" data-from="0.22" data-to="0.42" data-drift="80">
            <p className="xp-label">Fifteenth edition</p>
            <p className="xa-big">Fifteen years<br />of asking<br /><em>what comes next.</em></p>
          </div>
          <div className="xa-say xa-say--c" data-from="0.55" data-to="0.75" data-drift="50">
            <p className="xa-big xa-big--light">From the cortex<br /><em>to the cell.</em></p>
          </div>
          <div className="xa-say xa-say--b" data-from="0.86" data-to="1" data-fade="0.06" data-drift="30">
            <p className="xp-label">Six layers down</p>
            <p className="xa-mid">The programme is laid out the way the cortex is: six layers, then the wiring underneath.</p>
          </div>
        </Stage>
      </div>

      <main id="main" ref={main} className="co-main">
        <span className="co-axon" aria-hidden="true"><i /></span>

        {/* I — About: the emblem assembles, then turns over to show the institution */}
        <section className="co-sec co-l1 tone-signal co-sec--about" data-tone="signal" id="about" aria-labelledby="co-about-h">
          <Seq height={190} className="co-seq--about" scene={(p) => <Emblem prog={p} />} stills={[still('about', 0.45), still('about', 0.9)]}>
            <div className="co-beat co-beat--l" data-from="0.1" data-to="0.62" data-keep>
              <Layer n="I" name="Molecular" label="About AXON" id="co-about-h">Where medicine meets <em>what comes next.</em></Layer>
            </div>
            <div className="co-beat co-beat--l" data-from="0.66" data-to="1" data-fade="0.05">
              <p className="co-beat-k">The host</p>
              <p className="co-beat-h">PSG Institute of Medical Sciences <em>&amp; Research</em></p>
              <p className="co-beat-p">Peelamedu, Coimbatore. Established in 1985 under the PSG &amp; Sons Charities Trust.</p>
            </div>
          </Seq>
          <div className="wrap">
            <div className="co-about">
              <div className="co-prose">
                {ABOUT.axon.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
                <p className="co-small">{ABOUT.psg}</p>
              </div>
              <p className="co-pull">{ABOUT.line}</p>
            </div>
            <dl className="co-stats">{ABOUT.stats.map((s) => <div key={s.l}><dt>{s.n}</dt><dd>{s.l}</dd></div>)}</dl>
          </div>
        </section>

        {/* II — The programme index */}
        <section className="co-sec co-l2 tone-tissue" data-tone="tissue" id="events" aria-labelledby="co-ev-h">
          <div className="wrap">
            <Layer n="II" name="External granular" label="The programme" id="co-ev-h">Seven ways <em>in.</em></Layer>
            <ol className="co-index">
              {EVENT_INDEX.map((e, i) => (
                <li key={e.id}><Jump to={e.id}><span className="co-in">{n2(i)}</span><span className="co-it">{e.label}</span><span className="co-ic">{e.count}</span></Jump></li>
              ))}
            </ol>
          </div>
        </section>

        <Band src={stillSrc('a', 0.3)} align="r">Seventeen workshops, <em>hands first.</em></Band>

        {/* III — Workshops: four acts on one stage */}
        <section className="co-sec co-l3 tone-deep co-sec--seq" data-tone="deep" id="workshops" aria-labelledby="co-w-h">
          <Seq height={380} scene={(p) => <Anatomy prog={p} />} stills={[still('workshops', 0.18), still('workshops', 0.44), still('workshops', 0.68), still('workshops', 0.95)]}>
            <div className="co-beat co-beat--l" data-from="0" data-to="0.24" data-keep>
              <Layer n="III" name="External pyramidal" label="Workshops · Day 1 and Day 2" id="co-w-h">Workshops</Layer>
              <ul className="co-beat-list"><li><b>{WORKSHOPS[0].name}</b> · Neurology · EEG</li><li>{WORKSHOPS[0].tagline}</li></ul>
            </div>
            <div className="co-beat co-beat--l" data-from="0.3" data-to="0.5">
              <p className="co-beat-k">Act II · Medicine and blood</p>
              <p className="co-beat-h">The heart, <em>assembled.</em></p>
              <ul className="co-beat-list"><li><b>{WORKSHOPS[1].name}</b> · {WORKSHOPS[1].kind.replace(' workshop', '')}</li><li><b>{WORKSHOPS[2].name}</b> · {WORKSHOPS[2].kind.replace(' workshop', '')}</li></ul>
            </div>
            <div className="co-beat co-beat--l" data-from="0.56" data-to="0.76">
              <p className="co-beat-k">Act III · Surgery</p>
              <p className="co-beat-h">Every instrument <em>in its place.</em></p>
              <ul className="co-beat-list"><li><b>{WORKSHOPS[3].name}</b> · Surgery · suturing</li><li><b>{WORKSHOPS[13].name}</b> · {WORKSHOPS[13].kind.replace(' workshop', '')}</li></ul>
            </div>
            <div className="co-beat co-beat--l" data-from="0.8" data-to="1" data-fade="0.05">
              <p className="co-beat-k">Act IV · Bone and image</p>
              <p className="co-beat-h">Layer by layer, <em>then in X-ray.</em></p>
              <ul className="co-beat-list"><li><b>{WORKSHOPS[10].name}</b> · Orthopaedics</li><li><b>{WORKSHOPS[11].name}</b> · add-on</li><li><b>{WORKSHOPS[5].name}</b> · Radiology</li></ul>
            </div>
          </Seq>
          <div className="wrap">
            <p className="co-lede">Seventeen hands-on workshops across fifteen specialties, from EEG to suturing to ICU monitoring. Open a workshop for its programme, seats, fees and coordinators.</p>
            <WorkshopLedger />
          </div>
        </section>

        {/* IV — Quizardry and Sherlocked */}
        <section className="co-sec co-l4 tone-tissue co-sec--seq" data-tone="tissue" id="quiz" aria-labelledby="co-q-h">
          <Seq height={230} scene={(p) => <CRTWall prog={p} />} stills={[still('quiz', 0.3), still('quiz', 0.85)]}>
            <div className="co-beat co-beat--l" data-from="0" data-to="0.55" data-keep>
              <Layer n="IV" name="Internal granular" label="Quizardry" id="co-q-h">Two quizzes. <em>One buzzer.</em></Layer>
            </div>
            <div className="co-beat co-beat--l" data-from="0.6" data-to="1" data-fade="0.05">
              <p className="co-beat-k">Quizardry · Day 2 and Day 3</p>
              <ul className="co-beat-list"><li><b>{QUIZZES[0].name}</b> · {QUIZZES[0].kind} · {QUIZZES[0].prize}</li><li><b>{QUIZZES[1].name}</b> · {QUIZZES[1].kind} · {QUIZZES[1].prize}</li></ul>
            </div>
          </Seq>
          <div className="wrap">
            <div className="co-two">{QUIZZES.map((q) => <Entry key={q.id} e={q} />)}</div>
          </div>
        </section>
        <section className="co-sec co-sher tone-black co-sec--seq" data-tone="black" id="sherlocked" aria-labelledby="co-s-h">
          <Seq height={260} scene={(p) => <CaseFile prog={p} />} stills={[still('sherlocked', 0.3), still('sherlocked', 0.8)]}>
            <div className="co-beat co-beat--l" data-from="0" data-to="0.45" data-keep>
              <p className="co-label">Clinical escape room</p>
              <h2 id="co-s-h" className="co-mega">Sherlocked</h2>
            </div>
            <div className="co-beat co-beat--l" data-from="0.5" data-to="1" data-fade="0.05">
              <p className="co-beat-h"><em>{SHERLOCKED.tagline}</em></p>
              <ul className="co-beat-list"><li>{SHERLOCKED.team}</li><li>Saturday 23 May · 8 am to 1 pm · {SHERLOCKED.prize}</li></ul>
            </div>
          </Seq>
          <div className="wrap co-sher-in">
            <Entry e={SHERLOCKED} />
          </div>
        </section>

        {/* V — Scientific and conference */}
        <section className="co-sec co-l5 tone-deep co-sec--seq" data-tone="deep" id="scientific" aria-labelledby="co-sci-h">
          <Seq height={280} scene={(p) => <Research prog={p} />} stills={[still('scientific', 0.2), still('scientific', 0.45), still('scientific', 0.9)]}>
            <div className="co-beat co-beat--l" data-from="0" data-to="0.3" data-keep>
              <Layer n="V" name="Internal pyramidal" label="Scientific events" id="co-sci-h">Research, <em>presented.</em></Layer>
            </div>
            <div className="co-beat co-beat--l" data-from="0.32" data-to="0.62">
              <p className="co-beat-k">Papers, proposals, cases</p>
              <ul className="co-beat-list">{SCIENTIFIC.slice(0, 3).map((e) => <li key={e.id}><b>{e.name}</b> · {e.kind}</li>)}</ul>
            </div>
            <div className="co-beat co-beat--l" data-from="0.66" data-to="1" data-fade="0.05">
              <p className="co-beat-k">Models and surgery</p>
              <ul className="co-beat-list">{SCIENTIFIC.slice(3).map((e) => <li key={e.id}><b>{e.name}</b> · {e.kind}</li>)}</ul>
            </div>
          </Seq>
          <div className="wrap">
            <p className="co-lede">Paper, proposal, case and model presentations and a surgery symposium. Abstracts were due on 1 May 2026; only finalists need a delegate pass.</p>
            <div className="co-entries">{SCIENTIFIC.map((e, i) => <Entry key={e.id} e={e} n={n2(i)} />)}</div>
          </div>
        </section>
        <section className="co-sec co-conf tone-deep co-sec--seq" data-tone="deep" id="conference" aria-labelledby="co-c-h">
          <Seq height={240} scene={(p) => <Auditorium prog={p} />} stills={[still('conference', 0.4), still('conference', 0.9)]}>
            <div className="co-beat co-beat--l" data-from="0" data-to="0.55" data-keep>
              <p className="co-label">Conference · Main Auditorium</p>
              <h2 id="co-c-h" className="co-h2s">The auditorium.</h2>
            </div>
            <div className="co-beat co-beat--l" data-from="0.6" data-to="1" data-fade="0.05">
              <ul className="co-beat-list">{CONFERENCE.map((e) => <li key={e.id}><b>{e.name}</b> · {e.kind}</li>)}</ul>
            </div>
          </Seq>
          <div className="wrap">
            <div className="co-three">{CONFERENCE.map((e) => <Entry key={e.id} e={e} />)}</div>
          </div>
        </section>

        <Band src={stillSrc('a', 0.62)} align="c">Argue. Assert. <em>Ascend.</em></Band>

        {/* VI — Oratory and Meraki */}
        <section className="co-sec co-l6 tone-tissue co-sec--seq" data-tone="tissue" id="oratory" aria-labelledby="co-o-h">
          <Seq height={240} scene={(p) => <Oratory prog={p} />} stills={[still('oratory', 0.35), still('oratory', 0.9)]}>
            <div className="co-beat co-beat--l" data-from="0" data-to="0.55" data-keep>
              <Layer n="VI" name="Multiform" label="Oratory" id="co-o-h">Say it <em>out loud.</em></Layer>
            </div>
            <div className="co-beat co-beat--b" data-from="0.6" data-to="1" data-fade="0.05">
              <ul className="co-beat-list">{ORATORY.map((e) => <li key={e.id}><b>{e.name}</b> · {e.kind} · {e.prize}</li>)}</ul>
            </div>
          </Seq>
          <div className="wrap">
            <div className="co-two">{ORATORY.map((e) => <Entry key={e.id} e={e} />)}</div>
          </div>
        </section>
        <section className="co-sec co-mer tone-signal co-sec--seq" data-tone="signal" id="meraki" aria-labelledby="co-m-h">
          <Seq height={300} scene={(p) => <Meraki prog={p} />} stills={[still('meraki', 0.12), still('meraki', 0.4), still('meraki', 0.62), still('meraki', 0.92)]}>
            <div className="co-beat co-beat--l" data-from="0" data-to="0.5" data-keep>
              <p className="co-label">Meraki · online art and writing</p>
              <h2 id="co-m-h" className="co-mega">Meraki</h2>
            </div>
            <div className="co-beat co-beat--b" data-from="0.55" data-to="1" data-fade="0.05">
              <p className="co-beat-k">Seven online events · English and Tamil</p>
            </div>
          </Seq>
          <div className="wrap">
            <p className="co-lede">Seven online events, in English and Tamil. No delegate pass needed; submissions closed on 8 May 2026. Judge’s Choice Rs 1,000 and People’s Choice Rs 500 in each.</p>
            <ul className="co-mer-art" aria-hidden="true">
              {[52, 53, 54, 55, 56, 57, 58].map((p) => <li key={p}><img src={`assets/cine/pages/p${p}.webp`} alt="" loading="lazy" /></li>)}
            </ul>
            <ul className="co-mer-list">
              {MERAKI.map((e) => (
                <li key={e.id}>
                  <h3>{e.tamil ? <span lang="ta">{e.tamil}</span> : e.name}</h3>
                  <p className="cx-kind">{e.kind} · Rs {e.fee?.flat}</p>
                  <p className="cx-tag" lang={e.tamil ? 'ta' : undefined}>{e.tagline}</p>
                </li>
              ))}
            </ul>
            <details className="co-rules"><summary>Meraki rules</summary><ul className="cx-rules">{merakiRules.map((r) => <li key={r}>{r}</li>)}</ul></details>
          </div>
        </section>

        {/* White matter — the practical part */}
        <div className="co-white">
          <Band src={stillSrc('a', 0.9)} align="l">Below the six layers: <em>the wiring.</em></Band>

          <section className="co-sec tone-paper" data-tone="paper" id="schedule" aria-labelledby="co-sc-h">
            <div className="wrap">
              <p className="co-label co-wm">White matter · Schedule</p>
              <h2 id="co-sc-h" className="co-h2s">Three days, <em>hour by hour.</em></h2>
              <ScheduleStage />
            </div>
          </section>

          <section className="co-sec tone-deep" data-tone="deep" id="people" aria-labelledby="co-p-h">
            <div className="wrap">
              <p className="co-label co-wm">White matter · People</p>
              <h2 id="co-p-h" className="co-h2s">The people <em>behind it.</em></h2>
              <FacultyGrid />
              <h3 className="co-sub">Organising committee</h3>
              <CommitteeWall />
            </div>
          </section>

          <section className="co-sec tone-paper" data-tone="paper" id="hospitality" aria-labelledby="co-h-h">
            <div className="wrap co-hosp">
              <div>
                <p className="co-label co-wm">White matter · Hospitality</p>
                <h2 id="co-h-h" className="co-h2s">Stay, eat, <em>arrive.</em></h2>
                <HospArt />
              </div>
              <HospitalityInfo />
            </div>
          </section>

          <section className="co-sec tone-signal" data-tone="signal" id="register" aria-labelledby="co-r-h">
            <div className="wrap co-reg">
              <div>
                <p className="co-label co-wm">White matter · Registration</p>
                <h2 id="co-r-h" className="co-h2s">Registration <em>and contacts.</em></h2>
                <RegistrationInfo />
              </div>
              <Pane className="co-reg-pass" scene={(p) => <Pass prog={p} />} stills={[still('pass', 0.7, false)]} />
              <div>
                <h3 className="co-sub">Contacts</h3>
                <ContactList />
              </div>
            </div>
          </section>
        </div>
        <section className="co-sec co-coda" data-tone="deep" aria-labelledby="co-coda-h">
          <Pane className="co-coda-art" scene={(p) => <Coda prog={p} />} stills={[still('coda', 0.9, false)]} />
          <div className="wrap co-coda-in">
            <p className="co-label">AXON ’26 · 21 to 23 May 2026</p>
            <h2 id="co-coda-h" className="co-h2s">Redefining Care. <em>Medicine in the Age of Innovation.</em></h2>
          </div>
        </section>
      </main>
      <Foot />
    </div>
  )
}
