// Small shared pieces for the section scenes.
import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { glslNoise } from '../xp/noise'

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const ss = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Ease-out (quint), the curve used for things arriving. */
export const out5 = (t: number) => 1 - Math.pow(1 - clamp01(t), 5)
/** Ease-in-out (cubic), for things travelling on screen. */
export const io3 = (t: number) => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }
/** Normalised position of v inside [a, b]. */
export const seg = (a: number, b: number, v: number) => clamp01((v - a) / (b - a))
export const rng = (seed: number) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }

/**
 * Adds a noise dissolve to a built-in material: `uDis` 0 = whole, 1 = gone, with a hot edge.
 * Used where one object turns into the next.
 */
export function dissolve<M extends THREE.Material>(m: M, edge = '#ffcf9e', scale = 2.2): M & { userData: { u: { uDis: { value: number } } } } {
  const u = { uDis: { value: 0 }, uEdge: { value: new THREE.Color(edge) }, uScale: { value: scale } }
  m.userData.u = u
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDP = position;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDP; uniform float uDis; uniform vec3 uEdge; uniform float uScale;\n' + glslNoise)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float dn = snoise(vDP * uScale) * 0.5 + 0.5;
        float cut = uDis * 1.08 - 0.04;
        if (dn < cut) discard;
        float e = 1.0 - smoothstep(0.0, 0.05, dn - cut);
        gl_FragColor.rgb += uEdge * e * step(0.001, uDis) * 3.0;`)
  }
  m.customProgramCacheKey = () => 'dissolve' + scale
  return m as M & { userData: { u: { uDis: { value: number } } } }
}

/** Waits for the page fonts so canvas-drawn type uses them. */
export function useFontsReady(families: string[]) {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    let dead = false
    Promise.all(families.map((f) => document.fonts.load(f))).catch(() => null).finally(() => { if (!dead) setOk(true) })
    const t = setTimeout(() => !dead && setOk(true), 2500)
    return () => { dead = true; clearTimeout(t) }
  }, [families.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps
  return ok
}

/** A texture drawn with the 2D canvas API (type on paper, screens, tickets). */
export function useCanvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, deps: unknown[] = []) {
  const fonts = useFontsReady(['400 40px "Bodoni Moda"', 'italic 400 40px "Bodoni Moda"', '500 20px "Hanken Grotesk"', '400 20px "Fragment Mono"'])
  const tex = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    return t
  }, [w, h])
  useEffect(() => {
    const cv = tex.image as HTMLCanvasElement, c = cv.getContext('2d')!
    c.clearRect(0, 0, w, h); draw(c, w, h); tex.needsUpdate = true
  }, [tex, fonts, ...deps]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

export const FONT = { display: '"Bodoni Moda", Didot, Georgia, serif', body: '"Hanken Grotesk", system-ui, sans-serif', mono: '"Fragment Mono", ui-monospace, monospace' }

/** Wraps text to a width on a 2D canvas; returns the y after the last line. */
export function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(' '); let line = ''
  for (const w of words) {
    const t = line ? line + ' ' + w : w
    if (c.measureText(t).width > maxW && line) { c.fillText(line, x, y); line = w; y += lh } else line = t
  }
  if (line) c.fillText(line, x, y)
  return y + lh
}

/** Additive soft disc used for glows and light pools (no post-processing in the shared canvas). */
export function glowTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128
  const c = cv.getContext('2d')!, g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(cv); return t
}
let _glow: THREE.Texture | null = null
export const sharedGlow = () => (_glow ??= glowTexture())

/** A soft volumetric beam: a cone with brightness falling off along its length and toward its rim. */
export function beamMaterial(color = '#ffd7a0', strength = 0.5) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(color) }, uS: { value: strength }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform vec3 uC; uniform float uS; uniform float uT;
      void main(){ float rim = pow(abs(dot(vN, vV)), 1.6); float along = pow(vUv.y, 1.4);
        float dust = 0.85 + 0.15 * sin(vUv.y * 40.0 - uT * 1.3 + vUv.x * 30.0);
        gl_FragColor = vec4(uC * rim * along * uS * dust, 0.0); }`,
  })
}
