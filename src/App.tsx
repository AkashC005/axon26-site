import { HashRouter, Route, Routes } from 'react-router-dom'
import Shell from './ui/Shell'
import Home from './pages/Home'
import WorldPage from './pages/WorldPage'
import { Conference, Meraki, Oratory, Quiz, Scientific, Sherlocked, Workshops } from './pages/Worlds'
import { EventDetail, Itinerary, Schedule } from './pages/Plan'
import { About, Brochure, Concourse, Contacts, Faculty, Hospitality, Notes, PSG, Points, Register } from './pages/Info'
import NotFound from './pages/NotFound'
import { lazy, Suspense } from 'react'

// Concept prototypes (concepts branch only). Not linked from the public site.
const V2 = lazy(() => import('./concepts/neural'))
const V3 = lazy(() => import('./concepts/museum'))
const V4 = lazy(() => import('./concepts/archipelago'))
const V5 = lazy(() => import('./concepts/brochure'))
const V6 = lazy(() => import('./concepts/machine'))
const V7 = lazy(() => import('./concepts/matter'))
const Versions = lazy(() => import('./concepts/Versions'))
// Cinematic concepts (cinematic branch). Dev previews only; /studio renders their stills.
const CA = lazy(() => import('./cinematic/ConceptA'))
const CB = lazy(() => import('./cinematic/ConceptB'))
const CC = lazy(() => import('./cinematic/ConceptC'))
const Studio = lazy(() => import('./cinematic/Studio'))
// Experimental hero prototypes (cinematic branch). Dev previews only; /xs renders their stills.
const XPA = lazy(() => import('./xp/ProtoA'))
const SiteCortex = lazy(() => import('./xp/SiteCortex'))
const XPB = lazy(() => import('./xp/ProtoB'))
const XPC = lazy(() => import('./xp/ProtoC'))
const XStudio = lazy(() => import('./xp/XStudio'))
const C = (el: React.ReactNode) => <Suspense fallback={<div className="concept-loading" role="status">Loading…</div>}>{el}</Suspense>

export default function App() {
  return (
    <HashRouter>
      <Shell>
        <Routes>
          <Route path="/" element={<WorldPage />} />
          <Route path="/classic" element={<Home />} />
          <Route path="/v2" element={C(<V2 />)} />
          <Route path="/v3" element={C(<V3 />)} />
          <Route path="/v4" element={C(<V4 />)} />
          <Route path="/v5" element={C(<V5 />)} />
          <Route path="/v6" element={C(<V6 />)} />
          <Route path="/v7" element={C(<V7 />)} />
          <Route path="/versions" element={C(<Versions />)} />
          <Route path="/ca" element={C(<CA />)} />
          <Route path="/cb" element={C(<CB />)} />
          <Route path="/cc" element={C(<CC />)} />
          <Route path="/studio/:key" element={C(<Studio />)} />
          <Route path="/xa" element={C(<XPA />)} />
          <Route path="/cortex" element={C(<SiteCortex />)} />
          <Route path="/xb" element={C(<XPB />)} />
          <Route path="/xc" element={C(<XPC />)} />
          <Route path="/xs/:id/:p/:size" element={C(<XStudio />)} />
          <Route path="/concourse" element={<Concourse />} />
          <Route path="/about" element={<About />} />
          <Route path="/psgimsr" element={<PSG />} />
          <Route path="/workshops" element={<Workshops />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/sherlocked" element={<Sherlocked />} />
          <Route path="/scientific" element={<Scientific />} />
          <Route path="/conference" element={<Conference />} />
          <Route path="/oratory" element={<Oratory />} />
          <Route path="/meraki" element={<Meraki />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/itinerary" element={<Itinerary />} />
          <Route path="/faculty" element={<Faculty />} />
          <Route path="/points" element={<Points />} />
          <Route path="/hospitality" element={<Hospitality />} />
          <Route path="/register" element={<Register />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/brochure" element={<Brochure />} />
          <Route path="/notes" element={<Notes />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Shell>
    </HashRouter>
  )
}
