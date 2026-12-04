import { Link } from 'react-router-dom'
import { Suspense, lazy, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useAxon, hasWebGL } from '../store'
import { WINDOWS, ASPECT } from '../three/building'
import { CATEGORIES, EVENT, WORKSHOPS, ALL_EVENTS, MERAKI } from '../data/axon'
import { Btn, Magnetic, Page, Section, Src } from '../ui/kit'

gsap.registerPlugin(ScrollTrigger)
const BuildingScene = lazy(() => import('../three/BuildingScene'))

function Building() {
  const setHover = useAxon((s) => s.setHoverWindow)
  return (
    <div className="building" style={{ aspectRatio: `${ASPECT}` }}>
      {hasWebGL ? (
        <Suspense fallback={<img className="building-img" src="assets/building-sm.jpg" alt="" />}>
          <BuildingScene />
        </Suspense>
      ) : (
        <img className="building-img" src="assets/building.jpg" alt="" />
      )}
      <ul className="windows" aria-label="Windows of the building: each opens a part of the festival">
        {WINDOWS.map((w, i) => (
          <li key={w.label} style={{ left: `${w.x * 100}%`, top: `${w.y * 100}%`, width: `${w.w * 100}%`, height: `${w.h * 100}%` }}>
            <Link to={w.to} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(-1)} onFocus={() => setHover(i)} onBlur={() => setHover(-1)}>
              <span className="win-tag">{w.label}</span>
              <span className="sr-only">: {w.scene}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Signature effect O: a light switch turns the building from day to night (signature N). */
function LightSwitch() {
  const night = useAxon((s) => s.night)
  const setNight = useAxon((s) => s.setNight)
  const on = night > 0.5
  return (
    <button className={`switch-plate ${on ? 'on' : ''}`} role="switch" aria-checked={on} onClick={() => setNight(on ? 0 : 1)}>
      <span className="toggle" aria-hidden="true"><span /></span>
      <span>{on ? 'Night: lamps on' : 'Day: lamps off'}</span>
    </button>
  )
}

function Journey() {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useAxon((s) => s.reducedMotion)
  useEffect(() => {
    const el = ref.current; if (!el || reduced) return
    const path = el.querySelector<SVGPathElement>('.axon-path')!
    const len = path.getTotalLength()
    gsap.set(path, { strokeDasharray: len, strokeDashoffset: len })
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: '+=180%', scrub: 0.6, pin: el.querySelector('.journey-stage'), anticipatePin: 1 } })
      tl.to(path, { strokeDashoffset: 0, ease: 'none', duration: 3 }, 0)
      el.querySelectorAll('.j-node').forEach((n, i) => tl.fromTo(n, { opacity: 0.15, y: 18 }, { opacity: 1, y: 0, duration: 0.5 }, 0.3 + i * 0.85))
    }, el)
    return () => ctx.revert()
  }, [reduced])
  const days = [
    { d: 'May 21', h: 'Day 1 · Hands on', t: 'Fifteen workshops run through the day, from neurology to community medicine, while the MUN opens its first session.' },
    { d: 'May 22', h: 'Day 2 · The conference', t: 'Inauguration and the panel discussion, CV building, the Junior Quiz, presentations, more workshops and the MUN’s second day.' },
    { d: 'May 23', h: 'Day 3 · The finals', t: 'The surgery symposium, Sherlocked, the Debate, the expert talk, the Senior Quiz finals, then the valedictory ceremony.' },
  ]
  return (
    <section className="journey" ref={ref} aria-label="The three days">
      <div className="journey-stage">
        <svg className="journey-svg" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true">
          <path className="axon-ghost" d="M0 220 C 140 120, 220 320, 360 210 S 600 90, 640 200 S 860 330, 960 190 S 1130 120, 1200 160" />
          <path className="axon-path" d="M0 220 C 140 120, 220 320, 360 210 S 600 90, 640 200 S 860 330, 960 190 S 1130 120, 1200 160" />
        </svg>
        <div className="journey-grid">
          {days.map((d) => (
            <article key={d.d} className="j-node">
              <p className="j-date">{d.d}</p>
              <h3>{d.h}</h3>
              <p>{d.t}</p>
            </article>
          ))}
        </div>
        <p className="journey-cta"><Link to="/schedule">See the full schedule →</Link></p>
      </div>
    </section>
  )
}

function Worlds() {
  return (
    <Section className="worlds" label="Worlds of AXON">
      <div className="sec-head">
        <h2>Seven worlds, one building</h2>
        <p>Every section of the brochure has its own room. Step into one.</p>
      </div>
      <ul className="world-grid">
        {CATEGORIES.map((c) => (
          <li key={c.id}>
            <Link to={c.route} className="portal">
              <span className="portal-art" style={{ backgroundImage: `url(assets/covers/${c.cover}.jpg)` }} aria-hidden="true" />
              <span className="portal-body">
                <span className="portal-title">{c.title}</span>
                <span className="portal-blurb">{c.blurb}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  )
}

export default function Home() {
  const counts = [
    { n: WORKSHOPS.length, l: 'workshops' },
    { n: ALL_EVENTS.length - WORKSHOPS.length - MERAKI.length, l: 'quizzes, talks, presentations and oratory events' },
    { n: MERAKI.length, l: 'online Meraki events' },
  ]
  return (
    <Page className="home" label="Home">
      <section className="hero">
        <div className="hero-copy" data-enter>
          <p className="kicker">PSG Institute of Medical Sciences and Research presents · the {EVENT.edition}</p>
          <Magnetic text="AXON ’26" className="hero-title" />
          <p className="hero-theme"><span>Theme</span> {EVENT.theme}</p>
          <p className="hero-date">May <b>21</b> · <b>22</b> · <b>23</b>, 2026 <span>· {EVENT.kind}</span></p>
          <div className="hero-cta">
            <Btn to="/concourse">Enter the Concourse</Btn>
            <Btn to="/schedule" kind="ghost">Three-day schedule</Btn>
          </div>
          <LightSwitch />
          <p className="hint">Each lit window is a door. Hover or tab through them.</p>
        </div>
        <Building />
      </section>

      <Section className="intro" label="About">
        <p className="intro-line">“{EVENT.line}”</p>
        <ul className="counts">
          {counts.map((c) => <li key={c.l}><b>{c.n}</b><span>{c.l}</span></li>)}
        </ul>
        <p className="status-note">Dates, fees and slots on this site are copied from the brochure. Check <a href="https://www.axonpsg.org" target="_blank" rel="noreferrer">axonpsg.org</a> to see whether registration is open. <Src p={2} /></p>
      </Section>

      <Journey />
      <Worlds />
    </Page>
  )
}
