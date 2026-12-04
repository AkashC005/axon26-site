// The eight chapters every concept presents: the seven event categories from the brochure,
// plus hospitality and registration. All facts come from ../../data/axon.
import { CATEGORIES, CONFERENCE, HOSPITALITY, MERAKI, ORATORY, QUIZZES, SCIENTIFIC, SHERLOCKED, WORKSHOPS, DAYS, fmt, feeText, type AxonEvent } from '../../data/axon'

export type ChapterId = 'workshop' | 'quiz' | 'sherlocked' | 'conference' | 'scientific' | 'oratory' | 'meraki' | 'visit'
export type Chapter = { id: ChapterId; title: string; route: string; blurb: string; events: AxonEvent[] }

const EV: Record<string, AxonEvent[]> = {
  workshop: WORKSHOPS, quiz: QUIZZES, sherlocked: [SHERLOCKED], conference: CONFERENCE, scientific: SCIENTIFIC, oratory: ORATORY, meraki: MERAKI,
}

export const CHAPTERS: Chapter[] = [
  ...CATEGORIES.map((c) => ({ id: c.id as ChapterId, title: c.title, route: c.route, blurb: c.blurb, events: EV[c.id] })),
  { id: 'visit', title: 'Stay & register', route: '/hospitality', blurb: 'Food, stay and travel, and how the delegate pass works.', events: [] },
]
export const VISIT = HOSPITALITY

export const when = (e: AxonEvent) => e.sessions.length
  ? e.sessions.map((s) => `${DAYS[s.day - 1].date}, ${fmt(s.start)}–${fmt(s.end)}`).join(' · ')
  : (e.deadline || 'Online')
export const fee = feeText
