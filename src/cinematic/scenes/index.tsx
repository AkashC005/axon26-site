// Every composition by key, with the camera it is framed for. Used by the live blocks and by
// the still studio (/studio/:key), which renders the same scene to the pre-rendered frames.
import type { ReactNode } from 'react'
import { ConferenceA, HeroA, OratoryA, QuizA, ScientificA, SherlockedA, WorkshopsA } from './a'
import { HeroB, QuizB, ScientificB, SherlockedB, WorkshopsB } from './b'
import { HeroC, MerakiC } from './c'

export type SceneDef = { el: () => ReactNode; fov: number; size: [number, number] }
const wide: [number, number] = [1920, 1080], portrait: [number, number] = [1200, 1500], land: [number, number] = [1600, 1100]

export const SCENES: Record<string, SceneDef> = {
  'a-hero': { el: () => <HeroA />, fov: 32, size: wide },
  'a-hero-m': { el: () => <HeroA />, fov: 32, size: [900, 1800] },
  'a-quiz': { el: () => <QuizA />, fov: 30, size: land },
  'a-workshops': { el: () => <WorkshopsA />, fov: 30, size: land },
  'a-sherlocked': { el: () => <SherlockedA />, fov: 36, size: portrait },
  'a-scientific': { el: () => <ScientificA />, fov: 32, size: land },
  'a-conference': { el: () => <ConferenceA />, fov: 34, size: wide },
  'a-oratory': { el: () => <OratoryA />, fov: 34, size: portrait },
  'b-hero': { el: () => <HeroB />, fov: 32, size: wide },
  'b-hero-m': { el: () => <HeroB />, fov: 32, size: [900, 1800] },
  'b-workshops': { el: () => <WorkshopsB />, fov: 30, size: land },
  'b-quiz': { el: () => <QuizB />, fov: 30, size: land },
  'b-sherlocked': { el: () => <SherlockedB />, fov: 36, size: portrait },
  'b-scientific': { el: () => <ScientificB />, fov: 32, size: land },
  'b-conference': { el: () => <ConferenceA look="day" />, fov: 34, size: wide },
  'b-oratory': { el: () => <OratoryA look="day" />, fov: 34, size: portrait },
  'c-hero': { el: () => <HeroC />, fov: 32, size: wide },
  'c-hero-m': { el: () => <HeroC />, fov: 32, size: [900, 1800] },
  'c-meraki': { el: () => <MerakiC />, fov: 30, size: land },
}

export const still = (key: string) => `assets/cine/stills/${key}.webp`
