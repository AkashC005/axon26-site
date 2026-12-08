// AXON ’26, one page. Every fact comes from src/data/axon.ts (the brochure).
import { useEffect, useRef, useState } from 'react'
import {
  CONFERENCE, CONTACTS, DAYS, EVENT, HOSPITALITY, MERAKI, MERAKI_RULES, ORATORY, QUIZZES, SCIENTIFIC, SHERLOCKED, WORKSHOPS,
  evUrl, fmt, type AxonEvent, type Session,
} from '../data/axon'
import { scheduleRows } from '../cinematic/content'
import Loader from './Loader'
import Hero from './Hero'
import { LogoMark } from './LogoMark'
import { reduced } from './env'
import './site.css'

const day = (d: number) => DAYS[d - 1]
const when = (s: Session) => `${day(s.day).label.slice(0, 3)}, ${day(s.day).date} · ${fmt(s.start)}–${fmt(s.end)}`
const rs = (n?: number) => (n == null ? '' : `₹${n.toLocaleString('en-IN')}`)
const fee = (e: AxonEvent) => !e.fee ? 'With delegate pass' : e.fee.flat != null ? rs(e.fee.flat) : `${rs(e.fee.early)} early · ${rs(e.fee.late)} late`

function Ext({ href, children, className = 'link' }: { href: string; children: React.ReactNode; className?: string }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<span className="vh"> (opens in a new tab)</span></a>
}

const NAV = [
  { id: 'about', label: 'About' },
  { id: 'workshops', label: 'Workshops' },
  { id: 'competitions', label: 'Competitions' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'visit', label: 'Stay & travel' },
  { id: 'register', label: 'Register' },
]

/** Fades and lifts each [data-reveal] block the moment it starts to enter the screen. */
function useReveal(start: boolean) {
  useEffect(() => {
    if (!start) return
    const els = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
    if (reduced() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px 10% 0px' })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [start])
}

function useSpy() {
  const [active, setActive] = useState('')
  useEffect(() => {
    const secs = NAV.map((n) => document.getElementById(n.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(e.target.id) }), { rootMargin: '-45% 0px -50% 0px' })
    secs.forEach((s) => io.observe(s)); return () => io.disconnect()
  }, [])
  return active
}

function Nav() {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  const active = useSpy()
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40)
    on(); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.documentElement.classList.add('menu-open'); window.addEventListener('keydown', k)
    return () => { document.documentElement.classList.remove('menu-open'); window.removeEventListener('keydown', k) }
  }, [open])
  return (
    <header className={`nav ${solid ? 'is-solid' : ''} ${open ? 'is-open' : ''}`}>
      <a className="skip" href="#about">Skip to content</a>
      <div className="nav-bar wrap">
        <a className="brand" href="#top" aria-label="AXON ’26, back to top"><LogoMark size={30} /><span>AXON <em>’26</em></span></a>
        <nav aria-label="Main" className="nav-links">
          <ul>{NAV.map((n) => <li key={n.id}><a href={`#${n.id}`} aria-current={active === n.id ? 'true' : undefined}>{n.label}</a></li>)}</ul>
        </nav>
        <Ext href={EVENT.delegatePass} className="btn btn--sm nav-cta">Delegate pass</Ext>
        <button type="button" className="nav-menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>
          <span aria-hidden="true" /><span className="vh">{open ? 'Close menu' : 'Open menu'}</span>
        </button>
      </div>
      <div id="menu" className="menu" hidden={!open} onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setOpen(false) }}>
        <ul>{NAV.map((n, i) => <li key={n.id} style={{ transitionDelay: `${i * 40}ms` }}><a href={`#${n.id}`}>{n.label}</a></li>)}</ul>
        <Ext href={EVENT.delegatePass} className="btn">Get the delegate pass</Ext>
      </div>
    </header>
  )
}

function Head({ k, title, children }: { k: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="head" data-reveal>
      <p className="eyebrow">{k}</p>
      <h2>{title}</h2>
      {children && <p className="lede">{children}</p>}
    </div>
  )
}

function People({ e }: { e: AxonEvent }) {
  if (!e.people.length) return null
  return <p className="people"><span>Contact</span> {e.people.map((p, i) => <span key={p.name}>{i > 0 && ' · '}{p.name}{p.phone && <> <a href={`tel:+91${p.phone}`}>{p.phone}</a></>}</span>)}</p>
}

/* ---------------- sections ---------------- */

function About() {
  const stats = [{ n: '15th', l: 'edition' }, { n: '3', l: 'days' }, { n: '17', l: 'workshops' }, { n: '21', l: 'events' }]
  return (
    <section id="about" className="sec" aria-labelledby="about-h">
      <div className="wrap about">
        <div data-reveal>
          <p className="eyebrow">About AXON</p>
          <h2 id="about-h">Where medicine meets <em>what comes next.</em></h2>
        </div>
        <div data-reveal>
          <p className="lede">AXON is the national level intercollegiate conference of PSG Institute of Medical Sciences &amp; Research, Coimbatore, run by its students for undergraduates across India. The 15th edition brings hands-on workshops, research presentations, quizzes, a Model UN and debate under one theme: <em>Redefining Care, Medicine in the Age of Innovation.</em></p>
          <dl className="stats">{stats.map((s) => <div key={s.l}><dt>{s.n}</dt><dd>{s.l}</dd></div>)}</dl>
        </div>
      </div>
    </section>
  )
}

const CATS = [
  { id: 'workshops', t: 'Workshops', n: 17, d: 'Day 1 & 2', line: 'Hands-on, across fifteen specialties.' },
  { id: 'competitions', tab: 'quiz', t: 'Quizardry', n: 2, d: 'Day 2 & 3', line: 'A senior and a junior quiz.' },
  { id: 'competitions', tab: 'sherlocked', t: 'Sherlocked', n: 1, d: 'Day 3', line: 'A clinical escape room, seven stations.' },
  { id: 'competitions', tab: 'scientific', t: 'Scientific', n: 6, d: 'Day 2 & 3', line: 'Papers, proposals, cases, models.' },
  { id: 'competitions', tab: 'oratory', t: 'Oratory', n: 2, d: 'Day 1 – 3', line: 'Model UN and debate.' },
  { id: 'conference', t: 'Conference', n: 3, d: 'Day 2 & 3', line: 'Panel, career session, expert talk.' },
  { id: 'meraki', t: 'Meraki', n: 7, d: 'Online', line: 'Art, photography and writing.' },
]

function Events({ pick }: { pick: (tab: string) => void }) {
  return (
    <section id="events" className="sec" aria-labelledby="events-h">
      <div className="wrap">
        <Head k="The programme" title={<span id="events-h">Seven ways <em>in.</em></span>} />
        <ul className="cats">
          {CATS.map((c, i) => (
            <li key={c.t} data-reveal style={{ transitionDelay: `${(i % 4) * 60}ms` }}>
              <a href={`#${c.id}`} onClick={() => c.tab && pick(c.tab)}>
                <span className="cat-n">{String(c.n).padStart(2, '0')}</span>
                <span className="cat-t">{c.t}</span>
                <span className="cat-l">{c.line}</span>
                <span className="cat-d">{c.d}<i aria-hidden="true">→</i></span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Workshops() {
  const [d, setD] = useState(0)
  const list = WORKSHOPS.filter((w) => !d || w.sessions.some((s) => s.day === d))
  return (
    <section id="workshops" className="sec" aria-labelledby="ws-h">
      <div className="wrap">
        <Head k="Workshops · Day 1 and Day 2" title={<span id="ws-h">Seventeen workshops, <em>hands first.</em></span>}>Open a workshop for its programme, seats and contacts. Early-bird fees closed on 1 May.</Head>
        <div className="chips" role="group" aria-label="Filter by day" data-reveal>
          {['All', 'Day 1 · 21 May', 'Day 2 · 22 May'].map((l, i) => <button key={l} type="button" aria-pressed={d === i} onClick={() => setD(i)}>{l}</button>)}
        </div>
        <ol className="ws" data-reveal>
          {list.map((w) => (
            <li key={w.id}>
              <details>
                <summary>
                  <span className="ws-name">{w.name}</span>
                  <span className="ws-spec">{w.kind.replace(' workshop', '')}</span>
                  <span className="ws-when">{w.sessions.map((s) => `${day(s.day).date}, ${fmt(s.start)}–${fmt(s.end)}`).join(' / ')}</span>
                  <span className="ws-fee">{rs(w.fee?.early)}</span>
                  <span className="ws-plus" aria-hidden="true" />
                </summary>
                <div className="ws-body">
                  {w.tagline && <p className="tag">{w.tagline}</p>}
                  {w.points && <ul className="ticks">{w.points.map((p) => <li key={p}>{p}</li>)}</ul>}
                  <p className="facts"><span>{w.slots} seats</span><span>{fee(w)}</span>{w.fee?.note && <span>{w.fee.note}</span>}</p>
                  <People e={w} />
                  {w.slug && <Ext href={evUrl(w.slug)}>Workshop page</Ext>}
                </div>
              </details>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

const TABS = [
  { id: 'quiz', label: 'Quizardry', list: QUIZZES },
  { id: 'sherlocked', label: 'Sherlocked', list: [SHERLOCKED] },
  { id: 'scientific', label: 'Scientific', list: SCIENTIFIC },
  { id: 'oratory', label: 'Oratory', list: ORATORY },
]

function Card({ e }: { e: AxonEvent }) {
  const first = e.sessions[0]
  return (
    <article className="card">
      <p className="card-k">{e.kind}</p>
      <h3>{e.name}</h3>
      {e.tagline && <p className="tag">{e.tagline}</p>}
      <dl className="card-facts">
        {first && <div><dt>When</dt><dd>{e.sessions.map((s) => <span key={s.start + s.day}>{s.label ? `${s.label}: ` : ''}{when(s)}</span>)}</dd></div>}
        <div><dt>Fee</dt><dd>{fee(e)}</dd></div>
        {e.prize && <div><dt>Prize</dt><dd>{e.prize}</dd></div>}
        {e.team && <div><dt>Team</dt><dd>{e.team}</dd></div>}
      </dl>
      {(e.rules || e.eligibility || e.people.length > 0) && (
        <details className="more">
          <summary>Details</summary>
          {e.eligibility && <p className="small">Open to {e.eligibility}.</p>}
          {e.rules && <ul className="ticks">{e.rules.map((r) => <li key={r}>{r}</li>)}</ul>}
          <People e={e} />
          {e.slug && <Ext href={evUrl(e.slug)}>Event page</Ext>}
        </details>
      )}
    </article>
  )
}

function Competitions({ tab, setTab }: { tab: string; setTab: (t: string) => void }) {
  const cur = TABS.find((t) => t.id === tab) || TABS[0]
  const keys = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === cur.id)
    const n = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + TABS.length - 1) % TABS.length : -1
    if (n >= 0) { setTab(TABS[n].id); document.getElementById(`tab-${TABS[n].id}`)?.focus() }
  }
  return (
    <section id="competitions" className="sec" aria-labelledby="comp-h">
      <div className="wrap">
        <Head k="Competitions" title={<span id="comp-h">Quiz, solve, present, <em>argue.</em></span>} />
        <div className="tabs" role="tablist" aria-label="Competition type" onKeyDown={keys} data-reveal>
          {TABS.map((t) => (
            <button key={t.id} id={`tab-${t.id}`} role="tab" type="button" aria-selected={t.id === cur.id} aria-controls="comp-panel" tabIndex={t.id === cur.id ? 0 : -1} onClick={() => setTab(t.id)}>
              {t.label} <small>{t.list.length}</small>
            </button>
          ))}
        </div>
        <div id="comp-panel" role="tabpanel" aria-labelledby={`tab-${cur.id}`} className="cards" key={cur.id}>
          {cur.list.map((e) => <Card key={e.id} e={e} />)}
        </div>
        {cur.id === 'scientific' && <p className="note">Abstracts were due 1 May 2026, 6 pm. Only finalists need a delegate pass.</p>}
      </div>
    </section>
  )
}

function Conference() {
  return (
    <section id="conference" className="sec" aria-labelledby="conf-h">
      <div className="wrap">
        <Head k="Conference · Main Auditorium" title={<span id="conf-h">Talks that <em>open doors.</em></span>}>Included with the delegate pass.</Head>
        <ul className="talks">
          {CONFERENCE.map((e, i) => (
            <li key={e.id} data-reveal style={{ transitionDelay: `${i * 70}ms` }}>
              <p className="card-k">{e.kind}</p>
              <h3>{e.name}</h3>
              <p className="tag">{e.tagline}</p>
              <p className="talk-when">{when(e.sessions[0])}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Meraki() {
  return (
    <section id="meraki" className="sec" aria-labelledby="mer-h">
      <div className="wrap meraki">
        <div data-reveal>
          <p className="eyebrow">Meraki · online</p>
          <h2 id="mer-h">Make something <em>of your own.</em></h2>
          <p className="lede">Seven online art and writing events in English and Tamil. No delegate pass needed. Each event has a Judge’s Choice (₹1,000) and a People’s Choice (₹500) voted on Instagram.</p>
          <details className="more"><summary>Meraki rules</summary><ul className="ticks">{MERAKI_RULES.map((r) => <li key={r}>{r}</li>)}</ul></details>
        </div>
        <ul className="mer" data-reveal>
          {MERAKI.map((e) => (
            <li key={e.id}>
              <span className="mer-n">{e.tamil ? <span lang="ta">{e.tamil}</span> : e.name}</span>
              <span className="mer-k">{e.kind}</span>
              <span className="mer-f">{rs(e.fee?.flat)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Schedule() {
  const [d, setD] = useState(1)
  const rows = scheduleRows().filter((r) => r.day === d)
  return (
    <section id="schedule" className="sec" aria-labelledby="sch-h">
      <div className="wrap">
        <Head k="Schedule" title={<span id="sch-h">Three days, <em>at a glance.</em></span>} />
        <div className="chips" role="group" aria-label="Choose a day" data-reveal>
          {DAYS.map((x) => <button key={x.n} type="button" aria-pressed={d === x.n} onClick={() => setD(x.n)}>Day {x.n} · {x.label.slice(0, 3)} {x.date}</button>)}
        </div>
        <ol className="sched" key={d}>
          {rows.map((r, i) => (
            <li key={i} className={r.what === 'Ceremony' ? 'is-cer' : ''}>
              <time>{fmt(r.start)} – {fmt(r.end)}</time>
              <span className="s-name">{r.name}</span>
              <span className="s-what">{r.what}{r.venue ? ` · ${r.venue}` : ''}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Visit() {
  const travel = HOSPITALITY.travel.filter((t) => t.dist !== '—')
  return (
    <section id="visit" className="sec" aria-labelledby="visit-h">
      <div className="wrap">
        <Head k="Stay & travel" title={<span id="visit-h">Stay, eat, <em>arrive.</em></span>} />
        <div className="trio">
          <article data-reveal>
            <h3>Stay</h3>
            <p className="big">₹250 <small>per person, per day</small></p>
            <p className="small">Triple sharing on campus, first come first served. ₹500 refundable caution deposit.</p>
            <Ext href={HOSPITALITY.stayForm}>Accommodation form</Ext>
          </article>
          <article data-reveal style={{ transitionDelay: '70ms' }}>
            <h3>Food</h3>
            <p className="big">₹200 <small>per lunch</small></p>
            <p className="small">Lunch is served every day. Ask for it when you register.</p>
            <Ext href={HOSPITALITY.foodForm}>Food form</Ext>
          </article>
          <article data-reveal style={{ transitionDelay: '140ms' }}>
            <h3>Getting here</h3>
            <ul className="plain">{travel.map((t) => <li key={t.mode}><b>{t.mode === 'Air' ? 'Airport' : 'Gandhipuram bus stand'}</b> {t.dist} · {t.time}</li>)}</ul>
            <p className="small">{EVENT.address}</p>
          </article>
        </div>
      </div>
    </section>
  )
}

function Register() {
  const steps = [
    ['Get your delegate pass', 'On axonpsg.org. It is needed for every workshop and on-campus event.'],
    ['Note your Delegate ID', 'The Ticket ID in your email is your Delegate ID. A wrong ID cancels a booking.'],
    ['Pick your events', 'Register for as many as you like. Your ticket and the event WhatsApp group follow by email.'],
  ]
  return (
    <section id="register" className="sec" aria-labelledby="reg-h">
      <div className="wrap">
        <Head k="Registration" title={<span id="reg-h">Three steps <em>to AXON.</em></span>}>AXON ’26 took place on 21–23 May 2026; these are the details as the brochure printed them.</Head>
        <ol className="steps">
          {steps.map(([t, p], i) => <li key={t} data-reveal style={{ transitionDelay: `${i * 70}ms` }}><span className="step-n">{i + 1}</span><h3>{t}</h3><p>{p}</p></li>)}
        </ol>
        <ul className="notes" data-reveal>
          <li>Scientific events: only finalists need a pass.</li>
          <li>Meraki needs no pass.</li>
          <li>Early bird closed 1 May.</li>
          <li>No refunds.</li>
        </ul>
        <div className="reg-cta" data-reveal>
          <Ext href={EVENT.delegatePass} className="btn">Delegate pass</Ext>
          <Ext href={EVENT.whatsapp} className="btn btn--line">WhatsApp group</Ext>
        </div>
        <h3 className="sub" data-reveal>Contacts</h3>
        <ul className="contacts" data-reveal>
          {CONTACTS.map((c) => (
            <li key={c.area}><h4>{c.area}</h4>{c.people.map((p) => <p key={p.name}>{p.name} <a href={`tel:+91${p.phone}`}>{p.phone}</a></p>)}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Foot() {
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <LogoMark size={44} />
        <p><b>AXON ’26</b> · {EVENT.kind}<br />{EVENT.host}, Peelamedu, Coimbatore</p>
        <ul>
          <li><Ext href="https://www.axonpsg.org" className="link">axonpsg.org</Ext></li>
          <li><Ext href={EVENT.whatsapp} className="link">WhatsApp</Ext></li>
          <li><a className="link" href="#top">Back to top ↑</a></li>
        </ul>
      </div>
    </footer>
  )
}

export default function Site() {
  const [entered, setEntered] = useState(false)
  const [tab, setTab] = useState('quiz')
  const main = useRef<HTMLElement>(null)
  useReveal(entered)
  useEffect(() => { document.title = 'AXON ’26 · PSGIMS&R, Coimbatore · 21–23 May 2026' }, [])
  return (
    <div className={`site ${entered ? 'is-in' : ''}`}>
      <Loader onDone={() => setEntered(true)} />
      <Nav />
      <Hero />
      <main ref={main}>
        <About />
        <Events pick={setTab} />
        <Workshops />
        <Competitions tab={tab} setTab={setTab} />
        <Conference />
        <Meraki />
        <Schedule />
        <Visit />
        <Register />
      </main>
      <Foot />
    </div>
  )
}
