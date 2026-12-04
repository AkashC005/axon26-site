// Windows of the cover building (brochure p1), measured on the cover art and normalised 0–1
// (x, y from the top-left, w, h). Each window opens one world of the festival.
export type Win = { x: number; y: number; w: number; h: number; label: string; to: string; scene: string }

const P = (x: number, y: number, w: number, h: number) => ({ x: x / 495, y: y / 700, w: w / 495, h: h / 700 })

export const WINDOWS: Win[] = [
  { ...P(45, 62, 102, 65), label: 'Workshops', to: '/workshops', scene: 'A doctor at the microscope' },
  { ...P(201, 62, 110, 65), label: 'Quizardry', to: '/quiz', scene: 'Two players across a table' },
  { ...P(359, 62, 101, 65), label: 'Oratory', to: '/oratory', scene: 'A tiger at the microphone' },
  { ...P(45, 145, 102, 70), label: 'Scientific events', to: '/scientific', scene: 'A radiology reading room' },
  { ...P(201, 145, 107, 70), label: 'Meraki', to: '/meraki', scene: 'A painter at the easel' },
  { ...P(359, 145, 103, 70), label: 'Sherlocked', to: '/sherlocked', scene: 'A detective under a lamp' },
  { ...P(154, 450, 125, 98), label: 'Conference', to: '/conference', scene: 'A speaker at the podium' },
  { ...P(393, 452, 70, 96), label: 'Schedule', to: '/schedule', scene: 'Someone peeking through the blinds' },
  { ...P(37, 575, 138, 98), label: 'Workshop: Stitch Perfect', to: '/events/stitch-perfect', scene: 'An operating theatre' },
  { ...P(196, 575, 115, 105), label: 'Registration', to: '/register', scene: 'Paramedics at the entrance' },
  { ...P(333, 575, 128, 105), label: 'Hospitality', to: '/hospitality', scene: 'A quiet room with plants and a bicycle' },
]

// Medallion (centre u, v from top, radius as a fraction of width)
export const MEDALLION = { u: 0.5333, v: 0.4613, r: 0.1778 }
export const ASPECT = 2480 / 3508
