import { Link } from 'react-router-dom'
import { useEffect } from 'react'
import './concepts.css'

// Development-only comparison page. It exists on the concepts branch, is not linked from any
// page, and is not part of the public site (main stays Version 1).
const V = [
  { v: 'New', to: '/cortex', name: 'Cortex — full site', shot: 'cortex', idea: 'The full AXON ’26 site built on prototype A: the cortex descent as hero, the programme set as the six cortical layers, logistics in the white matter.', look: 'Dusk tissue, teal neurons, bronze, Bodoni Moda' },
  { v: 'X·A', to: '/xa', name: 'Cortex (prototype)', shot: 'xa', idea: 'Experimental hero: the camera descends over a cortex-like landscape, past bronze letters, into a forest of neurons.', look: 'Dusk tissue, bronze, Bodoni Moda' },
  { v: 'X·B', to: '/xb', name: 'Paper City (prototype)', shot: 'xb', idea: 'Experimental hero: the institute on the brochure cover rises off the page; day turns to night and the camera enters a lit window.', look: 'Desk, paper, miniature, tilt-shift' },
  { v: 'X·C', to: '/xc', name: 'Foundry (prototype)', shot: 'xc', idea: 'Experimental hero: liquid chrome melts into bronze fragments that cast the AXON emblem, then burst into the programme.', look: 'Chrome, bronze, giant Bodoni type' },
  { v: 'A', to: '/ca', name: 'Bronze & Anatomy', shot: 'ca', idea: 'Cinematic, scroll-only site: a bronze brain and the medallion under raking light, with every section in plain HTML.', look: 'Midnight, bronze, champagne, Bodoni Moda' },
  { v: 'B', to: '/cb', name: 'The White Exhibition', shot: 'cb', idea: 'A daylit gallery of porcelain anatomy; each section is hung like a room with a wall label.', look: 'Ivory plaster, moving sunlight, Instrument Serif' },
  { v: 'C', to: '/cc', name: 'The Living Brochure', shot: 'cc', idea: 'The brochure’s own art as a lit paper diorama; each section wears its chapter colour.', look: 'Brochure colours, paper prints, Gloock' },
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
        <p>A, B and C are the cinematic, scroll-only concepts: a real-time 3D hero, then every section as a normal page. Versions 2 to 7 are the earlier interactive directions. Version 1 is the live site.</p>
      </header>
      <ol className="vs-grid">
        {V.map((x) => (
          <li key={x.v}>
            <Link to={x.to} className="vs-card">
              <img src={`assets/concepts/shot-${x.shot}.jpg`} alt={`${x.name} homepage`} loading="lazy" width={1280} height={760} />
              <span className="vs-n">{typeof x.v === 'number' ? `V${x.v}` : x.v}</span>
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
