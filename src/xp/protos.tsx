// Registry of the prototype scenes, shared by the pages and the still renderer.
import type { ReactNode } from 'react'
import type { Prog } from './kit'
import { Cortex } from './scenes/cortex'

export const PROTOS: Record<string, { scene: (p: Prog) => ReactNode; alpha?: boolean; camera: { fov: number; position: [number, number, number] }; stills: number[] }> = {
  a: { scene: (p) => <Cortex prog={p} />, camera: { fov: 36, position: [3, 7.5, 74] }, stills: [0, 0.5, 1] },
}
export const stillSrc = (id: string, p: number, m = false) => `assets/xp/stills/${id}-${Math.round(p * 100)}${m ? '-m' : ''}.webp`
