import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CameraPath, T, useFocus, type Pose } from '../shared/Stage'
import { scroll } from '../shared/scroll'
import type { ChapterId } from '../shared/content'
import { useAxon } from '../../store'

export const ORDER: ChapterId[] = ['workshop', 'quiz', 'sherlocked', 'conference', 'scientific', 'oratory', 'meraki', 'visit']
// One form, nine states. Each state is a signed distance field; between chapters the field is
// blended from one to the next and stirred, so the matter appears to flow into its next shape.
//   0 emblem · 1 neuron · 2 brain · 3 clues (particles) · 4 network · 5 lens · 6 voice · 7 bloom · 8 exhibit
export const FORMS = ['Emblem', 'Neuron', 'Brain', 'Clues', 'Network', 'Lens', 'Voice', 'Bloom', 'Exhibit']

const posesFor = (narrow: boolean): Pose[] => Array.from({ length: 9 }, (_, i) => {
  const a = i * 0.5 - 0.3
  const d = narrow ? 7.4 : 5.6
  const off = narrow ? 0 : 0.8 // the form sits right of the text on wide screens
  return { pos: [Math.sin(a) * d * 0.25 - off, narrow ? 1.1 : 0.15, d] as [number, number, number], look: [-off, narrow ? 1.3 : 0, 0] as [number, number, number], fov: 38 }
})
const focusFor = (narrow: boolean): Partial<Record<ChapterId, Pose>> => Object.fromEntries(ORDER.map((id) => [id, { pos: [0.4, narrow ? 0.8 : 0.2, narrow ? 5.6 : 3.9] as [number, number, number], look: [narrow ? 0 : -0.35, narrow ? 0.8 : 0, 0] as [number, number, number], fov: 38 }]))

// a neuron as tapering capsules: a soma, six dendrites that fork once, and a long axon
function neuron() {
  const A: THREE.Vector3[] = [], B: THREE.Vector3[] = [], Rr: number[] = []
  const rnd = (s: number) => { const x = Math.sin(s * 91.7) * 43758.5; return x - Math.floor(x) }
  const dir = (s: number) => new THREE.Vector3(rnd(s) - 0.5, rnd(s + 1) - 0.5, rnd(s + 2) - 0.5).normalize()
  for (let i = 0; i < 6; i++) {
    const d = dir(i * 7 + 1); d.y = Math.abs(d.y) * 0.7 + 0.2; d.normalize()
    const a = d.clone().multiplyScalar(0.3), b = d.clone().multiplyScalar(0.95)
    A.push(a); B.push(b); Rr.push(0.07)
    for (let j = 0; j < 2; j++) { const e = b.clone().add(d.clone().add(dir(i * 13 + j * 5 + 40).multiplyScalar(0.8)).normalize().multiplyScalar(0.55)); A.push(b); B.push(e); Rr.push(0.035) }
  }
  A.push(new THREE.Vector3(0, -0.2, 0)); B.push(new THREE.Vector3(0.15, -1.7, 0.1)); Rr.push(0.06)
  return { A, B, R: Rr }
}

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform float uStage; uniform mat4 uInvProj; uniform mat4 uCam; uniform vec3 uCamPos;
uniform sampler2D uEmblem; uniform vec3 uNA[19]; uniform vec3 uNB[19]; uniform float uNR[19]; uniform mat3 uRot; uniform float uSteps;
varying vec2 vUv;

float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r * (1.0 - 0.5 * h); }
float sdEll(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }
float sdTorus(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }
float sdCyl(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xy), p.z)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// the emblem: a coin whose face is raised where the AXON artwork is
float emblem(vec3 p){
  float d = sdCyl(p, 1.15, 0.07) - 0.02;
  vec2 uv = vec2(p.x / 2.1 + 0.5, p.y / 2.3 + 0.5);
  float a = (abs(p.x) < 1.05 && abs(p.y) < 1.15) ? textureLod(uEmblem, uv, 0.0).a : 0.0;
  return d - a * 0.06 * smoothstep(0.0, 0.07, abs(p.z));
}
float neuronF(vec3 p){
  float d = length(p) - 0.28;
  for (int i = 0; i < 19; i++) d = smin(d, sdCap(p, uNA[i], uNB[i], uNR[i]), 0.09);
  return d;
}
float brain(vec3 p){
  vec3 q = p; q.x = abs(q.x);
  float d = sdEll(q - vec3(0.36, 0.05, 0.0), vec3(0.62, 0.62, 0.92));
  d = smin(d, sdEll(p - vec3(0.0, -0.5, -0.55), vec3(0.45, 0.25, 0.3)), 0.12);
  float n = noise(p * 5.0) * 0.6 + noise(p * 11.0) * 0.4;
  d += 0.035 * abs(sin(n * 9.0)) - 0.02;
  d = max(d, -sdBox(p - vec3(0.0, 0.25, 0.0), vec3(0.025, 0.5, 1.2))); // the longitudinal fissure
  return d;
}
float clues(vec3 p, float t){
  float cell = 0.42; vec3 id = floor(p / cell); vec3 q = mod(p, cell) - cell * 0.5;
  float h = hash(id);
  vec3 o = (vec3(hash(id + 3.1), hash(id + 7.7), hash(id + 1.3)) - 0.5) * cell * 0.4;
  float r = 0.03 + 0.07 * h;
  float d = length(q - o) - r;
  float bound = length(p) - 1.5 - 0.15 * sin(t + h * 6.0);
  return max(d, bound);
}
float network(vec3 p){
  vec3 q = p; q.yz *= rot(0.5);
  float d = sdTorus(q, vec2(1.05, 0.045));
  vec3 r = p; r.xy *= rot(1.1);
  d = smin(d, sdTorus(r, vec2(0.85, 0.035)), 0.05);
  for (int i = 0; i < 7; i++) { float a = float(i) * 0.8976; vec3 c = vec3(cos(a) * 1.05, 0.0, sin(a) * 1.05); c.yz *= rot(-0.5); d = smin(d, length(p - c) - 0.12, 0.08); }
  return d;
}
float lens(vec3 p){
  float d = max(length(p - vec3(0.0, 0.0, -1.7)) - 1.95, length(p + vec3(0.0, 0.0, -1.7)) - 1.95);
  d = max(d, length(p.xy) - 1.0);
  float ring = sdTorus(p.xzy, vec2(1.0, 0.06));
  float handle = sdCap(p, vec3(0.75, -0.75, 0.0), vec3(1.45, -1.45, 0.0), 0.08);
  return min(d, min(ring, handle));
}
float voice(vec3 p, float t){
  float r = length(p.xz);
  float wave = 0.09 * sin(r * 11.0 - t * 2.4) * exp(-r * 1.2);
  float d = sdEll(p - vec3(0.0, wave, 0.0), vec3(1.4, 0.12, 1.4));
  return smin(d, length(p - vec3(0.0, 0.35 + 0.05 * sin(t * 3.0), 0.0)) - 0.16, 0.25);
}
float bloom(vec3 p){
  float d = length(p) - 0.25;
  float a = atan(p.z, p.x), n = 7.0, k = 6.2831853 / n;
  float sector = mod(a + k * 0.5, k) - k * 0.5;
  vec3 q = vec3(cos(sector) * length(p.xz), p.y, sin(sector) * length(p.xz));
  vec3 c = q - vec3(0.62, 0.18, 0.0);
  c.xy *= rot(-0.5);
  d = smin(d, sdEll(c, vec3(0.5, 0.06, 0.24)), 0.12);
  d = smin(d, sdCap(p, vec3(0.0, 0.0, 0.0), vec3(0.0, -1.4, 0.0), 0.05), 0.1);
  return d;
}
vec2 exhibit(vec3 p){
  float plinth = sdBox(p - vec3(0.0, -1.35, 0.0), vec3(0.75, 0.35, 0.75)) - 0.02;
  vec3 q = p - vec3(0.0, 0.15, 0.0);
  float coin = emblem(q * 1.1) / 1.1;
  return plinth < coin ? vec2(plinth, 2.0) : vec2(coin, 0.0);
}
// material per form: 0 metal, 1 glass, 2 porcelain
float matOf(int i){ return (i == 5 || i == 7) ? 1.0 : 0.0; }
vec2 form(int i, vec3 p, float t){
  if (i == 0) return vec2(emblem(p), 0.0);
  if (i == 1) return vec2(neuronF(p), 0.0);
  if (i == 2) return vec2(brain(p), 0.0);
  if (i == 3) return vec2(clues(p, t), 0.0);
  if (i == 4) return vec2(network(p), 0.0);
  if (i == 5) return vec2(lens(p), 1.0);
  if (i == 6) return vec2(voice(p, t), 0.0);
  if (i == 7) return vec2(bloom(p), 1.0);
  return exhibit(p);
}
vec2 map(vec3 p){
  p = uRot * p;
  float s = clamp(uStage, 0.0, 8.0);
  int a = int(floor(s)); int b = min(a + 1, 8);
  float f = s - float(a); f = f * f * (3.0 - 2.0 * f);
  vec2 A = form(a, p, uTime), B = form(b, p, uTime);
  // the stir: strongest halfway between two forms, it makes the matter look liquid as it changes
  float stir = sin(3.14159 * f) * 0.12 * (noise(p * 3.0 + uTime * 0.6) - 0.5);
  float d = mix(A.x, B.x, f) + stir;
  return vec2(d, f < 0.5 ? A.y : B.y);
}
vec3 normal(vec3 p){ vec2 e = vec2(0.0015, -0.0015);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }

// a soft studio: a pale cyclorama with two long softboxes and a warm floor bounce
vec3 env(vec3 d){
  // upper studio: pale, rising to white; lower: a dark floor so metal shows its horizon line
  vec3 c = mix(vec3(0.62, 0.65, 0.7), vec3(0.98, 0.98, 0.97), smoothstep(0.0, 0.9, d.y));
  c = mix(c, vec3(0.1, 0.105, 0.115), smoothstep(0.02, -0.25, d.y));
  c += vec3(2.6) * smoothstep(0.93, 0.995, dot(d, normalize(vec3(0.6, 0.7, 0.45))));
  c += vec3(1.9, 1.85, 1.75) * smoothstep(0.05, 0.0, abs(d.y - 0.38)) * smoothstep(-0.3, 0.6, d.x);
  c += vec3(1.2) * smoothstep(0.04, 0.0, abs(d.x + 0.75)) * smoothstep(-0.1, 0.4, d.y);
  c += vec3(0.35, 0.22, 0.12) * smoothstep(-0.3, -0.9, d.y);
  return c;
}
vec3 tintOf(float s){
  vec3 T[9];
  T[0] = vec3(0.86, 0.68, 0.38); T[1] = vec3(0.82, 0.84, 0.88); T[2] = vec3(0.88, 0.62, 0.55); T[3] = vec3(0.8, 0.82, 0.86); T[4] = vec3(0.86, 0.7, 0.42);
  T[5] = vec3(0.92, 0.96, 1.0); T[6] = vec3(0.78, 0.8, 0.84); T[7] = vec3(0.95, 0.9, 1.0); T[8] = vec3(0.86, 0.68, 0.38);
  int a = int(floor(s)); int b = min(a + 1, 8); float f = s - float(a);
  return mix(T[a], T[b], f);
}
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec4 vp = uInvProj * vec4(ndc, 1.0, 1.0); vp /= vp.w;
  vec3 rd = normalize((uCam * vec4(normalize(vp.xyz), 0.0)).xyz);
  vec3 ro = uCamPos;
  // background: the cyclorama itself, slightly darker towards the edges
  vec3 bg = mix(vec3(0.91, 0.915, 0.92), vec3(0.83, 0.84, 0.86), smoothstep(0.2, 1.3, length(ndc * vec2(1.0, 0.8))));
  vec3 col = bg;
  // bound the march to a sphere around the form
  float b = dot(ro, rd), c = dot(ro, ro) - 7.0, h = b * b - c;
  if (h > 0.0) {
    float t = max(0.0, -b - sqrt(h)), tmax = -b + sqrt(h);
    vec2 m = vec2(1.0, 0.0); bool hit = false;
    for (int i = 0; i < 128; i++) {
      if (float(i) > uSteps) break;
      vec3 p = ro + rd * t; m = map(p);
      if (m.x < 0.0012 * t) { hit = true; break; }
      t += m.x * 0.7; if (t > tmax) break;
    }
    if (hit) {
      vec3 p = ro + rd * t, n = normal(p);
      vec3 tint = tintOf(clamp(uStage, 0.0, 8.0));
      float fr = pow(1.0 - max(dot(n, -rd), 0.0), 5.0);
      if (m.y > 1.5) { // porcelain plinth
        float dif = clamp(dot(n, normalize(vec3(0.6, 0.8, 0.4))), 0.0, 1.0);
        col = vec3(0.93, 0.92, 0.9) * (0.55 + 0.5 * dif) + env(reflect(rd, n)) * 0.08;
      } else if (m.y > 0.5) { // glass: refraction with a little dispersion, and a fresnel reflection
        vec3 r = reflect(rd, n);
        vec3 tr = vec3(env(refract(rd, n, 1.0 / 1.47)).r, env(refract(rd, n, 1.0 / 1.5)).g, env(refract(rd, n, 1.0 / 1.53)).b);
        col = mix(tr * tint * 0.9, env(r), 0.1 + 0.9 * fr);
        col *= 1.0 - 0.35 * smoothstep(0.35, 0.0, abs(dot(n, rd))); // thicker glass darkens at the rim
        col += vec3(0.6, 0.4, 0.9) * 0.08 * sin(dot(n, rd) * 12.0); // a faint thin-film shimmer
      } else { // polished metal: coloured reflection of the studio
        vec3 r = reflect(rd, n);
        vec3 e = env(r);
        col = e * mix(tint, vec3(1.0), fr);
        float ao = clamp(map(p + n * 0.08).x / 0.08, 0.0, 1.0);
        col *= 0.55 + 0.45 * ao;
      }
    }
    // a soft contact shadow on the cyclorama below the form
    float floorY = -1.75;
    if (!hit && rd.y < 0.0) { float tf = (floorY - ro.y) / rd.y; vec3 fp = ro + rd * tf; col *= 1.0 - 0.18 * exp(-dot(fp.xz, fp.xz) * 1.2); }
  }
  // grade: gentle filmic curve and grain
  col = col / (col + 0.12) * 1.12;
  col += (hash(vec3(gl_FragCoord.xy, uTime)) - 0.5) * 0.02;
  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 1.1)), 1.0);
}`

function Form({ narrow }: { narrow: boolean }) {
  const { camera, size, gl } = useThree()
  const q = useAxon((s) => s.quality)
  const reduced = useAxon((s) => s.reducedMotion)
  const emb = useLoader(THREE.TextureLoader, 'assets/emblem.png')
  // soften the emblem's alpha so the relief has rounded edges
  const soft = useMemo(() => {
    const img = emb.image as HTMLImageElement
    const c = document.createElement('canvas'); c.width = 512; c.height = 560
    const x = c.getContext('2d')!; x.filter = 'blur(3px)'; x.drawImage(img, 0, 0, 512, 560)
    const t = new THREE.CanvasTexture(c); t.flipY = true; return t
  }, [emb])
  const N = useMemo(neuron, [])
  const drag = useRef({ on: false, x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0 })
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: FRAG,
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      uRes: { value: new THREE.Vector2() }, uTime: T, uStage: { value: 0 }, uInvProj: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
      uEmblem: { value: soft }, uNA: { value: N.A }, uNB: { value: N.B }, uNR: { value: N.R }, uRot: { value: new THREE.Matrix3() }, uSteps: { value: 96 },
    },
  }), [soft, N])
  const m4 = useMemo(() => new THREE.Matrix4(), []), e = useMemo(() => new THREE.Euler(), [])
  // drag to turn the form; it keeps spinning a little after you let go
  useEffect(() => {
    const el = gl.domElement, d = drag.current
    const down = (ev: PointerEvent) => { if (ev.pointerType !== 'mouse') return; d.on = true; d.x = ev.clientX; d.y = ev.clientY }
    const move = (ev: PointerEvent) => { if (!d.on) return; d.vx = (ev.clientX - d.x) * 0.006; d.vy = (ev.clientY - d.y) * 0.006; d.ry += d.vx; d.rx += d.vy; d.x = ev.clientX; d.y = ev.clientY }
    const up = () => { d.on = false }
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
    return () => { el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  }, [gl])
  useFrame((_, dt) => {
    const u = mat.uniforms, d = drag.current
    u.uRes.value.set(size.width, size.height)
    u.uStage.value = scroll.p * 8
    u.uInvProj.value.copy(camera.projectionMatrixInverse)
    u.uCam.value.copy(camera.matrixWorld)
    u.uCamPos.value.copy(camera.position)
    u.uSteps.value = q === 'light' ? 60 : q === 'cinematic' ? 128 : 90
    if (!d.on) { d.ry += d.vx; d.rx += d.vy; d.vx *= Math.exp(-3 * dt); d.vy *= Math.exp(-3 * dt) }
    d.rx *= Math.exp(-1.5 * dt) // it rights itself slowly
    const spin = reduced ? 0 : T.value * 0.15
    e.set(d.rx, d.ry + spin + scroll.p * 2.2, 0)
    u.uRot.value.setFromMatrix4(m4.makeRotationFromEuler(e).invert())
  })
  void narrow
  return <mesh material={mat} frustumCulled={false} renderOrder={-1}><planeGeometry args={[2, 2]} /></mesh>
}

// a click on the form (a ray-sphere test is close enough) opens the chapter it currently stands for
function Picker({ narrow }: { narrow: boolean }) {
  const { camera, gl, pointer } = useThree()
  useEffect(() => {
    const el = gl.domElement
    const ray = new THREE.Raycaster(), sph = new THREE.Sphere(new THREE.Vector3(), 1.4)
    let sx = 0, sy = 0
    const down = (ev: PointerEvent) => { sx = ev.clientX; sy = ev.clientY }
    const click = (ev: MouseEvent) => {
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) return // it was a drag
      ray.setFromCamera(pointer, camera)
      if (!ray.ray.intersectsSphere(sph)) return
      const k = Math.round(scroll.p * 8)
      if (k >= 1) useFocus.getState().open(ORDER[k - 1])
    }
    const hover = () => { ray.setFromCamera(pointer, camera); el.style.cursor = ray.ray.intersectsSphere(sph) ? (Math.round(scroll.p * 8) >= 1 ? 'pointer' : 'grab') : '' }
    el.addEventListener('pointerdown', down); el.addEventListener('click', click); el.addEventListener('pointermove', hover)
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('click', click); el.removeEventListener('pointermove', hover) }
  }, [camera, gl, pointer, narrow])
  return null
}

export default function MatterScene() {
  const narrow = useThree((s) => s.size.width / s.size.height < 0.8)
  const poses = useMemo(() => posesFor(narrow), [narrow]), focus = useMemo(() => focusFor(narrow), [narrow])
  return (
    <>
      <CameraPath poses={poses} focus={focus} parallax={0.15} />
      <Form narrow={narrow} />
      <Picker narrow={narrow} />
    </>
  )
}
