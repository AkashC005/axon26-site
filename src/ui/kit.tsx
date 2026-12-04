import { Link } from 'react-router-dom'
import { useEffect, useRef, type ReactNode, type PointerEvent as RPE } from 'react'
import { type AxonEvent, DAYS, evUrl, feeText, fmt, routeFor } from '../data/axon'
import { useAxon } from '../store'

export const tel = (p?: string) => (p ? `tel:+91${p.replace(/\D/g, '').slice(-10)}` : undefined)
export const prettyPhone = (p: string) => { const d = p.replace(/\D/g, ''); return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : `+91 ${d}` }

export function Page({ children, className = '', label }: { children: ReactNode; className?: string; label?: string }) {
  return <main id="main" className={`page ${className}`} aria-label={label}>{children}</main>
}

export function Kicker({ children }: { children: ReactNode }) { return <p className="kicker">{children}</p> }

export function Src({ p }: { p: number | string }) {
  return <span className="src" title="Page in the official brochure">brochure p.{p}</span>
}

/** Signature effect K: magnetic type. Each letter leans away from the pointer. */
export function Magnetic({ text, as: Tag = 'h1', className = '' }: { text: string; as?: 'h1' | 'h2'; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const reduced = useAxon((s) => s.reducedMotion)
  const onMove = (e: RPE) => {
    if (reduced || e.pointerType !== 'mouse' || !ref.current) return
    ref.current.querySelectorAll<HTMLSpanElement>('.mg').forEach((s) => {
      const r = s.getBoundingClientRect(); const dx = r.left + r.width / 2 - e.clientX, dy = r.top + r.height / 2 - e.clientY
      const d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / 140)
      s.style.transform = `translate(${(dx / (d || 1)) * f * 7}px, ${(dy / (d || 1)) * f * 7}px)`
    })
  }
  const reset = () => ref.current?.querySelectorAll<HTMLSpanElement>('.mg').forEach((s) => (s.style.transform = ''))
  return (
    <Tag ref={ref} className={`magnetic ${className}`} onPointerMove={onMove} onPointerLeave={reset} aria-label={text}>
      {text.split(' ').map((word, wi) => (
        <span key={wi} className="mg-word" aria-hidden="true">
          {[...word].map((ch, i) => <span key={i} className="mg">{ch}</span>)}
          {' '}
        </span>
      ))}
    </Tag>
  )
}

/** Signature effect G: ripple on press. */
export function useRipple() {
  return (e: RPE<HTMLElement>) => {
    if (useAxon.getState().reducedMotion) return
    const t = e.currentTarget, r = t.getBoundingClientRect()
    const s = document.createElement('span'); s.className = 'ripple'
    s.style.left = `${e.clientX - r.left}px`; s.style.top = `${e.clientY - r.top}px`
    t.appendChild(s); setTimeout(() => s.remove(), 650)
  }
}

export function Btn({ to, href, children, kind = 'solid', onClick, ext }: { to?: string; href?: string; children: ReactNode; kind?: 'solid' | 'ghost'; onClick?: () => void; ext?: boolean }) {
  const ripple = useRipple()
  const cls = `btn btn-${kind}`
  if (to) return <Link className={cls} to={to} onPointerDown={ripple}>{children}</Link>
  if (href) return <a className={cls} href={href} onPointerDown={ripple} {...(ext ? { target: '_blank', rel: 'noreferrer' } : {})}>{children}{ext && <span className="sr-only"> (opens the official site in a new tab)</span>}</a>
  return <button type="button" className={cls} onClick={onClick} onPointerDown={ripple}>{children}</button>
}

export function People({ people }: { people: { name: string; phone?: string }[] }) {
  return (
    <ul className="people">
      {people.map((p) => (
        <li key={p.name + p.phone}><span>{p.name}</span>{p.phone && <a href={tel(p.phone)}>{prettyPhone(p.phone)}</a>}</li>
      ))}
    </ul>
  )
}

export function when(e: AxonEvent) {
  if (!e.sessions.length) return e.deadline || 'Online'
  return e.sessions.map((s) => `${DAYS[s.day - 1].date}, ${fmt(s.start)}–${fmt(s.end)}${s.label ? ` (${s.label})` : ''}`).join(' · ')
}

export function EventRow({ e, index }: { e: AxonEvent; index?: number }) {
  return (
    <li className="event-row">
      <Link to={routeFor(e)}>
        {index != null && <span className="er-n">{String(index + 1).padStart(2, '0')}</span>}
        <span className="er-name">{e.name}{e.tamil && <span lang="ta" className="ta"> · {e.tamil}</span>}</span>
        <span className="er-kind">{e.kind}</span>
        <span className="er-when">{when(e)}</span>
        <span className="er-fee">{feeText(e)}</span>
      </Link>
    </li>
  )
}

export function OfficialLink({ e }: { e: AxonEvent }) {
  if (!e.slug) return null
  return <Btn href={evUrl(e.slug)} ext>Event page on axonpsg.org</Btn>
}

export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    if (useAxon.getState().reducedMotion) { el.classList.add('in'); return }
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { el.classList.add('in'); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el); return () => io.disconnect()
  }, [])
  return ref
}

export function Section({ children, className = '', id, label }: { children: ReactNode; className?: string; id?: string; label?: string }) {
  const ref = useReveal<HTMLElement>()
  return <section ref={ref} id={id} className={`sec reveal ${className}`} aria-label={label}>{children}</section>
}
