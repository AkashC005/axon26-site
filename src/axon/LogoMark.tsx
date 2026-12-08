// The flat AXON mark (nav, footer, favicon). Same geometry as the 3D logo.
import { PARTS, svgPath } from './mark'

export function LogoMark({ size = 32, className = '', title }: { size?: number; className?: string; title?: string }) {
  const id = 'axg'
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 100 100" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3DEAA" />
          <stop offset="0.45" stopColor="#CFA75C" />
          <stop offset="1" stopColor="#8A6427" />
        </linearGradient>
      </defs>
      {PARTS.map((p) => <path key={p.id} d={svgPath(p)} fill={`url(#${id})`} />)}
    </svg>
  )
}
