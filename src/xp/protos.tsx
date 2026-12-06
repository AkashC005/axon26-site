// Registry of the prototype scenes, shared by the pages and the still renderer.
import type { ReactNode } from 'react'
import type { Prog } from './kit'
import { Cortex } from './scenes/cortex'
import { City } from './scenes/city'
import { Foundry } from './scenes/foundry'

export const PROTOS: Record<string, { scene: (p: Prog) => ReactNode; alpha?: boolean; camera: { fov: number; position: [number, number, number] }; stills: number[] }> = {
  b: { scene: (p) => <City prog={p} />, camera: { fov: 32, position: [-5.5, 8.2, 11.5] }, stills: [0, 0.6, 1] },
  c: { scene: (p) => <Foundry prog={p} />, alpha: true, camera: { fov: 34, position: [0, 0.2, 8.2] }, stills: [0, 0.6, 1] },
  a: { scene: (p) => <Cortex prog={p} />, camera: { fov: 36, position: [3, 7.5, 74] }, stills: [0, 0.5, 1] },
}
export const stillSrc = (id: string, p: number, m = false) => `assets/xp/stills/${id}-${Math.round(p * 100)}${m ? '-m' : ''}.webp`
