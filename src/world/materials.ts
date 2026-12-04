import * as THREE from 'three'
import { U } from './state'

export const A = 'assets/world/'

// ---------------------------------------------------------------------------------------
// Exponential height fog for every built-in material. three's FogExp2 is uniform in all
// directions; this patch integrates the fog along the view ray through an atmosphere that
// thins with altitude, so valleys fill with haze while the ridgelines stay clear.
// The world position comes from the view-space position and the (rigid) view matrix, which
// works for instanced meshes, troika text and the examples' Water shader alike.
let patched = false
export function patchFog() {
  if (patched) return
  patched = true
  const C = THREE.ShaderChunk
  C.fog_pars_vertex = `#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogView;\n#endif`
  C.fog_vertex = `#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogView = mvPosition.xyz;\n#endif`
  C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogView;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n#endif`
  C.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    vec3 fogW = transpose(mat3(viewMatrix)) * (vFogView - viewMatrix[3].xyz);
    vec3 fogRd = fogW - cameraPosition; float fogDist = length(fogRd); fogRd /= max(fogDist, 1e-4);
    float fogB = 0.0042;
    float fogK = fogRd.y * fogB;
    float fogTerm = abs(fogK) < 1e-5 ? fogDist : (1.0 - exp(-fogDist * fogK)) / fogK;
    float fogAmt = fogDensity * exp(-max(cameraPosition.y, -20.0) * fogB) * fogTerm;
    float fogFactor = clamp(1.0 - exp(-fogAmt), 0.0, 1.0);
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`
}

// ---------------------------------------------------------------------------------------
// Textures (Poly Haven, CC0), loaded once and shared.
const loader = new THREE.TextureLoader()
const cache = new Map<string, THREE.Texture>()
export function tex(name: string, color = false) {
  const key = name + color
  let t = cache.get(key)
  if (!t) {
    t = loader.load(A + 'tex/' + name + '.webp')
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 8
    if (color) t.colorSpace = THREE.SRGBColorSpace
    cache.set(key, t)
  }
  return t
}

export function pbr(name: string, o: THREE.MeshStandardMaterialParameters & { normal?: number } = {}) {
  const { normal = 1, ...rest } = o
  const m = new THREE.MeshStandardMaterial({
    map: tex(name + '_diff', true),
    normalMap: tex(name + '_nor'),
    roughnessMap: tex(name + '_rough'),
    ...rest,
  })
  m.normalScale.setScalar(normal)
  return m
}

// A box whose UVs are in metres (one texture tile every `tile` metres), so a long wall and a
// short pier share the same texel density instead of stretching one tile across each face.
export function box(w: number, h: number, d: number, tile = 2.5) {
  const g = new THREE.BoxGeometry(w, h, d)
  const uv = g.attributes.uv as THREE.BufferAttribute
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v
    uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile)
  }
  return g
}

// Scale an arbitrary geometry's UVs to world metres using a planar projection.
export function planarUV(g: THREE.BufferGeometry, tile = 3, axis: 'y' | 'z' = 'y') {
  const p = g.attributes.position as THREE.BufferAttribute
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / tile
    uv[i * 2 + 1] = (axis === 'y' ? p.getZ(i) : p.getY(i)) / tile
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

// ---------------------------------------------------------------------------------------
// Shared architectural materials.
let mats: ReturnType<typeof makeMats> | null = null
function makeMats() {
  const plaster = pbr('painted_plaster_wall', { color: '#f1e6d6', roughness: 0.92, normal: 0.6 })
  const concrete = pbr('brushed_concrete', { color: '#d9d2c7', roughness: 0.9, normal: 0.8 })
  const laterite = pbr('red_laterite_soil_stones', { color: '#c9876a', roughness: 1, normal: 1 })
  const sandstone = pbr('red_sandstone_pavement', { color: '#d1a184', roughness: 0.95, normal: 0.9 })
  const roof = pbr('clay_roof_tiles', { color: '#c4775a', roughness: 0.85, normal: 1.2 })
  const terrazzo = pbr('terrazzo_tiles', { color: '#efe8de', roughness: 0.35, normal: 0.4 })
  const wood = pbr('wood_floor', { color: '#a36d43', roughness: 0.6, normal: 0.7 })
  const marble = pbr('marble_01', { color: '#f2eee8', roughness: 0.25, normal: 0.3 })
  const timber = new THREE.MeshStandardMaterial({ color: '#6e4a2f', roughness: 0.7 })
  const bronze = new THREE.MeshStandardMaterial({ color: '#8a6a3e', roughness: 0.38, metalness: 0.85 })
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#2b2a29', roughness: 0.45, metalness: 0.8 })
  // facade glass: a dark, polished skin that mirrors the sky; the lit rooms sit behind it
  const glass = new THREE.MeshStandardMaterial({ color: '#1d2530', roughness: 0.06, metalness: 0.95, envMapIntensity: 1.4 })
  const windows = litWindows('#ffb56b')
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff3d8', emissive: '#ffcf8a', emissiveIntensity: 0 })
  return { plaster, concrete, laterite, sandstone, roof, terrazzo, wood, marble, timber, bronze, darkMetal, glass, windows, lamp }
}
export const M = () => (mats ??= makeMats())

// Instanced window panes. Each pane hashes its own position into a threshold; as the
// shared uWindows value rises at dusk the rooms switch on one by one, with a slight
// per-room tint and an occasional flicker.
export function litWindows(hex: string) {
  const m = new THREE.MeshStandardMaterial({ color: '#1a1f27', roughness: 0.15, metalness: 0.6, emissive: hex, emissiveIntensity: 2.2 })
  m.onBeforeCompile = (s) => {
    s.uniforms.uWindows = U.uWindows
    s.uniforms.uTime = U.uTime
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vSeed;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 seedP = vec3(0.0);
      #ifdef USE_INSTANCING
        seedP = instanceMatrix[3].xyz;
      #endif
      seedP += (modelMatrix * vec4(0.0,0.0,0.0,1.0)).xyz;
      vSeed = fract(sin(dot(seedP.xz + seedP.y, vec2(12.9898, 78.233))) * 43758.5453);`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSeed; uniform float uWindows; uniform float uTime;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float on = smoothstep(vSeed - 0.04, vSeed + 0.04, uWindows * 1.02);
      float warm = fract(vSeed * 7.31);
      totalEmissiveRadiance *= on * mix(0.55, 1.15, warm) * mix(vec3(1.0), vec3(0.75, 0.9, 1.15), step(0.82, warm));
      totalEmissiveRadiance *= 1.0 - 0.25 * step(0.985, fract(vSeed * 91.0 + floor(uTime * 3.0) * 0.137));`)
  }
  return m
}
