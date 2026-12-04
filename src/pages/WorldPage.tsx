import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { hasWebGL } from '../store'
import { CATEGORIES, EVENT } from '../data/axon'
import { stopAudio } from '../world/audio'

const World = lazy(() => import('../world/World'))
const Hud = lazy(() => import('../world/Hud'))

const STILLS = ['arrival', 'concourse', 'lab', 'night']

// Without WebGL the world is shown as still renders of the same scene, and every link
// leads to the classic pages, which hold all of the information.
function Stills() {
  return (
    <main id="main" className="stills">
      <h1>AXON ’26</h1>
      <p>{EVENT.kind} · {EVENT.dates}. This device can’t show the 3D campus, so here are still renders of it. All information is on the classic site.</p>
      <div className="stills-grid">{STILLS.map((s) => <img key={s} src={`assets/world/stills/${s}.jpg`} alt={`Render of the AXON campus: ${s}`} loading="lazy" />)}</div>
      <ul className="stills-links">{CATEGORIES.map((c) => <li key={c.id}><Link to={c.route}>{c.title}</Link></li>)}<li><Link to="/classic">Classic site</Link></li></ul>
    </main>
  )
}

// If anything in the 3D scene fails (a blocked feature, a lost GPU), show the still renders
// instead of an empty page. All the information stays reachable either way.
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) { console.error('3D campus failed, showing stills instead:', e) }
  render() { return this.state.failed ? <Stills /> : this.props.children }
}

export default function WorldPage() {
  useEffect(() => { document.body.classList.add('in-world'); return () => { document.body.classList.remove('in-world'); stopAudio() } }, [])
  if (!hasWebGL) return <Stills />
  return (
    <main id="main" className="world">
      <h1 className="sr-only">AXON ’26: the 3D campus</h1>
      <Guard>
        <Suspense fallback={<div className="hud-load" role="status">Loading the campus…</div>}>
          <World />
          <Hud />
        </Suspense>
      </Guard>
    </main>
  )
}
