// AXON '26 — every fact below is transcribed from the official brochure (axon26-brochure.pdf).
// `page` is the brochure page number. Nothing here is invented; where the brochure
// contradicts itself the conflict is recorded in DISCREPANCIES instead of being "fixed".

export const SITE = 'https://www.axonpsg.org'
export const evUrl = (slug: string) => `${SITE}/event-details/${slug}`

export const EVENT = {
  name: "AXON '26",
  edition: '15th edition',
  theme: 'Redefining Care: Medicine in the Age of Innovation',
  kind: 'National Level Undergraduate Medical Conference',
  dates: 'May 21 | 22 | 23, 2026',
  host: 'PSG Institute of Medical Sciences and Research',
  hostShort: 'PSGIMS&R',
  line: 'Whether you want to lead, learn or live: this is where everything meets!',
  address: 'PSG Institute of Medical Sciences & Research, Peelamedu, Coimbatore-641004',
  whatsapp: 'https://chat.whatsapp.com/EivnqcxeNizAPwCIMEz1wh?mode=gi_t',
  delegatePass: evUrl('delegate-pass-1'),
  brochure: 'assets/axon26-brochure.pdf',
}

export const DAYS = [
  { n: 1, date: 'May 21', label: 'Thursday', iso: '2026-05-21' },
  { n: 2, date: 'May 22', label: 'Friday', iso: '2026-05-22' },
  { n: 3, date: 'May 23', label: 'Saturday', iso: '2026-05-23' },
] as const

export const ABOUT_PSG = {
  page: 2,
  facts: [
    'Established in 1985 under PSG & Sons Charities Trust, Peelamedu, Coimbatore.',
    'Affiliated with The Tamil Nadu Dr. M.G.R. Medical University.',
    'Recognised by the National Medical Commission (NMC).',
    '#7 among Tamil Nadu colleges in NIRF 2025.',
  ],
}

export type Category = 'workshop' | 'quiz' | 'sherlocked' | 'conference' | 'scientific' | 'oratory' | 'meraki'
export type Session = { day: 1 | 2 | 3; start: string; end: string; label?: string; slug?: string }
export type Person = { name: string; phone?: string }
export type Form = 'brain' | 'heart' | 'eye' | 'bone' | 'cell' | 'ear' | 'blood' | 'lung' | 'scope' | 'womb' | 'skin' | 'chart'

export type AxonEvent = {
  id: string
  name: string
  category: Category
  kind: string // e.g. "Neurology workshop"
  tagline?: string
  page: number
  slug?: string
  fee?: { early?: number; late?: number; flat?: number; note?: string }
  slots?: number
  sessions: Session[]
  people: Person[]
  points?: string[]
  rules?: string[]
  eligibility?: string
  team?: string
  prize?: string
  venue?: string
  deadline?: string
  form?: Form
  tamil?: string
}

const w = (
  id: string, name: string, specialty: string, page: number, tagline: string, slots: number,
  early: number, late: number, sessions: Session[], people: Person[], points: string[], form: Form, slug: string, note?: string,
): AxonEvent => ({ id, name, category: 'workshop', kind: `${specialty} workshop`, page, tagline, slots, fee: { early, late, note }, sessions, people, points, form, slug })

export const WORKSHOPS: AxonEvent[] = [
  w('neurologic', 'Neurologic', 'Neurology', 14, "Tuning to the brain's frequency: one waveform at a time", 30, 1000, 1200,
    [{ day: 1, start: '08:00', end: '17:00' }], [{ name: 'Suretha', phone: '9360334559' }, { name: 'Sujith M S', phone: '6374471323' }],
    ['Introduction to neurology and its sub-specialties', 'Basics of EEG, TCD, NCS, EMG and evoked potentials (P-100, BERA, SSEP)', 'Live demonstrations of EEG, TCD and NCS', 'Ward rounds', 'Visual case-based learning'], 'brain', 'neurologic-neurology-workshop'),
  w('decrypt-diagnose', 'Decrypt & Diagnose', 'Medicine', 15, 'From ECG traces to clear diagnoses', 40, 1200, 1400,
    [{ day: 1, start: '08:00', end: '17:00' }], [{ name: 'Gowtham S', phone: '9043056990' }, { name: 'Sounthariya', phone: '8667622164' }],
    ['ECG masterclass by a cardiologist with 30+ years of experience', 'Murmurs on mannequins', 'Hands-on ascitic tapping and lumbar puncture', 'Clinical diagnosis'], 'heart', 'decrypt-diagnose-medicine-workshop'),
  w('hemostasis', 'Hemostasis Demystified', 'Transfusion Medicine', 16, 'Hemostasis: the balance between bleeding and brilliance', 30, 800, 1000,
    [{ day: 1, start: '09:00', end: '13:00' }], [{ name: 'Shalin Kumar', phone: '8667341448' }, { name: 'Periyakaruppan', phone: '8754961639' }],
    ['Case discussion on bleeding disorders', 'Pre-analytical variables', 'Hands-on plasma tests', 'Platelet function test', 'Haematology lab and blood centre tour'], 'blood', 'heamostasis-demystified-transfusion-medicine-workshop'),
  {
    ...w('stitch-perfect', 'Stitch Perfect', 'Surgery', 17, 'Sharpening precision in every incision', 50, 1800, 2000,
      [{ day: 1, start: '08:00', end: '17:00', label: 'Day 1 batch', slug: 'stitch-perfect-surgery-workshop-day-1' }, { day: 2, start: '08:00', end: '17:00', label: 'Day 2 batch', slug: 'stitch-perfect-surgery-workshop-day-2' }],
      [{ name: 'Pradyut', phone: '8169155608' }, { name: 'Rakshana', phone: '8778142011' }],
      ['Suturing', 'Wound dressing', "Ryle's tube insertion", "Foley's catheterisation", 'Laparoscopic endotrainer', 'Short surgical procedure', 'Incision and drainage', 'Excision biopsy', 'ICD tube insertion'], 'scope', 'stitch-perfect-surgery-workshop-day-1'),
  },
  w('margins-markers', 'Margins and Markers', 'Oncology', 18, 'Fighting cancer – one clever cell at a time', 40, 1300, 1500,
    [{ day: 1, start: '08:00', end: '17:00' }], [{ name: 'Harshini S', phone: '8610703315' }, { name: 'Khavyassri P', phone: '9958787844' }],
    ['Chemotherapy preparation', 'Introduction to robotic surgery on the da Vinci simulator', 'Radiation oncology', 'Palliative care', 'Case discussions'], 'cell', 'margins-markers-oncology-workshop'),
  {
    ...w('image-in-focus', 'Image in Focus', 'Radiology', 19, 'Clarity through contrast', 20, 700, 900,
      [{ day: 1, start: '09:00', end: '12:00', label: 'Slot 1', slug: 'image-in-focus-radiology-workshop' }, { day: 1, start: '13:30', end: '16:30', label: 'Slot 2', slug: 'image-in-focus-radiology-workshop-slot-2' }],
      [{ name: 'Premkumar S', phone: '6383359270' }, { name: 'Priyanka G', phone: '8072092106' }],
      ['Hands-on ultrasound', 'Chest X-ray', 'CT and MRI neuroimaging', 'Traumatic brain injury management'], 'lung', 'image-in-focus-radiology-workshop'),
  },
  w('uteropia', 'Uteropia', 'OBS & GYN', 20, 'From first cry to final stitch', 25, 1100, 1300,
    [{ day: 1, start: '14:00', end: '17:00' }], [{ name: 'Shanmathi R', phone: '8015349754' }, { name: 'Saadhvi M', phone: '9962505158' }],
    ['Hands-on ultrasound', 'Pap smear and copper T', 'Breech delivery', 'Shoulder dystocia'], 'womb', 'uteropia-obs-gyn'),
  w('metabo-lit', 'Metabo-Lit', 'Biochemistry', 21, 'Translating pathways into practice', 25, 750, 950,
    [{ day: 1, start: '09:00', end: '13:00' }], [{ name: 'Anjana', phone: '9344794217' }, { name: 'Farook', phone: '8778328459' }],
    ['ICU set-up', 'ABG in the simulation lab', 'Rapid diagnosis in 30 minutes', 'IV catheter', 'Vacutainer', 'Biochemistry lab tour'], 'chart', 'metabo-lit-biochemistry-workshop'),
  w('super-sonic', 'Super Sonic', 'ENT', 22, 'Securing airways. Guiding sound.', 20, 750, 800,
    [{ day: 2, start: '14:00', end: '17:00' }], [{ name: 'Pallavi K', phone: '6374338900' }, { name: 'Aishwerya P', phone: '7305973126' }],
    ['Tracheostomy on mannequins', 'Epistaxis and nasal packing', 'Otoscopy', 'Audiometry'], 'ear', 'super-sonic-ent-workshop'),
  w('glow-coma', 'Glow-Coma', 'Ophthalmology', 23, 'Sharpening focus beyond 6/6', 20, 900, 1100,
    [{ day: 1, start: '08:00', end: '13:00' }], [{ name: 'Niraj Krishna', phone: '9363007706' }, { name: 'Sandhiya G', phone: '9840981395' }],
    ['Fundus examination with a direct ophthalmoscope', 'Goat eye dissection demo', 'Optical biopsy', 'Test your eye'], 'eye', 'glow-coma-ophthalmology-workshop'),
  w('bone-apetit', 'Bone Apetit', 'Orthopaedics', 24, 'Breaking limits and fixing fractures', 40, 1500, 2000,
    [{ day: 1, start: '08:00', end: '17:00', label: 'Day 1' }, { day: 2, start: '14:00', end: '17:00', label: 'Day 2' }],
    [{ name: 'Yashwanth', phone: '9003714822' }, { name: 'Amruth', phone: '8248993075' }],
    ['Day 1 trauma station: PFN nailing, plating, LRS bone transport, external fixators, TKR hands-on', 'Day 2: X-ray live demo, radiology in orthopaedics, knee joint fluid aspiration, Colles\' reduction'], 'bone', 'bone-apetit-orthopedics-2026-05-21-08-00'),
  w('raydiant-repairs', 'Raydiant Repairs', 'Orthopaedics (Bone Apetit add-on)', 25, 'From cadaver lab to cool clinical skills', 15, 2500, 3000,
    [{ day: 2, start: '08:00', end: '13:00' }], [{ name: 'Yashwanth', phone: '9003714822' }, { name: 'Amruth', phone: '8248993075' }],
    ['Cadaver lab: fasciotomy', 'Graft extraction: peroneus, hamstring, BPTB, quadriceps'], 'bone', 'bone-apetit-raydiant-repairs-orthopedics-workshop', 'Fee includes Bone Apetit. Available only as an add-on.'),
  w('stratumverse', 'Stratumverse', 'Dermatology', 26, 'Beyond the epidermis', 50, 700, 900,
    [{ day: 1, start: '14:00', end: '17:00' }], [{ name: 'Sanjana T', phone: '7708171150' }, { name: 'Jaivignesh', phone: '6380492126' }],
    ['Procedural dermatology: laser and camouflage, phototherapy and iontophoresis', "Patch test, prick test and Wood's lamp", 'Cryotherapy and electrocautery', "Microscopes: hair, mites and fungus, STDs and Tzanck smear, Hansen's disease"], 'skin', 'stratumverse-dermatology-workshop'),
  w('cradle-care', 'Cradle and Care', 'Paediatric Surgery', 27, 'Mini incisions, major insights and biggest care', 20, 900, 1100,
    [{ day: 1, start: '08:00', end: '13:00' }], [{ name: 'Dhaya Supraja', phone: '9345544754' }, { name: 'Vaishnavi V', phone: '7845794583' }],
    ['Chemoport simulator', 'Intra-osseous access', 'ICD insertion', 'Suturing', 'Laparoscopic endotrainer', 'Stoma care (printed as "Stroma care")'], 'heart', 'cradle-care-pediatric-surgery-workshop'),
  w('culture-club', 'Culture Club', 'Microbiology', 28, "First rule of culture club, don't talk about culture club", 30, 700, 1000,
    [{ day: 1, start: '08:00', end: '13:00' }], [{ name: 'Hasika', phone: '7448875640' }, { name: 'Hitesh S', phone: '6380001784' }],
    ['MALDI-TOF', 'VITEK 2', 'Phoenix M50', 'BioFire', 'RT-PCR', 'BACTEC / BacT/ALERT Virtuo', 'MGIT', 'Xpert MTB/RIF', 'CLIA', 'Nephelometry', 'ELFA'], 'cell', 'culture-club-microbiology-workshop'),
  w('fast-frontline', 'The Fast and the Frontline', 'EMD & Anaesthesia', 29, 'Life support mastery is easy when you got family', 30, 1200, 1400,
    [{ day: 2, start: '08:00', end: '17:00' }], [{ name: 'Sajani Selvaraj', phone: '9080427402' }, { name: 'Shree Dharshini', phone: '9840990363' }],
    ['Pre-hospital care: BLS, first aid, helmet removal', 'ACLS', 'Trauma code with E-FAST and RUSH', 'Airway adjuncts, needle and surgical cricothyroidotomy, pericardiocentesis', 'Spinal anaesthesia and intubation'], 'lung', 'the-fast-and-the-frontline-emd-anaesthesia-workshop'),
  w('clinical-matrix', 'Clinical Matrix', 'Community Medicine', 30, 'From statistics to social impact', 25, 400, 500,
    [{ day: 1, start: '08:00', end: '13:00' }], [{ name: 'Vandhana', phone: '8015554997' }, { name: 'Venda', phone: '8825543913' }],
    ['Framing a research problem and research question', 'Study designs', 'Data collection', 'Analysis: percentages and averages', 'ICMR opportunities'], 'chart', 'clinical-matrix-community-medicine-workshop'),
]

const QUIZ_PEOPLE = [{ name: 'Lakshmi S', phone: '6380633766' }, { name: 'Rethanyashree B', phone: '8248980173' }]

export const QUIZZES: AxonEvent[] = [
  {
    id: 'thoracic-throwdown', name: 'Thoracic Throwdown', category: 'quiz', kind: 'Senior Quiz · Pulmonology', tagline: 'Where every breath counts', page: 32,
    slug: 'thoracic-throwdown-pulmonology-senior-quiz', fee: { early: 500, late: 600 }, prize: 'Rs 30,000',
    eligibility: '1st year MBBS to CRMI', team: '2 per team, with one CRMI per team',
    sessions: [{ day: 3, start: '09:00', end: '10:00', label: 'Prelims' }, { day: 3, start: '13:00', end: '16:00', label: 'Finals' }],
    rules: ['6 finalist teams from the prelims, plus 2 audience wildcards'], people: QUIZ_PEOPLE, form: 'lung',
  },
  {
    id: 'medastra', name: 'Medastra', category: 'quiz', kind: 'Junior Quiz', page: 35, slug: 'medastra-junior-quiz', fee: { early: 400, late: 500 }, prize: 'Rs 18,000',
    eligibility: '1st to 3rd year MBBS', team: '2 per team',
    sessions: [{ day: 2, start: '08:30', end: '09:30', label: 'Prelims' }, { day: 2, start: '14:00', end: '16:00', label: 'Finals' }],
    rules: ['Subjects: Anatomy, Biochemistry, Physiology, Pharmacology, Pathology, Microbiology, Forensic Medicine, Community Medicine', '6 finalist teams plus 2 wildcards'],
    people: QUIZ_PEOPLE, form: 'brain',
  },
]

export const SHERLOCKED: AxonEvent = {
  id: 'sherlocked', name: 'Sherlocked', category: 'sherlocked', kind: 'Clinical Escape Room', page: 33,
  tagline: '7 rooms, 7 bodies, and the truth no one saw coming', slug: 'sherlocked-clinical-escape-room-1',
  fee: { early: 400, late: 500 }, prize: 'Rs 6,000', eligibility: '2nd to 4th year MBBS', team: 'Teams of two. Lone wolves welcome.',
  sessions: [{ day: 3, start: '08:00', end: '13:00' }],
  rules: ['7 stations, with a final diagnosis at the end', 'Points for stations solved and time taken', 'No phones'],
  people: [{ name: 'Ganesh', phone: '9344782874' }, { name: 'Ilakkya', phone: '7639497609' }],
}

export const CONFERENCE: AxonEvent[] = [
  { id: 'training-or-trails', name: 'Training or Trails?', category: 'conference', kind: 'Panel Discussion', page: 37, tagline: 'From Case Sheets to Breakthroughs — Innovation Unplugged',
    slug: 'training-or-trail-panel-discussion', venue: 'Main Auditorium', sessions: [{ day: 2, start: '09:30', end: '11:30' }],
    people: [{ name: 'Shriram Khaashyab', phone: '9443437470' }, { name: 'Rithika C', phone: '6369142478' }] },
  { id: 'degrees-to-destination', name: 'Degrees to Destination', category: 'conference', kind: 'CV Building', page: 38, tagline: 'Mapping Medicine beyond MBBS',
    slug: 'degrees-to-destination-cv-building', venue: 'Main Auditorium', sessions: [{ day: 2, start: '11:30', end: '12:30' }],
    people: [{ name: 'Gnanesh V', phone: '6374243054' }, { name: 'Gogul J', phone: '7695874216' }] },
  { id: 'visionary-vault', name: 'Visionary Vault', category: 'conference', kind: 'Expert Talk', page: 39, tagline: 'Invent and Innovate!',
    slug: 'visionary-vault-expert-talk', venue: 'Main Auditorium', sessions: [{ day: 3, start: '10:00', end: '11:00' }],
    people: [{ name: 'Haresh B', phone: '8610727886' }, { name: 'Karthika N', phone: '9345135038' }] },
]

const ABS = 'Abstract deadline: May 1, 6:00 pm'
export const SCIENTIFIC: AxonEvent[] = [
  { id: 'paper-trail', name: 'Paper Trail', category: 'scientific', kind: 'Research Paper Presentation', page: 41, tagline: 'From analysis to advancement', slug: 'paper-trail-research-presentation',
    fee: { flat: 400 }, prize: 'Rs 6,000', deadline: ABS, sessions: [{ day: 3, start: '14:00', end: '16:00', label: 'Offline presentation' }],
    people: [{ name: 'Sairaghav', phone: '8148056740' }, { name: 'Mohanapriyan', phone: '6369844060' }], form: 'chart' },
  { id: 'think-tank', name: 'Think Tank', category: 'scientific', kind: 'Proposal Presentation', page: 42, tagline: 'Framing questions that matter', slug: 'think-tank-proposal-presentation',
    fee: { flat: 400 }, prize: 'Rs 6,000', deadline: ABS, sessions: [{ day: 2, start: '14:00', end: '16:00', label: 'Offline presentation' }],
    people: [{ name: 'Gunamathi S', phone: '6379066793' }, { name: 'Nithin Prakash', phone: '9360963096' }], form: 'brain' },
  { id: 'clinical-quest', name: 'Clinical Quest', category: 'scientific', kind: 'Case Presentation', page: 43, slug: 'clinical-quest-case-presentation',
    fee: { flat: 400 }, prize: 'Rs 48,000', deadline: ABS,
    sessions: [{ day: 2, start: '14:00', end: '16:00', label: 'Medicine · Paediatrics · O&G' }, { day: 3, start: '14:00', end: '16:00', label: 'Surgery · Ophthalmology · ENT' }],
    rules: ['Categories: oral and poster', 'Subjects: Medicine, Surgery, Paediatrics, O&G, Ophthalmology, ENT'],
    people: [{ name: 'Gowtham S', phone: '9043056990' }, { name: 'Davasri S', phone: '6384886565' }], form: 'heart' },
  { id: 'model-behaviour', name: 'Model Behaviour', category: 'scientific', kind: 'Model Presentation', page: 44, slug: 'model-behaviour-model-presentation-3',
    fee: { flat: 500 }, prize: 'Rs 5,000', deadline: ABS, sessions: [{ day: 2, start: '14:00', end: '16:00', label: 'Offline presentation' }],
    people: [{ name: 'Periyakaruppan', phone: '8754961639' }, { name: 'Nirahnjana N', phone: '8870240810' }], form: 'bone' },
  { id: 'scalpel-speak', name: 'Scalpel & Speak', category: 'scientific', kind: 'Surgery Symposium', page: 45, tagline: 'Simplifying surgery, one concept at a time', slug: 'scalpel-speak-syposium',
    fee: { flat: 800 }, prize: 'Rs 8,000', deadline: ABS, sessions: [{ day: 3, start: '08:30', end: '10:30' }],
    people: [{ name: 'Navajeevan', phone: '8770386014' }, { name: 'Sangamithra', phone: '7678554027' }], form: 'scope' },
  { id: 'incision-to-vision', name: 'Incision to Vision', category: 'scientific', kind: 'Surgery Model Presentation', page: 46, tagline: 'Surgery in progress, immortalised by glue and Cardboard', slug: 'incision-to-vision-surgery-model-presentation',
    fee: { flat: 500 }, prize: 'Rs 5,000', deadline: ABS, sessions: [{ day: 3, start: '11:00', end: '13:00' }],
    people: [{ name: 'Amruth A', phone: '8248993075' }, { name: 'Gunamathi S', phone: '6379066793' }], form: 'scope' },
]

export const ORATORY: AxonEvent[] = [
  { id: 'legatorum-veritas', name: 'Legatorum Veritas', category: 'oratory', kind: 'Model United Nations', page: 49, tagline: 'Simulating Diplomacy, Inspiring Reality', slug: 'legatorum-veritas-mun',
    fee: { early: 600, late: 700 }, prize: 'Rs 12,000',
    sessions: [{ day: 1, start: '08:00', end: '17:00', label: 'MUN day 1' }, { day: 2, start: '08:00', end: '17:00', label: 'MUN day 2' }],
    rules: ['A two-day event', 'UNSC: Preventing the Globalization of Regional Wars', 'UNODC: Combating the Militarization of Drug Cartels and the Collapse of State Authority in Latin America'],
    people: [{ name: 'Kishore Suresh', phone: '6382588991' }, { name: 'Goutham A J', phone: '9952214267' }] },
  { id: 'truce-throes', name: 'Truce & Throes', category: 'oratory', kind: 'Debate', page: 48, tagline: 'Argue. Assert. Ascend.', slug: 'truce-throes-debate',
    fee: { early: 400, late: 500 }, prize: 'Rs 5,000', eligibility: '1st year to CRMI', team: '3 per team. No cross-college teams.',
    sessions: [{ day: 3, start: '08:00', end: '13:00' }],
    rules: ['16 teams, first come first served; no limit per college', 'Prelims topic announced a day before; semi-final and final topics on the day', '3 rounds: 2 minute speech plus 1 minute rebuttal', 'Offensive remarks disqualify', "The judges' decision is final"],
    people: [{ name: 'Farook', phone: '8778328459' }, { name: 'Madhumitha A', phone: '6369772195' }] },
]

const MERAKI_DEADLINE = 'Submissions close 8 May 2026'
const m = (id: string, name: string, kind: string, page: number, tagline: string, fee: number, person: Person, rules: string[], slug: string, tamil?: string): AxonEvent =>
  ({ id, name, category: 'meraki', kind, page, tagline, fee: { flat: fee }, prize: "Judge's Choice Rs 1,000 · People's Choice Rs 500", deadline: MERAKI_DEADLINE, sessions: [], people: [person], rules, slug, tamil })

export const MERAKI: AxonEvent[] = [
  m('cintanai-cerukai', 'Cintanai Cerukai', 'Tamil Poetry', 52, 'நேற்றின் இனிய நிழல்', 150, { name: 'Aishwarya R', phone: '7598242328' },
    ['Topics: கண்ணீரில் கையொப்பம் · மௌனம்… மனத்தின் குரல்', 'Multiple entries allowed; fee for each entry', 'Maximum 30 lines or 300 words', 'Submit as PDF', 'Must be your own work'], 'cintanai-cerukai-tamil-poetry-3', 'சிந்தனை செருகை'),
  m('lumos', 'Lumos', 'Photography', 53, 'Capture to live!', 150, { name: 'Aashik Chakravarthy', phone: '8160568189' },
    ['JPEG under 10 MB, at least 640 px', 'No borders or watermarks', 'Basic editing allowed; manipulation is not'], 'lumos-photography-3'),
  m('flash-fiction', 'Flash Fiction', 'English Fiction', 54, 'Prose and Purpose', 100, { name: 'Saai Prabhu', phone: '9363082949' },
    ['Topics: “Shoes leaving no footprints” · “Glow amidst the gloom”', '350 words', 'Submit as PDF'], 'flash-fiction-english-fiction-3'),
  m('pathos', 'Pathos', 'English Poetry', 55, 'Where words find their power!', 100, { name: 'Divya Saravanan', phone: '6374196984' },
    ['Topics: “Peace on lease” · “Unsolicited Blessing”', 'Maximum 300 words and 30 lines; minimum 6 lines', 'Submit as PDF'], 'pathos-english-writing'),
  m('anartomy', 'AnARTomy', 'Anatomy Body Art', 56, 'Where science and beauty collide!', 150, { name: 'Preethi M', phone: '984170975' },
    ['Painted on a human body with a skin-safe medium; the system or structure must be clear', 'One entry per team: 1 artist + 1 model', 'Photos of the final work from at least 2 angles, plus at least 2 work-in-progress photos', 'No digital tools, AI or filters', 'Attire must stay appropriate', 'JPEG/JPG only'], 'anartomy-anatomy-art-3'),
  m('micro-memoirs', 'Micro Memoirs', 'English Writing', 57, 'Old memories, new smiles', 100, { name: 'Swetha Prabhakaran', phone: '8015410341' },
    ['500 words', 'Submit as PDF'], 'micro-memoirs-english-poetry'),
  m('canvas', 'Canvas', 'Art', 58, 'Embracing everything', 150, { name: 'Saai Prabhu', phone: '9363082949' },
    ['Topic: “Antique not antiquated – celebrate the timeless past”', 'Any medium', '1:1 JPEG/JPG, or PNG for digital work, under 10 MB'], 'canvas-art-3'),
]

export const MERAKI_RULES = [
  'A common Google Form is sent once you register.',
  'Prose and poetry must be typed. Handwritten scans are not accepted.',
  'Register on the website and pay, then upload the payment screenshot with your name and event.',
  'No delegate pass needed for Meraki.',
  'Submission link closes on May 8, 2026.',
  "Entries are posted on Instagram. Two winners per event: Judge's Choice and People's Choice (audience vote on the Meraki Instagram).",
  'Plagiarism or offensive content disqualifies an entry.',
]

export const ALL_EVENTS: AxonEvent[] = [...WORKSHOPS, ...QUIZZES, SHERLOCKED, ...CONFERENCE, ...SCIENTIFIC, ...ORATORY, ...MERAKI]
export const byId = (id: string) => ALL_EVENTS.find((e) => e.id === id)

// Fixed blocks on the programme that are not registrable events (brochure p11–12).
export const CEREMONIES: { name: string; session: Session; page: number }[] = [
  { name: 'Inauguration', session: { day: 2, start: '09:30', end: '11:30' }, page: 11 },
  { name: 'Valedictory Ceremony', session: { day: 3, start: '16:00', end: '17:00' }, page: 12 },
]

export const CATEGORIES: { id: Category; title: string; route: string; page: number; cover: string; blurb: string }[] = [
  { id: 'workshop', title: 'Workshops', route: '/workshops', page: 13, cover: 'workshops', blurb: '17 hands-on workshops across 15 specialties.' },
  { id: 'quiz', title: 'Quizardry', route: '/quiz', page: 31, cover: 'quiz', blurb: 'Senior Quiz and Junior Quiz.' },
  { id: 'sherlocked', title: 'Sherlocked', route: '/sherlocked', page: 33, cover: 'quiz', blurb: 'A clinical escape room. Seven stations.' },
  { id: 'conference', title: 'Conference', route: '/conference', page: 36, cover: 'conference', blurb: 'Panel discussion, career guidance, expert talk.' },
  { id: 'scientific', title: 'Scientific', route: '/scientific', page: 40, cover: 'scientific', blurb: 'Paper, proposal, case and model presentations; a surgery symposium.' },
  { id: 'oratory', title: 'Oratory', route: '/oratory', page: 47, cover: 'oratory', blurb: 'Model United Nations and Debate.' },
  { id: 'meraki', title: 'Meraki', route: '/meraki', page: 50, cover: 'meraki', blurb: 'Seven online art and writing events.' },
]

export const FACULTY = {
  patron: { name: 'Dr. T. M. SubbaRao', role: 'Patron · Principal', img: 'subbarao' },
  chair: { name: 'Dr. Sudha Ramalingam', role: 'Organizing Chairperson · Director of Research and Innovation · Professor & HOD, Community Medicine', img: 'sudha' },
  advisors: [
    { name: 'Dr. R. Sujatha', img: 'sujatha' },
    { name: 'Dr. Pavitra Vyshnavi', img: 'pavitra' },
    { name: 'Dr. Kamalraj S', img: 'kamalraj' },
  ],
}

export const COMMITTEE: { team: string; img: string; members: string[] }[] = [
  { team: 'Secretaries', img: 'secretaries', members: ['Karthika N', 'Haresh B'] },
  { team: 'Presentation', img: 'presentation', members: ['Sairaghav S', 'Mohanapriyan K J'] },
  { team: 'Oratory', img: 'oratory', members: ['Farook', 'Kishore Suresh'] },
  { team: 'Quizardry', img: 'quizardry', members: ['Lakshmi S', 'Rethanyashree B'] },
  { team: 'Design & Tech', img: 'design-tech', members: ['Gowtham S', 'Bharani N E'] },
  { team: 'Workshops', img: 'workshops', members: ['Niharika P', 'Keerthana Selvi'] },
  { team: 'Treasury', img: 'treasury', members: ['Nihar Shagim N S', 'Bhoopesh J S'] },
  { team: 'Registration', img: 'registration', members: ['Madhumitha A', 'Sairaghav S'] },
  { team: 'Marketing', img: 'marketing', members: ['Krishanth V S', 'Akshaya Purana'] },
  { team: 'Literary', img: 'literary', members: ['Saai Prabhu A A', 'Goutham A J'] },
  { team: 'Hospitality', img: 'hospitality', members: ['Ilakkya S', 'Mohamed Arish S'] },
]

export const CREDITS = {
  design: ['Gowtham Seenivasan', 'Bharani N E'],
  coordinators: ['Appu J Tarun Arvind', 'Evann Reny', 'Keerthanaa BM', 'Lathika Reshma', 'Sagunthala Mathangi', 'Abinaya Vani S', 'Gowtam Vijay Murajit W', 'Harekesh G', 'Mohammed Salman S', 'Karthikeyan E', 'Krishiv Raj S', 'Lohith Srivatsav V', 'Sanjna Srithi J', 'Tanvi Shreya G D', 'Varsha Senthilkumar', 'Adya Jyothish'],
  editorial: ['Madhumitha A (co-ordinator)', 'Clariphen Debbie', 'Bhaavana Sri', 'Surya TS', 'Abigail Prabhu', 'Kayal Jeyaseelan', 'Ashwika Vairamuthu'],
  logo: ['Sanjna Srithi J', 'Lohith Srivatsav V'],
  studio: 'with love from frames per second, ESTD 2025',
}

export const POINTS: { event: string; p: [number, number, number | null] }[] = [
  { event: 'Junior Quiz', p: [12000, 9000, 6000] },
  { event: 'Senior Quiz', p: [15000, 12000, 9000] },
  { event: 'Sherlocked', p: [12000, 9000, null] },
  { event: 'Proposal Presentation', p: [15000, 12000, 9000] },
  { event: 'Paper Presentation', p: [15000, 12000, 9000] },
  { event: 'Case Presentation', p: [12000, 9000, null] },
  { event: 'Model Presentation', p: [9000, 6000, 3000] },
  { event: 'MUN', p: [12000, 9000, null] },
  { event: 'Debate', p: [12000, 9000, null] },
  { event: 'Meraki', p: [4000, 3000, 3000] },
]

export const RULES = {
  pass: {
    page: 7,
    items: [
      'Registration is through www.axonpsg.org.',
      'A delegate pass is mandatory to take part in, or attend as audience, all conference events and workshops. It is obtained by paying a fee.',
      'Scientific events: only finalists need a delegate pass. Abstract submission does not.',
      'Meraki online events do not need a delegate pass.',
      'No refunds.',
    ],
  },
  events: {
    page: 8,
    items: [
      'Events that need registration: workshops, quizzes and Sherlocked, MUN and Debate, case / model / proposal / paper presentations and the symposium, and the online literary events.',
      'Your ticket is emailed to you, with an invite to the event WhatsApp group.',
      'Early Bird closes on May 1st and applies to workshops, oratory and quizzes. Presentation events have no early / late split.',
      'Abstract deadline: May 1st, 2026.',
      'There is no limit on the number of events you can join.',
    ],
  },
  steps: {
    page: 64,
    items: [
      'Get your delegate pass at www.axonpsg.org.',
      'A Ticket ID arrives by email. It is your Delegate ID.',
      'Browse the events and click to participate.',
    ],
    note: 'An incorrect Delegate ID means cancellation, with no refund.',
  },
}

export const HOSPITALITY = {
  page: 61,
  food: 'Lunch is served every day at Rs 200 per meal. Tell us in the registration link.',
  stay: ['First come, first served.', 'Triple sharing: Rs 250 per person per day.', 'Refundable cash caution deposit of Rs 500 per head.', 'Any damage is fined from the deposit, with further fines if it exceeds it.', 'No smoking, alcohol or other substances.', 'The organisers are not responsible for lost belongings.'],
  foodForm: 'https://docs.google.com/forms/d/e/1FAIpQLSddLrCjXpF2_jhH7jwN-dCYacr2maLMtaBcD_-SRM5RTE52hg/viewform',
  stayForm: 'https://docs.google.com/forms/d/e/1FAIpQLSflwYolhFYDL4AJ5M54LgxxzM6VXB0OKzwsqZZxg1PZFa8RDA/viewform',
  people: [{ name: 'Mohamed Arish', phone: '7639981874' }, { name: 'Ilakkya S', phone: '7639497609' }],
  travel: [
    { mode: 'Air', place: 'Coimbatore International Airport (CJB)', dist: '6.2 km', time: '15 min' },
    { mode: 'Bus', place: 'Gandhipuram Town Bus Stand', dist: '6.4 km', time: '20 min' },
    { mode: 'Rail', place: 'Printed in the brochure as the airport entry again', dist: '—', time: '—' },
  ],
  places: [
    { name: 'PSG GRD Museum of Science & Technology', note: 'Honours Dr. G. R. Damodaran.' },
    { name: 'Isha Yoga Center', note: 'At the Velliangiri foothills; 32 km from Coimbatore, 16 km from Siruvani Falls.' },
    { name: 'Ooty Hill Train', note: 'Nilgiri Mountain Railway. Book in advance.' },
    { name: 'Black Thunder', note: 'Theme park at Mettupalayam.' },
    { name: 'Anaikatti', note: 'In the Western Ghats, 25 km from PSGIMSR.' },
  ],
}

export const CONTACTS: { area: string; people: Person[] }[] = [
  { area: 'Registration', people: [{ name: 'Madhumitha', phone: '6369772195' }, { name: 'Sairaghav', phone: '8148056740' }] },
  { area: 'Workshops', people: [{ name: 'Niharika', phone: '9952346178' }, { name: 'Keerthana Selvi', phone: '6382577618' }] },
  { area: 'Quizardry', people: [{ name: 'Lakshmi S', phone: '6380633766' }, { name: 'Rethanyashree B', phone: '8248980173' }] },
  { area: 'Conference', people: [{ name: 'Karthika N', phone: '9345135038' }, { name: 'Haresh B', phone: '8610727886' }] },
  { area: 'Scientific', people: [{ name: 'Sairaghav', phone: '8148056740' }, { name: 'Mohanapriyan', phone: '6369844060' }] },
  { area: 'Oratory', people: [{ name: 'Kishore', phone: '6382588991' }, { name: 'Farook', phone: '8778328459' }] },
  { area: 'Meraki', people: [{ name: 'Saai Prabhu A A', phone: '9363082949' }, { name: 'Goutham A J', phone: '9952214267' }] },
]

export const DISCREPANCIES: { topic: string; detail: string; pages: string }[] = [
  { topic: 'Paper Trail', detail: 'Spelled "Paper Trial" on the Scientific cover and "Paper Trail" on the event page.', pages: '40, 41' },
  { topic: 'Clinical Quest', detail: 'Called "Clini-Quest" on the cover and "Clinical Quest" on the event page.', pages: '40, 43' },
  { topic: 'Margins and Markers', detail: 'The Day 1 schedule says "Markers and Margins"; the poster says "Margins and Markers".', pages: '10, 18' },
  { topic: 'Glow-Coma', detail: 'Written "Glowcoma" on the schedule and "Glow-Coma" on the poster.', pages: '10, 23' },
  { topic: 'Bone Apetit', detail: 'Spelled "Bone Appetit" in the Raydiant Repairs text and "Bone Apetit" elsewhere.', pages: '24, 25' },
  { topic: 'Raydiant Repairs', detail: 'Written "Raydiant Repair" on the Day 2 schedule and "Raydiant Repairs" on the poster.', pages: '11, 25' },
  { topic: 'MUN committees', detail: 'The text promises "three dynamic committees" but lists two (UNSC and UNODC).', pages: '49' },
  { topic: 'Railway station', detail: 'The "nearest railway station" entry repeats the airport (CJB, 6.2 km / 15 min). No station is given.', pages: '63' },
  { topic: 'Registration steps', detail: 'Step 4 repeats step 3 word for word.', pages: '64' },
  { topic: 'Points table vs prize pools', detail: 'The Points Table lists values such as Sherlocked 12,000 / 9,000, while the Sherlocked page gives a Rs 6,000 prize pool. The table is likely championship points, not rupees; the brochure does not say.', pages: '33, 59' },
  { topic: 'Expert Talk date', detail: 'Printed as "May 23nd".', pages: '39' },
  { topic: 'Day 1 schedule header', detail: 'A column header reads "12 am – 1 pm"; noon is meant.', pages: '10' },
  { topic: 'Surgery Symposium time', detail: 'The Day 3 schedule shows about 8–10 am; the event page says 8:30–10:30 am. This site follows the event page.', pages: '12, 45' },
  { topic: 'Incision to Vision time', detail: 'The Day 3 schedule shows about 10 am–12 pm; the event page says 11 am–1 pm. This site follows the event page.', pages: '12, 46' },
  { topic: 'Stoma care', detail: 'Cradle and Care lists "Stroma care", most likely stoma care.', pages: '27' },
  { topic: 'AnARTomy contact', detail: 'Preethi M\'s number is printed with nine digits (984170975).', pages: '56' },
]

export const toMin = (t: string) => { const [h, mm] = t.split(':').map(Number); return h * 60 + mm }
export const fmt = (t: string) => { const [h, mm] = t.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; const hh = ((h + 11) % 12) + 1; return mm ? `${hh}:${String(mm).padStart(2, '0')} ${ap}` : `${hh} ${ap}` }
export const feeText = (e: AxonEvent) => !e.fee ? 'Delegate pass required' : e.fee.flat != null ? `Rs ${e.fee.flat}` : `Early Rs ${e.fee.early} · Late Rs ${e.fee.late}`
export const routeFor = (e: AxonEvent) => `/events/${e.id}`
