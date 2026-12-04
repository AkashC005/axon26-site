import { Link } from 'react-router-dom'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useWorld, TOD_ORDER, TOD_LABEL, type RoomId } from './state'
import { DESTS } from './terrain'
import { input, STATIONS } from './CameraRig'
import { arrivalClock, camInfo, useLoad } from './World'
import { ROOM_VIEWS } from './rooms/views'
import { useAxon, type Quality } from '../store'
import { EVENT, DAYS, WORKSHOPS, QUIZZES, SHERLOCKED, CONFERENCE, SCIENTIFIC, ORATORY, MERAKI, HOSPITALITY, CATEGORIES, feeText, routeFor, type AxonEvent } from '../data/axon'
import { when } from '../ui/kit'
import { startAudio, stopAudio } from './audio'

// ---------------------------------------------------------------------------------------
// What each room holds, as plain HTML. The 3D scene never carries information on its own.
const ROOM_INFO: Record<RoomId, { title: string; sub: string; route: string; events: AxonEvent[]; exhibits: [string, string][] }> = {
  hall: { title: 'The Concourse', sub: 'Eight destinations around the central court (brochure p9).', route: '/concourse', events: [], exhibits: [['pedestal', 'The emblem']] },
  lab: { title: 'The Anatomy Laboratory', sub: `Workshops · ${WORKSHOPS.length} hands-on sessions`, route: '/workshops', events: WORKSHOPS, exhibits: [['brain', 'The brain'], ['heart', 'The heart'], ['xray', 'X-ray table'], ['jars', 'Workshop jars'], ['screens', 'Lab screens'], ['benches', 'Microscope benches']] },
  arcade: { title: 'The Retro Arcade', sub: 'Quizardry · Senior and Junior quiz', route: '/quiz', events: QUIZZES, exhibits: [['senior', 'Senior cabinet'], ['junior', 'Junior cabinet']] },
  noir: { title: 'The Diagnostic Mystery Wing', sub: 'Sherlocked · clinical escape room', route: '/sherlocked', events: [SHERLOCKED], exhibits: [['board', 'Evidence board'], ['desk', 'The desk'], ['drawer', 'The drawer']] },
  auditorium: { title: 'The Innovation Auditorium', sub: 'Conference', route: '/conference', events: CONFERENCE, exhibits: [['stage', 'The stage']] },
  museum: { title: 'The Research Museum', sub: 'Scientific events', route: '/scientific', events: SCIENTIFIC, exhibits: SCIENTIFIC.slice(0, 6).map((e, i) => ['case' + i, e.name] as [string, string]) },
  chamber: { title: 'The Diplomatic Chamber', sub: 'Oratory · MUN and Debate', route: '/oratory', events: ORATORY, exhibits: [['globe', 'The globe']] },
  gallery: { title: 'The Creative Gallery', sub: 'Meraki · online art and writing', route: '/meraki', events: MERAKI, exhibits: [['wall', 'The Polaroid wall'], ['book', 'The book']] },
  pavilion: { title: 'The Visitor Pavilion', sub: 'Hospitality, travel and stay', route: '/hospitality', events: [], exhibits: [['model', 'Campus model'], ['printer', 'Ticket printer'], ['boards', 'Travel, stay and food'], ['brochure', 'Brochure']] },
}

// Director sections, one per camera station.
function directorSections(): { id: string; kicker: string; title: string; body: ReactNode; action?: ReactNode }[] {
  const cat = (id: string) => CATEGORIES.find((c) => c.id === id)
  const enter = (id: string, label = 'Go inside') => <button className="hud-btn primary" onClick={() => { const W = useWorld.getState(); W.setMode('explore'); W.go(id, true) }}>{label}</button>
  const dest = (i: number, ev: AxonEvent[], extra?: string) => {
    const d = DESTS[i]
    return {
      id: d.id, kicker: d.world, title: d.title,
      body: <>
        <p>{d.id === 'hospitality' ? HOSPITALITY.food : (cat(d.cat)?.blurb ?? '')}{extra ? ' ' + extra : ''}</p>
        {ev.length > 0 && <ul className="dir-list">{ev.slice(0, 6).map((e) => <li key={e.id}><Link to={routeFor(e)}>{e.name}</Link><span>{when(e)}</span></li>)}{ev.length > 6 && <li><Link to={d.route}>and {ev.length - 6} more</Link></li>}</ul>}
      </>,
      action: <>{enter(d.id)}<Link className="hud-btn" to={d.route}>Read the page</Link></>,
    }
  }
  return [
    { id: 'arrive', kicker: EVENT.dates, title: 'AXON ’26', body: <p>{EVENT.kind} at {EVENT.host}, Coimbatore. Scroll to fly through the campus, or switch to Explore and move freely.</p> },
    { id: 'concourse', kicker: 'The central court', title: 'The Concourse', body: <p>A ring of colonnades around a still pool. Eight destinations open off it, one for each part of the programme.</p>, action: enter('hall', 'Enter the concourse') },
    dest(0, WORKSHOPS), dest(1, QUIZZES), dest(2, [SHERLOCKED]), dest(3, CONFERENCE), dest(4, SCIENTIFIC), dest(5, ORATORY), dest(6, MERAKI), dest(7, []),
    { id: 'neural', kicker: 'Inside the laboratory', title: 'From campus to cortex', body: <p>Under the laboratory roof is a brain in a glass chamber. Signals cross its cortex as you watch.</p>, action: enter('workshops', 'Go to the brain') },
    { id: 'plan', kicker: DAYS.map((d) => d.date).join(' · '), title: 'Plan your visit', body: <p>A delegate pass is needed for conference events and workshops. Registration and payment happen only on axonpsg.org. Check the official site to see whether registration is open.</p>, action: <><Link className="hud-btn primary" to="/register">How registration works</Link><Link className="hud-btn" to="/schedule">Schedule</Link></> },
  ]
}

// ---------------------------------------------------------------------------------------
function Minimap() {
  const me = useRef<SVGGElement>(null)
  useEffect(() => {
    let raf = 0
    const loop = () => { if (me.current) me.current.setAttribute('transform', `translate(${camInfo.x.toFixed(1)} ${camInfo.z.toFixed(1)}) rotate(${(-camInfo.yaw * 180 / Math.PI).toFixed(1)})`); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf)
  }, [])
  const go = useWorld((s) => s.go)
  return (
    <svg className="minimap" viewBox="-170 -170 340 340" role="group" aria-label="Map of the campus. Select a building to travel there.">
      <circle r="168" className="mm-ground" />
      <circle cx="270" cy="190" r="125" className="mm-water" />
      <path d="M42 0 H170" className="mm-path" />
      <circle r="63" className="mm-path" fill="none" />
      <circle r="42" className="mm-ring" /><circle r="27" className="mm-court" />
      {DESTS.map((d) => (
        <g key={d.id} transform={`translate(${d.x} ${d.z})`} className="mm-dest" role="button" tabIndex={0} aria-label={`${d.title}, ${d.world}`}
          onClick={() => go(d.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(d.id) } }}>
          <circle r="13" style={{ fill: d.color }} /><text y="27" textAnchor="middle">{d.title}</text>
        </g>))}
      <g ref={me} className="mm-me"><path d="M0 -9 L6 6 L0 3 L-6 6 Z" /></g>
    </svg>
  )
}

function Pad() {
  const hold = (k: keyof typeof input, v: number) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); (input as Record<string, number | boolean>)[k] = v; (e.target as Element).setPointerCapture(e.pointerId) },
    onPointerUp: () => { (input as Record<string, number | boolean>)[k] = 0 }, onPointerCancel: () => { (input as Record<string, number | boolean>)[k] = 0 },
  })
  return (
    <div className="pad" aria-label="Movement controls">
      <button aria-label="Forward" className="p-f" {...hold('f', 1)}>▲</button>
      <button aria-label="Left" className="p-l" {...hold('l', 1)}>◀</button>
      <button aria-label="Back" className="p-b" {...hold('b', 1)}>▼</button>
      <button aria-label="Right" className="p-r" {...hold('r', 1)}>▶</button>
      <button aria-label="Up" className="p-u" {...hold('u', 1)}>+</button>
      <button aria-label="Down" className="p-d" {...hold('d', 1)}>−</button>
    </div>
  )
}

function Settings({ onClose }: { onClose: () => void }) {
  const { quality, setQuality, reducedMotion, setReduced } = useAxon()
  const audio = useWorld((s) => s.audio), setAudio = useWorld((s) => s.setAudio)
  return (
    <div className="hud-sheet" role="dialog" aria-label="Settings">
      <fieldset><legend>Quality</legend>
        {(['cinematic', 'balanced', 'light'] as Quality[]).map((q) => <label key={q}><input type="radio" name="wq" checked={quality === q} onChange={() => setQuality(q)} /> {q === 'light' ? 'Lightweight' : q[0].toUpperCase() + q.slice(1)}</label>)}
      </fieldset>
      <label><input type="checkbox" checked={reducedMotion} onChange={(e) => setReduced(e.target.checked)} /> Reduce motion</label>
      <label><input type="checkbox" checked={audio} onChange={(e) => { setAudio(e.target.checked); if (e.target.checked) startAudio(); else stopAudio() }} /> Ambient sound (off until you turn it on)</label>
      <p className="hud-small">Explore: drag to look; W A S D or arrows to move; Q and E for height; Shift for speed. On touch, drag to look and use the pad.</p>
      <button className="hud-btn" onClick={onClose}>Done</button>
    </div>
  )
}

// ---------------------------------------------------------------------------------------
export default function Hud() {
  const W = useWorld()
  const { progress, active } = useLoad()
  const [started, setStarted] = useState(arrivalClock.playing || W.arrived)
  const [sheet, setSheet] = useState(false)
  const dirRef = useRef<HTMLDivElement>(null)
  const sections = useRef(directorSections()).current

  // director: the scroll position of the text column drives the camera
  useEffect(() => {
    const el = dirRef.current; if (!el || W.mode !== 'director') return
    const on = () => useWorld.getState().setStation((el.scrollTop / el.clientHeight) * (STATIONS.length - 1) / (sections.length - 1))
    el.addEventListener('scroll', on, { passive: true }); on()
    return () => el.removeEventListener('scroll', on)
  }, [W.mode, sections.length])

  useEffect(() => () => { arrivalClock.playing = false }, [])

  const start = () => { arrivalClock.playing = true; setStarted(true) }
  const skip = () => { arrivalClock.playing = false; const s = useWorld.getState(); s.setArrival(1); s.setArrived(true); s.setMode('explore'); s.request('hall') }
  const toMode = (m: 'director' | 'explore') => {
    const s = useWorld.getState()
    if (s.mode === 'arrival') { arrivalClock.playing = false; s.setArrival(1); s.setArrived(true) }
    if (m === 'director' && s.room) s.request('out')
    s.setMode(m)
    if (m === 'director') requestAnimationFrame(() => dirRef.current?.scrollTo({ top: 0 }))
  }
  const info = W.room ? ROOM_INFO[W.room] : null
  const jar = W.room === 'lab' && W.focus?.startsWith('jar') ? WORKSHOPS[+W.focus.slice(3)] : null
  const focusName = info && W.focus ? info.exhibits.find(([k]) => k === W.focus)?.[1] : null

  return (
    <div className={`hud mode-${W.mode}${W.room ? ' in-room' : ''}`}>
      <a href="#/classic" className="skip">Skip to the classic site</a>

      {active && progress < 100 && <div className="hud-load" role="status">Loading the campus · {Math.round(progress)}%</div>}

      <header className="hud-top">
        <Link to="/classic" className="hud-brand" aria-label="AXON ’26, classic site"><img src="assets/emblem.png" alt="" width="22" height="24" /> AXON<em>’26</em></Link>
        {W.mode !== 'arrival' && (
          <nav className="hud-modes" aria-label="View mode">
            <button aria-pressed={W.mode === 'director'} onClick={() => toMode('director')}>Director</button>
            <button aria-pressed={W.mode === 'explore'} onClick={() => toMode('explore')}>Explore</button>
            <Link to="/classic">Classic</Link>
          </nav>
        )}
        <div className="hud-right">
          <div className="hud-tod" role="radiogroup" aria-label="Time of day">
            {TOD_ORDER.map((t) => <button key={t} role="radio" aria-checked={W.tod === t} onClick={() => W.setTod(t)}>{TOD_LABEL[t]}</button>)}
          </div>
          <button className="hud-icon" aria-label="Settings" aria-expanded={sheet} onClick={() => setSheet((s) => !s)}>⚙</button>
        </div>
      </header>
      {sheet && <Settings onClose={() => setSheet(false)} />}

      {/* arrival */}
      {W.mode === 'arrival' && !started && (
        <section className="hud-arrive" aria-labelledby="ar-t">
          <p className="hud-kicker">{EVENT.dates} · {EVENT.host}, Coimbatore</p>
          <h1 id="ar-t">AXON ’26</h1>
          <p className="hud-lede">{EVENT.kind}. A campus in the foothills of the Western Ghats, built to hold the programme.</p>
          <div className="hud-row">
            <button className="hud-btn primary" onClick={start}>Fly in</button>
            <button className="hud-btn" onClick={skip}>Skip to the concourse</button>
            <Link className="hud-btn ghost" to="/classic">Classic site</Link>
          </div>
        </section>
      )}
      {W.mode === 'arrival' && started && (
        <div className="hud-arrive-bar">
          <span>{W.arrival < 0.35 ? 'Over the foothills' : W.arrival < 0.7 ? 'Down the palm avenue' : 'Into the courtyard'}</span>
          <button className="hud-btn" onClick={skip}>Skip</button>
        </div>
      )}

      {/* director */}
      {W.mode === 'director' && !W.room && (
        <div className="dir-scroll" ref={dirRef} tabIndex={0} aria-label="Guided tour. Scroll to move through the campus.">
          {sections.map((s, i) => (
            <section key={s.id} className="dir-sec" aria-labelledby={'ds-' + i}>
              <div className="dir-card">
                <p className="hud-kicker">{s.kicker}</p>
                <h2 id={'ds-' + i}>{s.title}</h2>
                {s.body}
                {s.action && <div className="hud-row">{s.action}</div>}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* explore, outdoors */}
      {W.mode === 'explore' && !W.room && (
        <>
          <nav className="hud-dests" aria-label="Destinations">
            {DESTS.map((d) => <button key={d.id} onClick={() => W.go(d.id, true)}><i style={{ background: d.color }} />{d.title}</button>)}
          </nav>
          <div className="hud-tools">
            <Minimap />
            <div className="hud-col">
              <button className="hud-btn" onClick={() => W.request('hall')}>Enter the concourse</button>
              <button className="hud-btn" onClick={() => W.go('concourse')}>Reset view</button>
            </div>
          </div>
          <Pad />
        </>
      )}

      {/* inside a room */}
      {info && W.mode !== 'director' && (
        <aside className="hud-room" aria-labelledby="room-t">
          <p className="hud-kicker">{info.sub}</p>
          <h2 id="room-t">{jar ? jar.name : focusName ?? info.title}</h2>
          {jar ? (
            <div className="hud-detail">
              <p className="hud-small">{jar.kind}{jar.tagline ? ` · ${jar.tagline}` : ''}</p>
              <p>{when(jar)}</p>
              <p>{feeText(jar)}{jar.slots ? ` · ${jar.slots} seats` : ''}</p>
              <Link className="hud-btn primary" to={routeFor(jar)}>Full details</Link>
            </div>
          ) : (
            <>
              <div className="hud-chips" role="group" aria-label="Look at">
                {info.exhibits.map(([k, label]) => <button key={k} aria-pressed={W.focus === k} onClick={() => W.setFocus(W.focus === k ? null : k)}>{label}</button>)}
                {W.room === 'lab' && <button aria-pressed={false} onClick={() => W.setFocus('jar0')}>First workshop</button>}
              </div>
              {info.events.length > 0 && (
                <ul className="hud-events">
                  {info.events.map((e, i) => <li key={e.id}><Link to={routeFor(e)}>{e.name}</Link><span>{when(e)}</span>{W.room === 'lab' && <button className="hud-link" onClick={() => W.setFocus('jar' + i)}>Show jar</button>}</li>)}
                </ul>
              )}
              {W.room === 'hall' && <ul className="hud-events">{DESTS.map((d) => <li key={d.id}><button className="hud-link" onClick={() => W.request(d.room as RoomId)}>{d.title}</button><span>{d.world}</span></li>)}</ul>}
              {W.room === 'pavilion' && <p className="hud-small">{HOSPITALITY.food} Stay: {HOSPITALITY.stay[1]}</p>}
            </>
          )}
          <div className="hud-row">
            {W.focus && <button className="hud-btn" onClick={() => W.setFocus(null)}>Back</button>}
            {W.room !== 'hall' && <button className="hud-btn" onClick={() => W.request('hall')}>Return to the concourse</button>}
            <button className="hud-btn" onClick={() => W.request('out')}>Step outside</button>
            <Link className="hud-btn ghost" to={info.route}>Read the page</Link>
          </div>
        </aside>
      )}
      {W.room && ROOM_VIEWS[W.room] && <p className="hud-hint" aria-hidden="true">Drag to look around · scroll to move closer</p>}
    </div>
  )
}
