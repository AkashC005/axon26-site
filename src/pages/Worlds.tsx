import { Link } from 'react-router-dom'
import { Suspense, lazy, useMemo, useRef, useState, type PointerEvent as RPE } from 'react'
import { motion } from 'motion/react'
import { CONFERENCE, DAYS, MERAKI, MERAKI_RULES, ORATORY, QUIZZES, SCIENTIFIC, SHERLOCKED, WORKSHOPS, type AxonEvent, feeText, fmt, routeFor, toMin } from '../data/axon'
import { Btn, EventRow, Kicker, Magnetic, Page, People, Section, Src, when } from '../ui/kit'
import { useAxon, hasWebGL } from '../store'

const Specimen = lazy(() => import('../three/Specimen'))
const Globe = lazy(() => import('../three/Globe'))

/* ───────────── Workshops: the Anatomy Laboratory ───────────── */
export function Workshops() {
  const [day, setDay] = useState<0 | 1 | 2>(0)
  const [len, setLen] = useState<'all' | 'full' | 'half'>('all')
  const [sel, setSel] = useState(WORKSHOPS[0].id)
  const list = useMemo(() => WORKSHOPS.filter((w) => (day === 0 || w.sessions.some((s) => s.day === day)) && (len === 'all' || w.sessions.some((s) => (toMin(s.end) - toMin(s.start) >= 420) === (len === 'full')))), [day, len])
  const cur = WORKSHOPS.find((w) => w.id === sel)!
  return (
    <Page className="lab" label="Workshops">
      <header className="world-head">
        <Kicker>Workshops · the Anatomy Laboratory</Kicker>
        <Magnetic text="Seventeen benches, one lab" />
        <p className="lede">Each specimen jar holds one workshop. Pick one to bring its specimen under the lamp; drag to turn it. Slots and fees as printed in the brochure. <Src p="13–30" /></p>
      </header>
      <div className="filters" role="group" aria-label="Filter workshops">
        <div className="seg">
          {(['All days', 'May 21', 'May 22'] as const).map((l, i) => <button key={l} aria-pressed={day === i} onClick={() => setDay(i as 0 | 1 | 2)}>{l}</button>)}
        </div>
        <div className="seg">
          {([['all', 'Any length'], ['full', 'Full day'], ['half', 'Half day']] as const).map(([v, l]) => <button key={v} aria-pressed={len === v} onClick={() => setLen(v)}>{l}</button>)}
        </div>
        <p className="count" aria-live="polite">{list.length} of {WORKSHOPS.length}</p>
      </div>
      <div className="lab-grid">
        <ul className="jars">
          {list.map((w) => (
            <li key={w.id}>
              <button className={`jar ${sel === w.id ? 'on' : ''}`} aria-pressed={sel === w.id} onClick={() => setSel(w.id)}>
                <span className="jar-glass" aria-hidden="true"><span className="jar-liquid" /></span>
                <span className="jar-label">
                  <span className="jar-spec">{w.kind.replace(' workshop', '')}</span>
                  <span className="jar-name">{w.name}</span>
                  <span className="jar-meta">{w.slots} slots · {w.sessions.map((s) => DAYS[s.day - 1].date).filter((v, i, a) => a.indexOf(v) === i).join(' & ')}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <aside className="bench" aria-live="polite">
          <div className="bench-lamp">
            {hasWebGL && cur.form ? (
              <Suspense fallback={<div className="specimen" />}><Specimen key={cur.id} form={cur.form} label={`Rotating X-ray specimen for ${cur.name}`} /></Suspense>
            ) : <div className="specimen fallback" />}
          </div>
          <p className="kicker">{cur.kind}</p>
          <h2>{cur.name}</h2>
          <p className="tagline">“{cur.tagline}”</p>
          <dl className="facts">
            <div><dt>When</dt><dd>{when(cur)}</dd></div>
            <div><dt>Fee</dt><dd>{feeText(cur)}{cur.fee?.note && <><br /><small>{cur.fee.note}</small></>}</dd></div>
            <div><dt>Slots</dt><dd>{cur.slots}</dd></div>
          </dl>
          <Btn to={routeFor(cur)}>Open {cur.name}</Btn>
        </aside>
      </div>
    </Page>
  )
}

/* ───────────── Quizardry: the arcade ───────────── */
export function Quiz() {
  return (
    <Page className="arcade" label="Quizardry">
      <header className="world-head">
        <Kicker>Quizardry · the arcade</Kicker>
        <Magnetic text="Insert coin. Answer fast." />
        <p className="lede">Two cabinets, two quizzes. Teams of two. Finalists come from the prelims, plus two audience wildcards. <Src p="31–35" /></p>
      </header>
      <div className="cabinets">
        {QUIZZES.map((q, i) => (
          <article key={q.id} className={`cabinet ${i === 0 ? 'win95' : 'maze'}`}>
            <div className="crt">
              <div className="crt-screen">
                {i === 0 ? (
                  <div className="exe"><div className="exe-bar">thoracic_throwdown.exe <span aria-hidden="true">_ □ ×</span></div><p className="px">SENIOR QUIZ</p><p className="px small">PULMONOLOGY</p><p className="px small blink">{q.tagline?.toUpperCase()}</p></div>
                ) : (
                  <div className="dots"><p className="px">MEDASTRA</p><p className="px small">JUNIOR QUIZ</p><div className="dotrow" aria-hidden="true">{Array.from({ length: 14 }, (_, k) => <i key={k} />)}</div><p className="px small blink">8 SUBJECTS</p></div>
                )}
              </div>
            </div>
            <div className="cab-body">
              <h2>{q.name}</h2>
              <p className="kicker">{q.kind}</p>
              <dl className="facts">
                <div><dt>Prelims</dt><dd>{DAYS[q.sessions[0].day - 1].date}, {fmt(q.sessions[0].start)}–{fmt(q.sessions[0].end)}</dd></div>
                <div><dt>Finals</dt><dd>{DAYS[q.sessions[1].day - 1].date}, {fmt(q.sessions[1].start)}–{fmt(q.sessions[1].end)}</dd></div>
                <div><dt>Who</dt><dd>{q.eligibility} · {q.team}</dd></div>
                <div><dt>Fee</dt><dd>{feeText(q)}</dd></div>
                <div><dt>Prize pool</dt><dd>{q.prize}</dd></div>
              </dl>
              <Btn to={routeFor(q)}>Press start</Btn>
            </div>
          </article>
        ))}
      </div>
      <p className="aside-link">Looking for the escape room? <Link to="/sherlocked">Sherlocked has its own room →</Link></p>
    </Page>
  )
}

/* ───────────── Sherlocked: the noir room with a flashlight ───────────── */
export function Sherlocked() {
  const e = SHERLOCKED
  const [lights, setLights] = useState(() => typeof matchMedia !== 'undefined' && !matchMedia('(pointer: fine)').matches)
  const room = useRef<HTMLDivElement>(null)
  const reduced = useAxon((s) => s.reducedMotion)
  const move = (ev: RPE) => {
    const r = room.current!.getBoundingClientRect()
    room.current!.style.setProperty('--fx', `${ev.clientX - r.left}px`)
    room.current!.style.setProperty('--fy', `${ev.clientY - r.top}px`)
  }
  const on = lights || reduced
  return (
    <Page className="noir" label="Sherlocked">
      <header className="world-head">
        <Kicker>Sherlocked · Clinical Escape Room</Kicker>
        <Magnetic text="Seven rooms. Seven bodies." />
        <p className="lede">“{e.tagline}.” Calling all Poirots and Feludas. <Src p="33–34" /></p>
        <button className="btn btn-ghost" aria-pressed={on} onClick={() => setLights((v) => !v)} disabled={reduced}>{on ? 'Turn the lights off' : 'Turn the lights on'}</button>
      </header>
      <div ref={room} className={`room ${on ? 'lit' : ''}`} onPointerMove={move}>
        <ol className="stations">
          {Array.from({ length: 7 }, (_, i) => (
            <li key={i} className="station"><span className="st-n">Room {i + 1}</span><span className="st-body">Body {i + 1}</span><span className="st-clue" aria-hidden="true">?</span></li>
          ))}
          <li className="station final"><span className="st-n">The end</span><span className="st-body">Final diagnosis</span></li>
        </ol>
        <div className="case-file">
          <h2>Case file</h2>
          <dl className="facts">
            <div><dt>When</dt><dd>{when(e)}</dd></div>
            <div><dt>Who</dt><dd>{e.eligibility}</dd></div>
            <div><dt>Team</dt><dd>{e.team}</dd></div>
            <div><dt>Fee</dt><dd>{feeText(e)}</dd></div>
            <div><dt>Prize pool</dt><dd>{e.prize}</dd></div>
          </dl>
          <ul className="rules">{e.rules!.map((r) => <li key={r}>{r}</li>)}</ul>
          <People people={e.people} />
          <Btn to={routeFor(e)}>Open the case</Btn>
        </div>
        {!on && <div className="torch" aria-hidden="true" />}
      </div>
    </Page>
  )
}

/* ───────────── Conference: the auditorium ───────────── */
export function Conference() {
  const [house, setHouse] = useState(false)
  return (
    <Page className={`auditorium ${house ? 'house' : ''}`} label="Conference events">
      <header className="world-head">
        <Kicker>Conference events · the Main Auditorium</Kicker>
        <Magnetic text="Take a seat." />
        <p className="lede">A panel discussion, a session on careers beyond MBBS, and an expert talk. All three are in the Main Auditorium and need a delegate pass. Speakers have not been named in the brochure. <Src p="36–39" /></p>
        <button className={`switch-plate ${house ? 'on' : ''}`} role="switch" aria-checked={house} onClick={() => setHouse((v) => !v)}>
          <span className="toggle" aria-hidden="true"><span /></span><span>House lights</span>
        </button>
      </header>
      <div className="stage" aria-hidden="true"><div className="spot" /><div className="podium" /></div>
      <ol className="programme">
        {CONFERENCE.map((c, i) => (
          <li key={c.id} style={{ ['--i' as string]: i }}>
            <Link to={routeFor(c)} className="ticket">
              <span className="t-kind">{c.kind}</span>
              <span className="t-name">{c.name}</span>
              <span className="t-tag">{c.tagline}</span>
              <span className="t-when">{when(c)}</span>
              <span className="t-seat" aria-hidden="true">Row {String.fromCharCode(65 + i)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Page>
  )
}

/* ───────────── Scientific: the museum with exploded dossiers ───────────── */
export function Scientific() {
  return (
    <Page className="museum" label="Scientific events">
      <header className="world-head">
        <Kicker>Scientific events · the museum</Kicker>
        <Magnetic text="Every exhibit starts as an abstract." />
        <p className="lede">Hover or focus a dossier to pull it apart. Abstract submission does not need a delegate pass; finalists do. <b>Abstract deadline: May 1, 6:00 pm.</b> <Src p="40–46" /></p>
      </header>
      <ul className="dossiers">
        {SCIENTIFIC.map((s) => (
          <li key={s.id}>
            <Link to={routeFor(s)} className="dossier">
              <span className="layer l4"><span>Prize pool</span><b>{s.prize}</b></span>
              <span className="layer l3"><span>Presentation</span><b>{s.sessions.map((x) => `${DAYS[x.day - 1].date}, ${fmt(x.start)}–${fmt(x.end)}`).join(' / ')}</b></span>
              <span className="layer l2"><span>Fee</span><b>{feeText(s)}</b></span>
              <span className="layer l1"><span className="d-kind">{s.kind}</span><span className="d-name">{s.name}</span>{s.tagline && <span className="d-tag">{s.tagline}</span>}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  )
}

/* ───────────── Oratory: the chamber ───────────── */
export function Oratory() {
  const [mun, debate] = ORATORY
  return (
    <Page className="chamber" label="Oratory events">
      <header className="world-head">
        <Kicker>Oratory · the Chamber of Voices</Kicker>
        <Magnetic text="Argue. Assert. Ascend." />
        <p className="lede">A two-day Model United Nations and a one-morning debate. <Src p="47–49" /></p>
      </header>
      <div className="chamber-grid">
        <article className="mun">
          {hasWebGL ? <Suspense fallback={<div className="globe" />}><Globe /></Suspense> : <div className="globe" />}
          <div>
            <p className="kicker">{mun.kind}</p>
            <h2>{mun.name}</h2>
            <p className="tagline">“{mun.tagline}”</p>
            <ul className="committees">
              <li><b>UNSC</b> Preventing the Globalization of Regional Wars</li>
              <li><b>UNODC</b> Combating the Militarization of Drug Cartels and the Collapse of State Authority in Latin America</li>
            </ul>
            <p className="note">The brochure mentions three committees but names these two. <Link to="/notes">Brochure notes</Link></p>
            <dl className="facts"><div><dt>When</dt><dd>{when(mun)}</dd></div><div><dt>Fee</dt><dd>{feeText(mun)}</dd></div><div><dt>Prize pool</dt><dd>{mun.prize}</dd></div></dl>
            <Btn to={routeFor(mun)}>Take your seat</Btn>
          </div>
        </article>
        <article className="debate">
          <div className="podiums" aria-hidden="true"><span className="pod for">For</span><span className="vs">vs</span><span className="pod against">Against</span></div>
          <p className="kicker">{debate.kind}</p>
          <h2>{debate.name}</h2>
          <p className="tagline">“{debate.tagline}”</p>
          <dl className="facts"><div><dt>When</dt><dd>{when(debate)}</dd></div><div><dt>Team</dt><dd>{debate.team}</dd></div><div><dt>Who</dt><dd>{debate.eligibility}</dd></div><div><dt>Fee</dt><dd>{feeText(debate)}</dd></div><div><dt>Prize pool</dt><dd>{debate.prize}</dd></div></dl>
          <Btn to={routeFor(debate)}>Step up</Btn>
        </article>
      </div>
    </Page>
  )
}

/* ───────────── Meraki: the gallery ───────────── */
function Book() {
  const [p, setP] = useState(0)
  const pages = MERAKI_RULES
  return (
    <div className="book" aria-roledescription="book">
      <div className="book-page" key={p} aria-live="polite">
        <p className="bp-n">Rule {p + 1} of {pages.length}</p>
        <p className="bp-text">{pages[p]}</p>
      </div>
      <div className="book-nav">
        <button className="btn btn-ghost" onClick={() => setP((v) => Math.max(0, v - 1))} disabled={p === 0}>Previous page</button>
        <button className="btn btn-ghost" onClick={() => setP((v) => Math.min(pages.length - 1, v + 1))} disabled={p === pages.length - 1}>Turn the page</button>
      </div>
      <details className="book-all"><summary>Read all rules at once</summary><ol>{pages.map((r) => <li key={r}>{r}</li>)}</ol></details>
    </div>
  )
}

function PhotoTrail({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const last = useRef(0)
  const idx = useRef(0)
  const imgs = ['meraki', 'oratory', 'scientific', 'conference', 'workshops', 'hospitality', 'quiz']
  const move = (e: RPE) => {
    if (useAxon.getState().reducedMotion || e.pointerType !== 'mouse') return
    const now = performance.now(); if (now - last.current < 90) return; last.current = now
    const r = ref.current!.getBoundingClientRect()
    const el = document.createElement('img'); el.src = `assets/covers/${imgs[idx.current++ % imgs.length]}.jpg`; el.alt = ''; el.className = 'trail'
    el.style.left = `${e.clientX - r.left}px`; el.style.top = `${e.clientY - r.top}px`; el.style.setProperty('--r', `${(Math.random() - 0.5) * 16}deg`)
    ref.current!.appendChild(el); setTimeout(() => el.remove(), 1100)
  }
  return <div ref={ref} className="trail-zone" onPointerMove={move}>{children}</div>
}

export function Meraki() {
  const reduced = useAxon((s) => s.reducedMotion)
  const board = useRef<HTMLDivElement>(null)
  return (
    <Page className="gallery" label="Meraki">
      <PhotoTrail>
        <header className="world-head">
          <Kicker>Meraki · online art events</Kicker>
          <Magnetic text="Make it with your whole soul." />
          <p className="lede">Seven online events in poetry, prose, photography and art. No delegate pass needed. Every event has a Judge’s Choice (Rs 1,000) and a People’s Choice (Rs 500). <b>Submissions close 8 May 2026.</b> <Src p="50–58" /></p>
        </header>
      </PhotoTrail>
      <div className="board" ref={board}>
        {MERAKI.map((m, i) => (
          <motion.article key={m.id} className="polaroid" style={{ ['--r' as string]: `${((i * 37) % 9) - 4}deg` }}
            drag={!reduced} dragConstraints={board} dragElastic={0.15} whileDrag={{ scale: 1.04, zIndex: 5 }}>
            <span className="peel" aria-hidden="true">{m.kind}</span>
            <h2 lang={m.tamil ? 'ta' : undefined}>{m.tamil || m.name}</h2>
            {m.tamil && <p className="translit">{m.name}</p>}
            <p className="tagline" lang={m.id === 'cintanai-cerukai' ? 'ta' : undefined}>{m.tagline}</p>
            <p className="pol-meta">{feeText(m)} per entry</p>
            <Link to={routeFor(m)} className="pol-link">Rules and topics<span className="sr-only"> for {m.name}</span> →</Link>
          </motion.article>
        ))}
      </div>
      <Section className="rules-book" label="Meraki general rules">
        <h2>General rules</h2>
        <Book />
      </Section>
    </Page>
  )
}

export function AllEventsList({ events }: { events: AxonEvent[] }) {
  return <ul className="event-list">{events.map((e, i) => <EventRow key={e.id} e={e} index={i} />)}</ul>
}
