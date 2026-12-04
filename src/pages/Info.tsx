import { Link, useNavigate } from 'react-router-dom'
import { Suspense, lazy, useRef, useState, type PointerEvent as RPE } from 'react'
import { ABOUT_PSG, CATEGORIES, COMMITTEE, CONTACTS, CREDITS, DISCREPANCIES, EVENT, FACULTY, HOSPITALITY, POINTS, RULES, ALL_EVENTS } from '../data/axon'
import { Btn, Kicker, Magnetic, Page, People, Section, Src } from '../ui/kit'
import { hasWebGL, useAxon } from '../store'

const Concourse3D = lazy(() => import('../three/Concourse3D'))

/* ───────────── Concourse ───────────── */
const SEGS = [
  { id: 'workshop', title: 'Workshops', to: '/workshops', page: 13, color: '#c98f3f' },
  { id: 'quiz', title: 'Quiz', to: '/quiz', page: 31, color: '#5c79b3' },
  { id: 'sherlocked', title: 'Sherlocked', to: '/sherlocked', page: 33, color: '#7b5a8f' },
  { id: 'conference', title: 'Conference Events', to: '/conference', page: 36, color: '#b9a37a' },
  { id: 'scientific', title: 'Scientific Events', to: '/scientific', page: 40, color: '#4f8079' },
  { id: 'oratory', title: 'Oratory Events', to: '/oratory', page: 47, color: '#b8654a' },
  { id: 'meraki', title: 'Meraki', to: '/meraki', page: 50, color: '#b7a243' },
  { id: 'hospitality', title: 'Hospitality', to: '/hospitality', page: 60, color: '#c27a8c' },
]

export function Concourse() {
  const [active, setActive] = useState(0)
  const nav = useNavigate()
  const counts: Record<string, number> = Object.fromEntries(CATEGORIES.map((c) => [c.id, ALL_EVENTS.filter((e) => e.category === c.id).length]))
  return (
    <Page className="concourse" label="Concourse">
      <header className="world-head">
        <Kicker>The Concourse · eight halls</Kicker>
        <Magnetic text="Where everything meets" />
        <p className="lede">The brochure’s concourse wheel, built as a dial. Turn it with the list or click a segment to step through. <Src p={9} /></p>
      </header>
      <div className="concourse-grid">
        {hasWebGL ? (
          <Suspense fallback={<div className="concourse-canvas" />}>
            <Concourse3D segs={SEGS} active={active} onHover={setActive} onPick={(i) => nav(SEGS[i].to)} />
          </Suspense>
        ) : <img className="concourse-fallback" src="assets/covers/concourse.jpg" alt="" />}
        <ol className="halls">
          {SEGS.map((s, i) => (
            <li key={s.id}>
              <Link to={s.to} className={active === i ? 'on' : ''} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)}>
                <i style={{ background: s.color }} aria-hidden="true" />
                <span className="h-title">{s.title}</span>
                <span className="h-meta">{counts[s.id] ? `${counts[s.id]} ${counts[s.id] === 1 ? 'event' : 'events'}` : 'Food and stay'} · p.{s.page}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </Page>
  )
}

/* ───────────── About AXON / PSGIMS&R ───────────── */
export function About() {
  return (
    <Page className="prose-page" label="About AXON">
      <header className="world-head">
        <Kicker>About AXON · the {EVENT.edition}</Kicker>
        <Magnetic text="Lead, learn or live" />
        <p className="lede">AXON is the {EVENT.kind.toLowerCase()} hosted by {EVENT.host}. The 2026 edition runs on {EVENT.dates} under the theme <i>{EVENT.theme}</i>. <Src p={2} /></p>
      </header>
      <Section className="messages" label="Messages">
        <figure className="msg">
          <img src="assets/faculty/subbarao.jpg" alt="Dr. T. M. SubbaRao" loading="lazy" />
          <figcaption><b>Dr. T. M. SubbaRao</b>Principal. His message to delegates opens the brochure. <Src p={3} /></figcaption>
        </figure>
        <figure className="msg">
          <img src="assets/faculty/sudha.jpg" alt="Dr. Sudha Ramalingam" loading="lazy" />
          <figcaption><b>Dr. Sudha Ramalingam</b>Organizing Chairperson; Director of Research and Innovation; Professor & HOD, Community Medicine. <Src p={4} /></figcaption>
        </figure>
      </Section>
      <Section label="Rules for delegates">
        <h2>Conference rules</h2>
        <ul className="points">{RULES.pass.items.map((r) => <li key={r}>{r}</li>)}</ul>
        <h2>Registering for events</h2>
        <ul className="points">{RULES.events.items.map((r) => <li key={r}>{r}</li>)}</ul>
        <p className="src-line">Brochure pages 7 and 8.</p>
      </Section>
    </Page>
  )
}

export function PSG() {
  return (
    <Page className="prose-page" label="About PSGIMS&R">
      <header className="world-head">
        <Kicker>The host</Kicker>
        <Magnetic text="PSG Institute of Medical Sciences & Research" className="long" />
        <p className="lede">{EVENT.address}. <Src p={2} /></p>
      </header>
      <ul className="fact-tiles">{ABOUT_PSG.facts.map((f) => <li key={f}>{f}</li>)}</ul>
      <p className="aside-link"><Link to="/hospitality">Getting here, food and stay →</Link></p>
    </Page>
  )
}

/* ───────────── Faculty & committee ───────────── */
export function Faculty() {
  return (
    <Page className="faculty" label="Faculty and committee">
      <header className="world-head">
        <Kicker>The people behind AXON ’26</Kicker>
        <h1>Faculty and committee</h1>
        <p className="lede">Photographs as they appear in the brochure. <Src p="5–6" /></p>
      </header>
      <section className="fac-top" aria-label="Faculty organisers">
        {[FACULTY.patron, FACULTY.chair].map((f) => (
          <figure key={f.name} className="fac big"><img src={`assets/faculty/${f.img}.jpg`} alt={f.name} loading="lazy" /><figcaption><b>{f.name}</b><span>{f.role}</span></figcaption></figure>
        ))}
      </section>
      <h2>Faculty advisors</h2>
      <section className="fac-row" aria-label="Faculty advisors">
        {FACULTY.advisors.map((f) => <figure key={f.name} className="fac"><img src={`assets/faculty/${f.img}.jpg`} alt={f.name} loading="lazy" /><figcaption><b>{f.name}</b></figcaption></figure>)}
      </section>
      <h2>Organizing committee</h2>
      <ul className="committee">
        {COMMITTEE.map((c) => (
          <li key={c.team}>
            <img src={`assets/committee/${c.img}.jpg`} alt={`${c.team}: ${c.members.join(' and ')}`} loading="lazy" />
            <p><b>{c.team}</b> {c.members.join(' · ')}</p>
          </li>
        ))}
      </ul>
      <Section className="credits" label="Brochure credits">
        <h2>Brochure credits</h2>
        <dl className="facts">
          <div><dt>Designed by</dt><dd>{CREDITS.design.join(', ')}</dd></div>
          <div><dt>Logo</dt><dd>{CREDITS.logo.join(', ')}</dd></div>
          <div><dt>Co-ordinators</dt><dd>{CREDITS.coordinators.join(', ')}</dd></div>
          <div><dt>Editorial team</dt><dd>{CREDITS.editorial.join(', ')}</dd></div>
        </dl>
        <p className="small">{CREDITS.studio}. <Src p={66} /></p>
      </Section>
    </Page>
  )
}

/* ───────────── Points table ───────────── */
export function Points() {
  const max = 15000
  return (
    <Page className="points-page" label="Points table">
      <header className="world-head">
        <Kicker>The championship</Kicker>
        <h1>Points table</h1>
        <p className="lede">“Claim Axon’s Championship Trophy as the highest-scoring college team.” The brochure lists these values without a unit. They differ from the prize pools on the event pages, so they are most likely points. <Link to="/notes">See the note</Link>. <Src p={59} /></p>
      </header>
      <table className="pts">
        <caption className="sr-only">Values for first, second and third place by event</caption>
        <thead><tr><th scope="col">Event</th><th scope="col">1st</th><th scope="col">2nd</th><th scope="col">3rd</th></tr></thead>
        <tbody>
          {POINTS.map((r) => (
            <tr key={r.event}>
              <th scope="row">{r.event}</th>
              {r.p.map((v, i) => <td key={i}>{v == null ? <span aria-label="none">—</span> : <><span className="bar" style={{ width: `${(v / max) * 100}%` }} aria-hidden="true" />{v.toLocaleString('en-IN')}</>}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  )
}

/* ───────────── Hospitality with miniature map ───────────── */
export function Hospitality() {
  const [pin, setPin] = useState<number | null>(null)
  const pins = [
    { x: 50, y: 52, label: 'PSGIMS&R, Peelamedu', sub: 'The venue' },
    { x: 78, y: 40, label: 'Coimbatore International Airport (CJB)', sub: '6.2 km · about 15 min' },
    { x: 26, y: 46, label: 'Gandhipuram Town Bus Stand', sub: '6.4 km · about 20 min' },
  ]
  return (
    <Page className="hospitality" label="Hospitality">
      <header className="world-head">
        <Kicker>Hospitality at PSG IMS&R</Kicker>
        <Magnetic text="A place to eat, a place to sleep" />
        <p className="lede"><Src p="60–63" /></p>
      </header>
      <div className="hosp-grid">
        <section className="card" aria-label="Food">
          <h2>Food</h2>
          <p>{HOSPITALITY.food}</p>
          <Btn href={HOSPITALITY.foodForm} ext>Food form</Btn>
        </section>
        <section className="card" aria-label="Accommodation">
          <h2>Accommodation</h2>
          <ul className="points">{HOSPITALITY.stay.map((s) => <li key={s}>{s}</li>)}</ul>
          <Btn href={HOSPITALITY.stayForm} ext>Accommodation form</Btn>
          <People people={HOSPITALITY.people} />
        </section>
      </div>
      <section className="getting" aria-label="Getting to AXON">
        <h2>Getting to AXON</h2>
        <div className="mini-map" aria-hidden="true">
          <svg viewBox="0 0 100 70" preserveAspectRatio="none">
            <path d="M0 52 C 20 48, 40 58, 100 40" className="road" />
            <path d="M26 46 C 36 50, 44 52, 50 52" className="route" />
            <path d="M50 52 C 60 50, 70 44, 78 40" className="route" />
            <path d="M10 0 C 14 20, 8 40, 18 70" className="river" />
          </svg>
          {pins.map((p, i) => (
            <span key={p.label} className={`pin ${pin === i ? 'on' : ''} ${i === 0 ? 'home' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} />
          ))}
        </div>
        <ul className="travel">
          {pins.map((p, i) => (
            <li key={p.label}><button onPointerEnter={() => setPin(i)} onPointerLeave={() => setPin(null)} onFocus={() => setPin(i)} onBlur={() => setPin(null)}><b>{p.label}</b><span>{p.sub}</span></button></li>
          ))}
          <li className="note">Nearest railway station: not given. The brochure repeats the airport in that line. <Link to="/notes">Note</Link></li>
        </ul>
        <p className="small">The map is a schematic, not to scale. Address: {EVENT.address}.</p>
      </section>
      <section aria-label="Places to visit">
        <h2>Places to visit</h2>
        <ul className="places">{HOSPITALITY.places.map((p) => <li key={p.name}><b>{p.name}</b><span>{p.note}</span></li>)}</ul>
        <p className="small">The brochure links each place to Google Maps. <Src p={62} /></p>
      </section>
    </Page>
  )
}

/* ───────────── Registration: the demo delegate pass ───────────── */
export function Register() {
  const [name, setName] = useState('')
  const card = useRef<HTMLDivElement>(null)
  const reduced = useAxon((s) => s.reducedMotion)
  const tilt = (e: RPE) => {
    if (reduced || !card.current) return
    const r = card.current.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
    card.current.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 12}deg)`
    card.current.style.setProperty('--gx', `${(x + 0.5) * 100}%`); card.current.style.setProperty('--gy', `${(y + 0.5) * 100}%`)
  }
  return (
    <Page className="register" label="Registration">
      <header className="world-head">
        <Kicker>Registration · how it works</Kicker>
        <h1>Your delegate pass</h1>
        <p className="lede">Registration and payment happen only on the official site. This page explains the steps and shows a preview of a pass. <Src p="7, 8, 64" /></p>
      </header>
      <div className="reg-grid">
        <section aria-label="Steps">
          <ol className="steps">{RULES.steps.items.map((s, i) => <li key={s}><span>{i + 1}</span>{s}</li>)}</ol>
          <p className="warn">{RULES.steps.note}</p>
          <div className="hero-cta">
            <Btn href={EVENT.delegatePass} ext>Delegate pass on axonpsg.org</Btn>
            <Btn href={EVENT.whatsapp} ext kind="ghost">WhatsApp group</Btn>
          </div>
          <p className="small">Check the official site to see whether registration is open.</p>
          <h2>Good to know</h2>
          <ul className="points">{[...RULES.pass.items.slice(1), ...RULES.events.items.slice(2)].map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
        <section aria-label="Pass preview" className="pass-zone">
          <label className="field">Name on the preview<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></label>
          <div className="pass-stage" onPointerMove={tilt} onPointerLeave={() => card.current && (card.current.style.transform = '')}>
            <div ref={card} className="pass">
              <div className="pass-top"><img src="assets/emblem.png" alt="" /><span>AXON ’26 · Delegate</span></div>
              <p className="pass-name">{name || 'Your name'}</p>
              <p className="pass-meta">{EVENT.dates}<br />PSGIMS&R, Coimbatore</p>
              <p className="pass-id">Delegate ID arrives by email</p>
              <span className="pass-demo" aria-hidden="true">PREVIEW · NOT A PASS</span>
            </div>
          </div>
          <p className="small">This is a design preview made in your browser. It is not a ticket, it has no ID, and nothing is sent anywhere.</p>
        </section>
      </div>
    </Page>
  )
}

/* ───────────── Contacts ───────────── */
export function Contacts() {
  return (
    <Page className="contacts" label="Contacts">
      <header className="world-head">
        <Kicker>Contacts</Kicker>
        <h1>Who to call</h1>
        <p className="lede"><Src p={65} /></p>
      </header>
      <ul className="contact-grid">
        {CONTACTS.map((c) => <li key={c.area}><h2>{c.area}</h2><People people={c.people} /></li>)}
        <li><h2>Hospitality</h2><People people={HOSPITALITY.people} /></li>
      </ul>
    </Page>
  )
}

/* ───────────── Brochure, notes, 404 ───────────── */
export function Brochure() {
  return (
    <Page className="prose-page" label="Brochure">
      <header className="world-head">
        <Kicker>The source</Kicker>
        <h1>The AXON ’26 brochure</h1>
        <p className="lede">66 pages. Every fact on this site comes from it. The file is large (about 58 MB).</p>
      </header>
      <div className="brochure-row">
        <img src="assets/building-sm.jpg" alt="Brochure cover: a building at night with lit windows and the AXON 26 medallion" />
        <div>
          <Btn href="https://www.axonpsg.org">Get the brochure on axonpsg.org</Btn>
          <p className="small">The 58 MB PDF is not included in this preview.</p>
          <p className="small">Where the brochure contradicts itself, the conflicts are listed in the <Link to="/notes">brochure notes</Link>.</p>
        </div>
      </div>
    </Page>
  )
}

export function Notes() {
  return (
    <Page className="prose-page" label="Brochure notes">
      <header className="world-head">
        <Kicker>Brochure notes</Kicker>
        <h1>Where the brochure disagrees with itself</h1>
        <p className="lede">These are recorded, not corrected. Where a choice had to be made for the schedule, the event’s own page was followed.</p>
      </header>
      <table className="notes-table">
        <thead><tr><th scope="col">Topic</th><th scope="col">What the brochure says</th><th scope="col">Pages</th></tr></thead>
        <tbody>{DISCREPANCIES.map((d) => <tr key={d.topic}><th scope="row">{d.topic}</th><td>{d.detail}</td><td>{d.pages}</td></tr>)}</tbody>
      </table>
    </Page>
  )
}
