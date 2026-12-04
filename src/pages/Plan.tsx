import { Link, useParams } from 'react-router-dom'
import { Suspense, lazy, useMemo, useState } from 'react'
import { ALL_EVENTS, CEREMONIES, DAYS, EVENT, byId, evUrl, feeText, fmt, routeFor, toMin, type AxonEvent, type Category, type Session } from '../data/axon'
import { Btn, Kicker, OfficialLink, Page, People, Src, when } from '../ui/kit'
import { useAxon, hasWebGL } from '../store'
import NotFound from './NotFound'

const Specimen = lazy(() => import('../three/Specimen'))

export const CAT_COLOR: Record<Category, string> = {
  workshop: '#f0b45e', quiz: '#9fb7e8', sherlocked: '#c9a3d9', conference: '#e9dcc0', scientific: '#7aa6a0', oratory: '#e58f6f', meraki: '#d9c46a',
}
const CAT_NAME: Record<Category, string> = { workshop: 'Workshop', quiz: 'Quiz', sherlocked: 'Escape room', conference: 'Conference', scientific: 'Scientific', oratory: 'Oratory', meraki: 'Meraki' }

type Slot = { e: AxonEvent | null; name: string; s: Session; i: number; key: string; cat: Category | 'ceremony' }
const allSlots = (): Slot[] => [
  ...ALL_EVENTS.flatMap((e) => e.sessions.map((s, i) => ({ e, name: e.name, s, i, key: `${e.id}@${i}`, cat: e.category as Category }))),
  ...CEREMONIES.map((c, i) => ({ e: null, name: c.name, s: c.session, i, key: `ceremony@${i}`, cat: 'ceremony' as const })),
]
const overlap = (a: Session, b: Session) => a.day === b.day && toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end)

export function useConflicts() {
  const it = useAxon((s) => s.itinerary)
  return useMemo(() => {
    const chosen = allSlots().filter((x) => it.includes(x.key))
    const bad = new Set<string>()
    chosen.forEach((a, i) => chosen.forEach((b, j) => { if (i < j && overlap(a.s, b.s)) { bad.add(a.key); bad.add(b.key) } }))
    return { chosen, bad }
  }, [it])
}

/* ───────────── Schedule: the time dial + accessible table ───────────── */
const START = 8 * 60, END = 17 * 60
function Dial({ slots, focus, setFocus }: { slots: Slot[]; focus: string | null; setFocus: (k: string | null) => void }) {
  const cx = 200, cy = 200
  const ang = (m: number) => -Math.PI / 2 + ((m - START) / (END - START)) * Math.PI * 1.75 - Math.PI * 0.875 + Math.PI / 2
  // place 8am at ~ 7 o'clock and 5pm at ~ 5 o'clock (a 315° sweep)
  const a = (m: number) => Math.PI * 0.625 + ((m - START) / (END - START)) * Math.PI * 1.75
  const lanes = useMemo(() => {
    const res: { slot: Slot; lane: number }[] = []
    const ends: number[] = []
    ;[...slots].sort((x, y) => toMin(x.s.start) - toMin(y.s.start)).forEach((slot) => {
      let lane = ends.findIndex((e) => e <= toMin(slot.s.start)); if (lane === -1) { lane = ends.length; ends.push(0) }
      ends[lane] = toMin(slot.s.end); res.push({ slot, lane })
    })
    return { res, n: ends.length }
  }, [slots])
  void ang
  const R0 = 70, step = Math.min(10, 120 / Math.max(1, lanes.n))
  const arc = (r: number, m0: number, m1: number) => {
    const a0 = a(m0), a1 = a(m1), large = a1 - a0 > Math.PI ? 1 : 0
    return `M ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}`
  }
  return (
    <svg className="dial" viewBox="-30 -30 460 460" aria-hidden="true">
      <circle cx={cx} cy={cy} r={R0 - 14} className="dial-core" />
      {Array.from({ length: 10 }, (_, h) => {
        const m = START + h * 60, an = a(m), r1 = R0 + lanes.n * step + 8
        return <g key={h}><line x1={cx + (R0 - 8) * Math.cos(an)} y1={cy + (R0 - 8) * Math.sin(an)} x2={cx + r1 * Math.cos(an)} y2={cy + r1 * Math.sin(an)} className="tick" />
          <text x={cx + (r1 + 14) * Math.cos(an)} y={cy + (r1 + 14) * Math.sin(an)} className="tick-label">{fmt(`${8 + h}:00`).replace(' ', '')}</text></g>
      })}
      {lanes.res.map(({ slot, lane }) => (
        <path key={slot.key} d={arc(R0 + lane * step, toMin(slot.s.start), toMin(slot.s.end))}
          className={`arc ${focus === slot.key ? 'on' : ''} ${focus && focus !== slot.key ? 'dim' : ''}`}
          stroke={slot.cat === 'ceremony' ? '#ffffff' : CAT_COLOR[slot.cat]} strokeWidth={Math.max(3, step - 3)}
          onPointerEnter={() => setFocus(slot.key)} onPointerLeave={() => setFocus(null)} />
      ))}
      <text x={cx} y={cy - 4} className="dial-day">8 am</text>
      <text x={cx} y={cy + 16} className="dial-sub">to 5 pm</text>
    </svg>
  )
}

export function Schedule() {
  const [day, setDay] = useState<1 | 2 | 3>(1)
  const [focus, setFocus] = useState<string | null>(null)
  const it = useAxon((s) => s.itinerary)
  const toggle = useAxon((s) => s.toggle)
  const slots = useMemo(() => allSlots().filter((x) => x.s.day === day).sort((a, b) => toMin(a.s.start) - toMin(b.s.start) || a.name.localeCompare(b.name)), [day])
  return (
    <Page className="schedule" label="Schedule">
      <header className="world-head">
        <Kicker>Schedule · three days on one dial</Kicker>
        <h1>The programme</h1>
        <p className="lede">Each arc is one session, from 8 am to 5 pm. The table below lists the same sessions. Add any of them to your plan; overlaps are flagged. Meraki is online, with submissions closing 8 May. <Src p="10–12" /></p>
      </header>
      <div className="seg day-tabs" role="tablist" aria-label="Day">
        {DAYS.map((d) => <button key={d.n} role="tab" aria-selected={day === d.n} onClick={() => setDay(d.n as 1 | 2 | 3)}>{d.date} <span>Day {d.n}</span></button>)}
      </div>
      <div className="sched-grid">
        <div className="dial-wrap">
          <Dial slots={slots} focus={focus} setFocus={setFocus} />
          <ul className="legend">{(Object.keys(CAT_COLOR) as Category[]).filter((c) => c !== 'meraki').map((c) => <li key={c}><i style={{ background: CAT_COLOR[c] }} />{CAT_NAME[c]}</li>)}<li><i style={{ background: '#fff' }} />Ceremony</li></ul>
        </div>
        <table className="sched-table">
          <caption className="sr-only">Sessions on {DAYS[day - 1].date}</caption>
          <thead><tr><th scope="col">Time</th><th scope="col">Session</th><th scope="col">Type</th><th scope="col"><span className="sr-only">Plan</span></th></tr></thead>
          <tbody>
            {slots.map((x) => (
              <tr key={x.key} className={focus === x.key ? 'on' : ''} onPointerEnter={() => setFocus(x.key)} onPointerLeave={() => setFocus(null)}>
                <td className="t">{fmt(x.s.start)}–{fmt(x.s.end)}</td>
                <th scope="row">{x.e ? <Link to={routeFor(x.e)}>{x.name}</Link> : x.name}{x.s.label && <small> · {x.s.label}</small>}</th>
                <td><i className="dot" style={{ background: x.cat === 'ceremony' ? '#fff' : CAT_COLOR[x.cat] }} />{x.cat === 'ceremony' ? 'Ceremony' : x.e!.kind}</td>
                <td>{x.e && <button className="add" aria-pressed={it.includes(x.key)} onClick={() => toggle(x.key)}>{it.includes(x.key) ? 'Added' : 'Add'}<span className="sr-only"> {x.name}{x.s.label ? ` (${x.s.label})` : ''}</span></button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  )
}

/* ───────────── Itinerary ───────────── */
function ics(chosen: Slot[]) {
  const pad = (n: number) => String(n).padStart(2, '0')
  const dt = (iso: string, t: string) => `${iso.replace(/-/g, '')}T${t.replace(':', '')}00`
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AXON26 companion//EN']
  chosen.forEach((c, i) => {
    const iso = DAYS[c.s.day - 1].iso
    lines.push('BEGIN:VEVENT', `UID:axon26-${c.key}-${i}@companion`, `DTSTAMP:20260101T000000Z`, `DTSTART;TZID=Asia/Kolkata:${dt(iso, c.s.start)}`, `DTEND;TZID=Asia/Kolkata:${dt(iso, c.s.end)}`, `SUMMARY:${c.name}${c.s.label ? ` (${c.s.label})` : ''} · AXON '26`, `LOCATION:${EVENT.address.replace(/,/g, '\\,')}`, 'END:VEVENT')
  })
  lines.push('END:VCALENDAR'); void pad
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }))
  const a = document.createElement('a'); a.href = url; a.download = 'axon26-my-plan.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Itinerary() {
  const { chosen, bad } = useConflicts()
  const toggle = useAxon((s) => s.toggle)
  const clear = useAxon((s) => s.clear)
  return (
    <Page className="itinerary" label="My plan">
      <header className="world-head">
        <Kicker>My plan · saved in this browser only</Kicker>
        <h1>Your three days</h1>
        <p className="lede">A personal planner. It does not register you for anything: registration happens only on <a href="https://www.axonpsg.org" target="_blank" rel="noreferrer">axonpsg.org</a>.</p>
      </header>
      {chosen.length === 0 ? (
        <div className="empty">
          <p>Nothing here yet. Add sessions from the schedule or from any event page.</p>
          <Btn to="/schedule">Open the schedule</Btn>
        </div>
      ) : (
        <>
          {bad.size > 0 && <p className="warn" role="status">{bad.size} sessions overlap. They are marked below.</p>}
          {DAYS.map((d) => {
            const list = chosen.filter((c) => c.s.day === d.n).sort((a, b) => toMin(a.s.start) - toMin(b.s.start))
            if (!list.length) return null
            return (
              <section key={d.n} className="it-day" aria-label={d.date}>
                <h2>{d.date} <span>Day {d.n}</span></h2>
                <ul>
                  {list.map((c) => (
                    <li key={c.key} className={bad.has(c.key) ? 'clash' : ''}>
                      <span className="t">{fmt(c.s.start)}–{fmt(c.s.end)}</span>
                      <span className="n">{c.e ? <Link to={routeFor(c.e)}>{c.name}</Link> : c.name}{c.s.label && <small> · {c.s.label}</small>}{bad.has(c.key) && <b className="clash-tag">Overlaps</b>}</span>
                      <button className="add" onClick={() => toggle(c.key)}>Remove<span className="sr-only"> {c.name}</span></button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
          <div className="it-actions">
            <Btn onClick={() => ics(chosen)}>Download calendar file (.ics)</Btn>
            <Btn kind="ghost" onClick={() => window.print()}>Print</Btn>
            <Btn kind="ghost" onClick={clear}>Clear plan</Btn>
          </div>
        </>
      )}
    </Page>
  )
}

/* ───────────── Event detail ───────────── */
export function EventDetail() {
  const { id = '' } = useParams()
  const e = byId(id)
  const it = useAxon((s) => s.itinerary)
  const toggle = useAxon((s) => s.toggle)
  const { chosen } = useConflicts()
  if (!e) return <NotFound />
  const clashWith = (s: Session, key: string) => chosen.filter((c) => c.key !== key && overlap(c.s, s)).map((c) => c.name)
  const back = { workshop: ['/workshops', 'Workshops'], quiz: ['/quiz', 'Quizardry'], sherlocked: ['/sherlocked', 'Sherlocked'], conference: ['/conference', 'Conference'], scientific: ['/scientific', 'Scientific'], oratory: ['/oratory', 'Oratory'], meraki: ['/meraki', 'Meraki'] }[e.category]
  return (
    <Page className={`detail cat-${e.category}`} label={e.name}>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to={back[0]}>{back[1]}</Link> <span aria-hidden="true">/</span> <span aria-current="page">{e.name}</span></nav>
      <div className="detail-grid">
        <div>
          <Kicker>{e.kind}</Kicker>
          <h1 lang={e.tamil ? 'ta' : undefined}>{e.tamil || e.name}</h1>
          {e.tamil && <p className="translit">{e.name}</p>}
          {e.tagline && <p className="tagline" lang={e.id === 'cintanai-cerukai' ? 'ta' : undefined}>“{e.tagline}”</p>}
          <dl className="facts big">
            <div><dt>When</dt><dd>{when(e)}</dd></div>
            {e.venue && <div><dt>Where</dt><dd>{e.venue}</dd></div>}
            <div><dt>Fee</dt><dd>{feeText(e)}{e.fee?.note && <><br /><small>{e.fee.note}</small></>}</dd></div>
            {e.slots && <div><dt>Slots</dt><dd>{e.slots}</dd></div>}
            {e.eligibility && <div><dt>Who can enter</dt><dd>{e.eligibility}</dd></div>}
            {e.team && <div><dt>Team</dt><dd>{e.team}</dd></div>}
            {e.prize && <div><dt>Prize</dt><dd>{e.prize}</dd></div>}
            {e.deadline && <div><dt>Deadline</dt><dd>{e.deadline}</dd></div>}
          </dl>
          {e.points && <><h2>What you will do</h2><ul className="points">{e.points.map((p) => <li key={p}>{p}</li>)}</ul></>}
          {e.rules && <><h2>{e.category === 'meraki' ? 'Topics and rules' : 'Format and rules'}</h2><ul className="points">{e.rules.map((p) => <li key={p} lang={/[஀-௿]/.test(p) ? 'ta' : undefined}>{p}</li>)}</ul></>}
          <h2>Coordinators</h2>
          <People people={e.people} />
          <p className="src-line">Source: AXON ’26 brochure, page {e.page}. <Link to="/notes">Brochure notes</Link></p>
        </div>
        <aside className="detail-side">
          {e.form && hasWebGL && <Suspense fallback={<div className="specimen" />}><Specimen form={e.form} tint={CAT_COLOR[e.category]} label={`Rotating X-ray specimen for ${e.name}`} /></Suspense>}
          {e.sessions.length > 0 && (
            <div className="plan-box">
              <h2>Add to my plan</h2>
              {e.sessions.map((s, i) => {
                const key = `${e.id}@${i}`, on = it.includes(key), clash = clashWith(s, key)
                return (
                  <div key={key} className="plan-row">
                    <button className="add" aria-pressed={on} onClick={() => toggle(key)}>{on ? 'Added' : 'Add'}<span className="sr-only"> {e.name} {s.label || ''}</span></button>
                    <span>{DAYS[s.day - 1].date}, {fmt(s.start)}–{fmt(s.end)}{s.label && ` · ${s.label}`}{s.slug && s.slug !== e.slug && <> · <a href={evUrl(s.slug)} target="_blank" rel="noreferrer">register this batch</a></>}</span>
                    {clash.length > 0 && <p className="warn small">Overlaps with {clash.join(', ')}</p>}
                  </div>
                )
              })}
              <Link to="/itinerary">View my plan →</Link>
            </div>
          )}
          <div className="reg-box">
            <p>{e.category === 'meraki' ? 'Meraki entries do not need a delegate pass.' : e.category === 'scientific' ? 'Abstracts do not need a delegate pass; finalists do.' : 'This event needs a delegate pass.'}</p>
            <OfficialLink e={e} />
            <p className="small">Registration and payment happen on the official site. Check there whether registration is open.</p>
          </div>
        </aside>
      </div>
    </Page>
  )
}
