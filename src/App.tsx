import { HashRouter, Route, Routes } from 'react-router-dom'
import Shell from './ui/Shell'
import Home from './pages/Home'
import WorldPage from './pages/WorldPage'
import { Conference, Meraki, Oratory, Quiz, Scientific, Sherlocked, Workshops } from './pages/Worlds'
import { EventDetail, Itinerary, Schedule } from './pages/Plan'
import { About, Brochure, Concourse, Contacts, Faculty, Hospitality, Notes, PSG, Points, Register } from './pages/Info'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <HashRouter>
      <Shell>
        <Routes>
          <Route path="/" element={<WorldPage />} />
          <Route path="/classic" element={<Home />} />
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
