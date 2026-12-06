// Content blocks shared by the three concepts. Every fact comes from src/data/axon.ts,
// which is transcribed from the brochure. Each concept places these in its own
// art-directed sections; the markup here is plain, semantic HTML.
import {
  ALL_EVENTS, CEREMONIES, COMMITTEE, CONTACTS, DAYS, EVENT, FACULTY, HOSPITALITY, MERAKI_RULES, RULES, WORKSHOPS,
  evUrl, fmt, toMin, type AxonEvent, type Session,
} from '../data/axon'

export const LINKS = {
  site: 'https://www.axonpsg.org',
  pass: EVENT.delegatePass,
  brochure: EVENT.brochure,
  whatsapp: EVENT.whatsapp,
}

const dayName = (d: number) => DAYS[d - 1]
export const when = (s: Session) => `${dayName(s.day).date} · ${fmt(s.start)}–${fmt(s.end)}`
export const fee = (e: AxonEvent) => !e.fee ? 'Delegate pass' : e.fee.flat != null ? `Rs ${e.fee.flat.toLocaleString('en-IN')}` : `Rs ${e.fee.early?.toLocaleString('en-IN')} early · Rs ${e.fee.late?.toLocaleString('en-IN')} late`

export function Ext({ href, children, className = 'cx-link' }: { href: string; children: React.ReactNode; className?: string }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<span className="cx-vh"> (opens in a new tab)</span></a>
}

/** The key facts every hero shows, as text. */
export const HERO = {
  title: "AXON ’26",
  theme: ['Redefining Care.', 'Medicine in the Age of Innovation.'],
  dates: '21 — 23 May 2026',
  host: 'PSG Institute of Medical Sciences and Research',
  place: 'Peelamedu, Coimbatore',
  edition: '15th National Level Undergraduate Medical Conference',
}

/** A compact definition list of an event's facts. */
export function Facts({ e, wide }: { e: AxonEvent; wide?: boolean }) {
  return (
    <dl className={`cx-facts ${wide ? 'cx-facts--wide' : ''}`}>
      {e.sessions.map((s, i) => <div key={i}><dt>{s.label || (e.sessions.length > 1 ? `Session ${i + 1}` : 'When')}</dt><dd>{when(s)}</dd></div>)}
      {e.sessions.length === 0 && e.deadline && <div><dt>Deadline</dt><dd>{e.deadline}</dd></div>}
      <div><dt>Fee</dt><dd>{fee(e)}</dd></div>
      {e.slots && <div><dt>Seats</dt><dd>{e.slots}</dd></div>}
      {e.prize && <div><dt>Prize</dt><dd>{e.prize}</dd></div>}
      {e.venue && <div><dt>Venue</dt><dd>{e.venue}</dd></div>}
      {e.eligibility && <div><dt>Open to</dt><dd>{e.eligibility}</dd></div>}
      {e.team && <div><dt>Team</dt><dd>{e.team}</dd></div>}
      {e.sessions.length > 0 && e.deadline && <div><dt>Abstracts</dt><dd>{e.deadline.replace('Abstract deadline: ', '')}</dd></div>}
    </dl>
  )
}

export function People({ e }: { e: AxonEvent }) {
  if (!e.people.length) return null
  return (
    <p className="cx-people">
      <span>Coordinators</span>{' '}
      {e.people.map((p, i) => <span key={p.name}>{i > 0 && ' · '}{p.name}{p.phone && <> <a href={`tel:+91${p.phone}`}>{p.phone}</a></>}</span>)}
    </p>
  )
}

/** One event, set as an editorial entry. */
export function Entry({ e, n, level = 3, children }: { e: AxonEvent; n?: string; level?: 3 | 4; children?: React.ReactNode }) {
  const H = `h${level}` as 'h3'
  return (
    <article className="cx-entry" id={`ev-${e.id}`}>
      <header>
        {n && <span className="cx-num" aria-hidden="true">{n}</span>}
        <p className="cx-kind">{e.kind}</p>
        <H className="cx-name">{e.tamil ? <><span lang="ta">{e.tamil}</span> <span className="cx-alt">{e.name}</span></> : e.name}</H>
        {e.tagline && <p className="cx-tag" lang={/[஀-௿]/.test(e.tagline) ? 'ta' : undefined}>{e.tagline}</p>}
      </header>
      <Facts e={e} />
      {e.rules && <ul className="cx-rules">{e.rules.map((r) => <li key={r}>{r}</li>)}</ul>}
      {children}
      <People e={e} />
      {e.slug && <Ext href={evUrl(e.slug)}>Event page on axonpsg.org</Ext>}
    </article>
  )
}

/** All seventeen workshops as a readable ledger, details on request. */
export function WorkshopLedger() {
  return (
    <ol className="cx-ledger">
      {WORKSHOPS.map((w, i) => (
        <li key={w.id}>
          <details>
            <summary>
              <span className="cx-ln" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="cx-lname">{w.name}</span>
              <span className="cx-lspec">{w.kind.replace(' workshop', '')}</span>
              <span className="cx-lwhen">{w.sessions.map((s) => `${dayName(s.day).date}, ${fmt(s.start)}–${fmt(s.end)}`).join(' / ')}</span>
              <span className="cx-lfee">{w.fee?.early ? `Rs ${w.fee.early.toLocaleString('en-IN')}` : ''}</span>
            </summary>
            <div className="cx-ldetail">
              {w.tagline && <p className="cx-tag">{w.tagline}</p>}
              <Facts e={w} wide />
              {w.fee?.note && <p className="cx-note">{w.fee.note}</p>}
              {w.points && <ul className="cx-rules">{w.points.map((p) => <li key={p}>{p}</li>)}</ul>}
              <People e={w} />
              {w.slug && <Ext href={evUrl(w.slug)}>Workshop page on axonpsg.org</Ext>}
            </div>
          </details>
        </li>
      ))}
    </ol>
  )
}

type Row = { day: number; start: string; end: string; name: string; what: string; venue?: string }
export function scheduleRows(): Row[] {
  const rows: Row[] = []
  for (const e of ALL_EVENTS) for (const s of e.sessions) rows.push({ day: s.day, start: s.start, end: s.end, name: e.name, what: s.label ? `${e.kind} · ${s.label}` : e.kind, venue: e.venue })
  for (const c of CEREMONIES) rows.push({ day: c.session.day, start: c.session.start, end: c.session.end, name: c.name, what: 'Ceremony' })
  return rows.sort((a, b) => a.day - b.day || toMin(a.start) - toMin(b.start) || a.name.localeCompare(b.name))
}

/** Three days, one column each; plain rows that read at a glance. */
export function Schedule() {
  const rows = scheduleRows()
  return (
    <div className="cx-days">
      {DAYS.map((d) => (
        <section className="cx-day" key={d.n} aria-labelledby={`day-${d.n}`}>
          <h3 id={`day-${d.n}`}><span>Day {d.n}</span> {d.label}, {d.date}</h3>
          <ol>
            {rows.filter((r) => r.day === d.n).map((r, i) => (
              <li key={i} className={r.what === 'Ceremony' ? 'is-ceremony' : ''}>
                <time dateTime={`${d.iso}T${r.start}`}>{fmt(r.start)}<span aria-hidden="true">–</span><span className="cx-vh"> to </span>{fmt(r.end)}</time>
                <span className="cx-sname">{r.name}</span>
                <span className="cx-swhat">{r.what}{r.venue ? ` · ${r.venue}` : ''}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <p className="cx-note">Meraki runs online; entries close 8 May 2026. Times follow the event pages where the brochure differs.</p>
    </div>
  )
}

export function FacultyGrid() {
  const all = [
    { ...FACULTY.patron },
    { ...FACULTY.chair },
    ...FACULTY.advisors.map((a) => ({ ...a, role: 'Faculty Advisor' })),
  ]
  return (
    <ul className="cx-faculty">
      {all.map((f) => (
        <li key={f.name}>
          <figure>
            <img src={`assets/faculty/${f.img}.jpg`} alt={f.name} width={412} height={560} loading="lazy" decoding="async" />
          </figure>
          <h3>{f.name}</h3>
          <p>{f.role}</p>
        </li>
      ))}
    </ul>
  )
}

export function CommitteeWall() {
  return (
    <ul className="cx-committee">
      {COMMITTEE.map((c) => (
        <li key={c.team}>
          <img src={`assets/committee/${c.img}.jpg`} alt={`${c.team}: ${c.members.join(' and ')}`} width={900} height={228} loading="lazy" decoding="async" />
          <h3>{c.team}</h3>
          <p>{c.members.join(' · ')}</p>
        </li>
      ))}
    </ul>
  )
}

export function HospitalityInfo() {
  return (
    <div className="cx-hosp">
      <section aria-labelledby="h-food">
        <h3 id="h-food">Food</h3>
        <p>{HOSPITALITY.food}</p>
        <Ext href={HOSPITALITY.foodForm}>Food request form</Ext>
      </section>
      <section aria-labelledby="h-stay">
        <h3 id="h-stay">Accommodation</h3>
        <ul>{HOSPITALITY.stay.map((s) => <li key={s}>{s}</li>)}</ul>
        <Ext href={HOSPITALITY.stayForm}>Accommodation request form</Ext>
      </section>
      <section aria-labelledby="h-travel">
        <h3 id="h-travel">Getting here</h3>
        <ul>{HOSPITALITY.travel.filter((t) => t.dist !== '—').map((t) => <li key={t.mode}><strong>{t.mode}</strong> {t.place}: {t.dist}, about {t.time}</li>)}</ul>
        <p>{EVENT.address}</p>
      </section>
      <section aria-labelledby="h-near">
        <h3 id="h-near">Around Coimbatore</h3>
        <ul>{HOSPITALITY.places.map((p) => <li key={p.name}><strong>{p.name}</strong> {p.note}</li>)}</ul>
      </section>
      <p className="cx-people"><span>Hospitality</span> {HOSPITALITY.people.map((p, i) => <span key={p.name}>{i > 0 && ' · '}{p.name} <a href={`tel:+91${p.phone}`}>{p.phone}</a></span>)}</p>
    </div>
  )
}

export function RegistrationInfo() {
  return (
    <div className="cx-reg">
      <p className="cx-held">AXON ’26 took place on 21–23 May 2026. The registration details below are kept as the brochure printed them.</p>
      <section aria-labelledby="r-steps">
        <h3 id="r-steps">How registration works</h3>
        <ol className="cx-steps">{RULES.steps.items.map((s) => <li key={s}>{s}</li>)}</ol>
        <p className="cx-note">{RULES.steps.note}</p>
      </section>
      <section aria-labelledby="r-pass">
        <h3 id="r-pass">Delegate pass</h3>
        <ul>{RULES.pass.items.map((s) => <li key={s}>{s}</li>)}</ul>
      </section>
      <section aria-labelledby="r-rules">
        <h3 id="r-rules">Event rules</h3>
        <ul>{RULES.events.items.map((s) => <li key={s}>{s}</li>)}</ul>
      </section>
      <div className="cx-reglinks">
        <Ext href={LINKS.pass} className="cx-btn">Delegate pass page</Ext>
        <Ext href={LINKS.site} className="cx-btn cx-btn--ghost">axonpsg.org</Ext>
      </div>
    </div>
  )
}

export function ContactList() {
  return (
    <ul className="cx-contacts">
      {CONTACTS.map((c) => (
        <li key={c.area}>
          <h3>{c.area}</h3>
          {c.people.map((p) => <p key={p.name}>{p.name} <a href={`tel:+91${p.phone}`}>{p.phone}</a></p>)}
        </li>
      ))}
    </ul>
  )
}

export const merakiRules = MERAKI_RULES

/** About AXON and PSGIMS&R, as the brochure prints them (page 2). */
export const ABOUT = {
  axon: [
    'Welcome to the 15th edition of AXON, a national level intercollegiate medical conference hosted by PSG Institute of Medical Sciences and Research. This year, we are back with another invigorating conclave where you pause and understand how medicine is evolving with the fast pace of an era defined by transformative ideas, through our theme, Redefining Care: Medicine in the Age of Innovation.',
    'From exposure to cutting-edge technology and comprehending medicine, to presenting your ground-breaking ideas, to literary duels and handling crisis as world leaders in our MUN, AXON ’26 has covered it all.',
  ],
  line: 'Whether you want to lead, learn or live: this is where everything meets!',
  psg: 'Established in 1985 under the PSG & Sons Charities Trust, PSG Institute of Medical Sciences & Research is a medical institution in Peelamedu, Coimbatore, affiliated with The Tamil Nadu Dr. M.G.R. Medical University and recognised by the National Medical Commission.',
  stats: [
    { n: '15th', l: 'edition of AXON' },
    { n: '3', l: 'days, 21–23 May 2026' },
    { n: '17', l: 'workshops' },
    { n: '#7', l: 'among Tamil Nadu colleges, NIRF 2025' },
  ],
}

export const NAV = [
  { id: 'about', label: 'About' },
  { id: 'events', label: 'Events' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'people', label: 'Faculty' },
  { id: 'hospitality', label: 'Hospitality' },
  { id: 'register', label: 'Registration' },
]

export const EVENT_INDEX = [
  { id: 'workshops', label: 'Workshops', count: '17' },
  { id: 'quiz', label: 'Quizardry', count: '2' },
  { id: 'sherlocked', label: 'Sherlocked', count: '1' },
  { id: 'scientific', label: 'Scientific', count: '6' },
  { id: 'conference', label: 'Conference', count: '3' },
  { id: 'oratory', label: 'Oratory', count: '2' },
  { id: 'meraki', label: 'Meraki', count: '7' },
]
