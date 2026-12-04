import { Link } from 'react-router-dom'
import { useEffect } from 'react'
import './concepts.css'

// Development-only comparison page. It exists on the concepts branch, is not linked from any
// page, and is not part of the public site (main stays Version 1).
const V = [
  { v: 1, to: '/', name: 'Campus (current site)', shot: 'classic', idea: 'The live AXON ’26 site: a walkable 3D campus with the full information pages.', look: 'Warm laterite campus, day to dusk' },
  { v: 2, to: '/v2', name: 'The Neural Universe', shot: 'neural', idea: 'A documentary journey through scales of the body, from brain to molecule.', look: 'Dark, bioluminescent, IBM Plex' },
  { v: 3, to: '/v3', name: 'The Museum of Tomorrow', shot: 'museum', idea: 'A monumental gallery; each category is an installation in its own room.', look: 'Travertine, bronze, Cormorant' },
  { v: 4, to: '/v4', name: 'The AXON Archipelago', shot: 'archipelago', idea: 'Eight floating islands, one miniature world per category; scroll to fly.', look: 'Sky, sea, sun moving to golden hour' },
  { v: 5, to: '/v5', name: 'The Living Brochure', shot: 'brochure', idea: 'A real book on a desk: pages curl, pop-ups stand up, a slip prints.', look: 'Bookcloth, paper, Libre Caslon' },
  { v: 6, to: '/v6', name: 'The AXON Machine', shot: 'machine', idea: 'A kinetic sculpture around the emblem; each mechanism opens a category.', look: 'Bronze, glass, star chart, Cinzel' },
  { v: 7, to: '/v7', name: 'Beyond Matter', shot: 'matter', idea: 'One form that morphs eight times, telling the theme as a transformation.', look: 'Liquid metal and glass, Geist' },
]

export default function Versions() {
  useEffect(() => { document.body.classList.add('in-concept'); document.title = 'AXON ’26 · Design versions (dev)'; return () => document.body.classList.remove('in-concept') }, [])
  return (
    <main className="vs">
      <header className="vs-h">
        <p className="vs-tag">Development preview · not public</p>
        <h1>AXON ’26 design versions</h1>
        <p>Seven directions side by side. Version 1 is the live site. Each concept has a 3D hero, its signature interaction, a scroll journey through all eight sections, and a working category view (tap any object or any “events” button).</p>
      </header>
      <ol className="vs-grid">
        {V.map((x) => (
          <li key={x.v}>
            <Link to={x.to} className="vs-card">
              <img src={`assets/concepts/shot-${x.shot}.jpg`} alt={`${x.name} homepage`} loading="lazy" width={1280} height={760} />
              <span className="vs-n">V{x.v}</span>
              <h2>{x.name}</h2>
              <p>{x.idea}</p>
              <p className="vs-look">{x.look}</p>
            </Link>
          </li>
        ))}
      </ol>
      <p className="vs-foot">Quality adapts to the device, reduced motion is respected, and every concept falls back to a still image without WebGL.</p>
    </main>
  )
}
