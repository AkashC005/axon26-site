import { useLoader } from '@react-three/fiber'
import { GLTFLoader, type GLTF } from 'three-stdlib'
import { TextureLoader } from 'three'
import { A } from './materials'

// The models are glTF files with their mesh data and textures embedded as base64.
// GLTFLoader would fetch those embedded parts as data: URLs, which strict hosts block.
// Instead the file is fetched once and repacked in memory as a binary glTF (GLB),
// so nothing beyond the one same-origin request is needed.
const b64 = (uri: string) => {
  const s = atob(uri.slice(uri.indexOf(',') + 1)), out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}
const pad4 = (n: number) => (n + 3) & ~3

type Json = { buffers?: { uri?: string; byteLength: number }[]; bufferViews?: { buffer: number; byteOffset?: number; byteLength: number }[]; images?: { uri?: string; mimeType?: string; bufferView?: number }[] }

function toGLB(json: Json): ArrayBuffer {
  const parts: Uint8Array[] = []
  let size = 0
  const add = (bytes: Uint8Array) => { const off = size; parts.push(bytes); size = pad4(size + bytes.length); return off }
  if (json.buffers && json.buffers.length > 1) throw new Error('model has more than one buffer')
  if (json.buffers?.[0]?.uri) add(b64(json.buffers[0].uri))
  for (const img of json.images || []) {
    if (!img.uri?.startsWith('data:')) continue
    const bytes = b64(img.uri), off = add(bytes)
    img.mimeType = img.mimeType || img.uri.slice(5, img.uri.indexOf(';'))
    json.bufferViews = json.bufferViews || []
    img.bufferView = json.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: bytes.length }) - 1
    delete img.uri
  }
  json.buffers = [{ byteLength: size }]
  const bin = new Uint8Array(size)
  let o = 0
  for (const p of parts) { bin.set(p, o); o = pad4(o + p.length) }
  const enc = new TextEncoder().encode(JSON.stringify(json))
  const jsonLen = pad4(enc.length)
  const total = 12 + 8 + jsonLen + 8 + size
  const out = new ArrayBuffer(total), dv = new DataView(out), u8 = new Uint8Array(out)
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true)
  dv.setUint32(12, jsonLen, true); dv.setUint32(16, 0x4e4f534a, true)
  u8.fill(0x20, 20, 20 + jsonLen); u8.set(enc, 20)
  dv.setUint32(20 + jsonLen, size, true); dv.setUint32(24 + jsonLen, 0x004e4942, true)
  u8.set(bin, 28 + jsonLen)
  return out
}

class EmbeddedGLTFLoader extends GLTFLoader {
  constructor() {
    super()
    // Load embedded textures through <img> (allowed for blob: URLs) rather than fetch(),
    // which strict hosts refuse for blob: URLs.
    this.register((parser) => { (parser as unknown as { textureLoader: TextureLoader }).textureLoader = new TextureLoader(parser.options.manager); return { name: 'axon_img_textures' } as never })
  }
  load(url: string, onLoad: (g: GLTF) => void, _p?: (e: ProgressEvent) => void, onError?: (e: ErrorEvent) => void) {
    fetch(url)
      .then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json() as Promise<Json> })
      .then((json) => this.parse(toGLB(json), '', onLoad, onError))
      .catch((e) => onError?.(e as ErrorEvent))
  }
}

// `url` is the Poly Haven name, e.g. 'fern_02.glb'; the served file is fern_02.gltf.json.
export function useModel(url: string) {
  return useLoader(EmbeddedGLTFLoader, A + 'models/' + url.replace(/\.glb$/, '.gltf.json')) as GLTF
}
