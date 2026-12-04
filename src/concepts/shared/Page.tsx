import { Component, Suspense, useEffect, type ReactNode } from 'react'
import { hasWebGL, useAxon } from '../../store'
import { useBodyConcept, useFonts, useScrollDriver } from './scroll'
import { useFocus } from './Stage'
import '../concepts.css'

class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) { console.error('3D scene failed, showing the poster instead:', e) }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

// Everything a concept page shares: its own fonts and body styling, the scroll driver, the
// 3D layer behind the content (or a still poster without WebGL), and a clean focus state.
export function ConceptPage({ name, fonts, scene, poster, children }: { name: string; fonts: string; scene: ReactNode; poster: string; children: ReactNode }) {
  useBodyConcept(name)
  useFonts(fonts)
  const reduced = useAxon((s) => s.reducedMotion)
  useScrollDriver(reduced)
  useEffect(() => { useFocus.getState().open(null); window.scrollTo(0, 0) }, [])
  const still = <div className="concept-poster" style={{ backgroundImage: `url(${poster})` }} aria-hidden="true" />
  return (
    <div className={`concept concept--${name}`}>
      <div className="concept-stage" aria-hidden="true">
        {hasWebGL ? <Guard fallback={still}><Suspense fallback={null}>{scene}</Suspense></Guard> : still}
      </div>
      {children}
    </div>
  )
}
