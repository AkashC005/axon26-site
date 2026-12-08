// The AXON mark, drawn once as plain geometry so the flat SVG and the 3D logo are the same shape.
// It is a capital A built as a neuron: the soma sits at the apex, the left stroke is the solid
// trunk, the right stroke is a myelinated axon (three sheaths with gaps, the nodes of Ranvier)
// ending in a synaptic bouton, and the crossbar is the signal line between them.
// Coordinates sit in a 100 × 100 box with y pointing down.

export type Pt = [number, number]
export type Part =
  | { kind: 'poly'; id: string; pts: Pt[] }
  | { kind: 'capsule'; id: string; a: Pt; b: Pt; r: number }
  | { kind: 'circle'; id: string; c: Pt; r: number }

const APEX: Pt = [50, 12]
const BL: Pt = [12, 94]
const BR: Pt = [88, 94]
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** A straight stroke with a flat foot on the baseline. */
function stroke(a: Pt, b: Pt, w: number): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy)
  const nx = (-dy / len) * (w / 2), ny = (dx / len) * (w / 2)
  // slide the two foot corners along the stroke so they land on the baseline
  const foot = (x: number, y: number): Pt => { const t = (b[1] - y) / dy; return [x + dx * t, b[1]] }
  return [[a[0] + nx, a[1] + ny], foot(b[0] + nx, b[1] + ny), foot(b[0] - nx, b[1] - ny), [a[0] - nx, a[1] - ny]]
}

const xOnLeft = (y: number) => APEX[0] + (BL[0] - APEX[0]) * ((y - APEX[1]) / (BL[1] - APEX[1]))
const xOnRight = (y: number) => APEX[0] + (BR[0] - APEX[0]) * ((y - APEX[1]) / (BR[1] - APEX[1]))
const BAR_Y = 66
/** A short tapering branch leaving the soma at an angle (degrees, 0 = right, -90 = up). */
function twig(o: Pt, deg: number, len: number): Pt[] {
  const a = (deg * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx
  const tip: Pt = [o[0] + dx * len, o[1] + dy * len]
  return [[o[0] + nx * 2, o[1] + ny * 2], [tip[0] + nx * 0.5, tip[1] + ny * 0.5], [tip[0] - nx * 0.5, tip[1] - ny * 0.5], [o[0] - nx * 2, o[1] - ny * 2]]
}

export const PARTS: Part[] = [
  { kind: 'poly', id: 'trunk', pts: stroke(APEX, BL, 13) },
  { kind: 'capsule', id: 'sheath1', a: lerp(APEX, BR, 0.16), b: lerp(APEX, BR, 0.42), r: 4.2 },
  { kind: 'capsule', id: 'sheath2', a: lerp(APEX, BR, 0.48), b: lerp(APEX, BR, 0.70), r: 4.2 },
  { kind: 'capsule', id: 'sheath3', a: lerp(APEX, BR, 0.76), b: lerp(APEX, BR, 0.93), r: 4.2 },
  { kind: 'circle', id: 'bouton', c: lerp(APEX, BR, 1.0), r: 4.4 },
  { kind: 'poly', id: 'signal', pts: [[xOnLeft(BAR_Y) - 1, BAR_Y - 1.9], [xOnRight(BAR_Y), BAR_Y - 1.9], [xOnRight(BAR_Y), BAR_Y + 1.9], [xOnLeft(BAR_Y) - 1, BAR_Y + 1.9]] },
  { kind: 'poly', id: 'dendrite1', pts: twig([APEX[0] - 5, APEX[1] - 3], -158, 12) },
  { kind: 'poly', id: 'dendrite2', pts: twig([APEX[0] + 5, APEX[1] - 3], -22, 12) },
  { kind: 'circle', id: 'soma', c: [APEX[0], APEX[1] - 1], r: 7.6 },
]

/** SVG path data for one part. */
export function svgPath(p: Part): string {
  if (p.kind === 'poly') return `M${p.pts.map((q) => q.map((v) => v.toFixed(2)).join(' ')).join(' L')} Z`
  if (p.kind === 'circle') { const [x, y] = p.c; return `M${x - p.r} ${y} a${p.r} ${p.r} 0 1 0 ${p.r * 2} 0 a${p.r} ${p.r} 0 1 0 ${-p.r * 2} 0 Z` }
  const [ax, ay] = p.a, [bx, by] = p.b, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), nx = (-dy / l) * p.r, ny = (dx / l) * p.r
  return `M${(ax + nx).toFixed(2)} ${(ay + ny).toFixed(2)} L${(bx + nx).toFixed(2)} ${(by + ny).toFixed(2)} A${p.r} ${p.r} 0 0 0 ${(bx - nx).toFixed(2)} ${(by - ny).toFixed(2)} L${(ax - nx).toFixed(2)} ${(ay - ny).toFixed(2)} A${p.r} ${p.r} 0 0 0 ${(ax + nx).toFixed(2)} ${(ay + ny).toFixed(2)} Z`
}
