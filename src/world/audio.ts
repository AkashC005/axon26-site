import { useWorld } from './state'

// Ambient sound, synthesised in the browser so nothing is downloaded. It starts only after
// the visitor turns it on in Settings, and follows the time of day and the room.
let ctx: AudioContext | null = null
let timer = 0
let nodes: { wind: GainNode; hum: GainNode; master: GainNode; filt: BiquadFilterNode } | null = null

function noise(c: AudioContext) {
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 }
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s
}
function chirp(c: AudioContext, out: AudioNode, night: boolean) {
  const t = c.currentTime, o = c.createOscillator(), g = c.createGain()
  o.connect(g); g.connect(out)
  if (night) { // a cricket: a fast pulsed tone
    o.frequency.value = 4200 + Math.random() * 400
    for (let k = 0; k < 6; k++) { g.gain.setValueAtTime(0, t + k * 0.05); g.gain.linearRampToValueAtTime(0.025, t + k * 0.05 + 0.01); g.gain.linearRampToValueAtTime(0, t + k * 0.05 + 0.035) }
    o.start(t); o.stop(t + 0.35)
  } else { // a bird: a short falling whistle
    const f = 2400 + Math.random() * 1600
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.12); o.frequency.exponentialRampToValueAtTime(f * 1.1, t + 0.2)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24)
    o.start(t); o.stop(t + 0.26)
  }
}

export function startAudio() {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    if (nodes) return
    const c = ctx
    const master = c.createGain(); master.gain.value = 0; master.connect(c.destination)
    master.gain.linearRampToValueAtTime(0.8, c.currentTime + 2)
    const n = noise(c), filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 500
    const wind = c.createGain(); wind.gain.value = 0.25
    n.connect(filt); filt.connect(wind); wind.connect(master); n.start()
    const hum = c.createGain(); hum.gain.value = 0
    const o = c.createOscillator(); o.frequency.value = 55; const o2 = c.createOscillator(); o2.frequency.value = 110.4
    const hg = c.createGain(); hg.gain.value = 0.04; o.connect(hg); o2.connect(hg); hg.connect(hum); hum.connect(master); o.start(); o2.start()
    nodes = { wind, hum, master, filt }
    timer = window.setInterval(() => {
      if (!nodes || !ctx) return
      const { room, tod } = useWorld.getState(), t = ctx.currentTime
      nodes.wind.gain.setTargetAtTime(room ? 0.02 : 0.18 + Math.sin(t * 0.3) * 0.08, t, 0.8)
      nodes.filt.frequency.setTargetAtTime(380 + Math.sin(t * 0.17) * 160, t, 1)
      nodes.hum.gain.setTargetAtTime(room ? 0.6 : 0, t, 0.6)
      if (!room && Math.random() < (tod === 'night' ? 0.7 : tod === 'day' ? 0.35 : 0.5)) chirp(ctx, nodes.master, tod === 'night')
    }, 500)
  } catch { /* audio unavailable */ }
}
export function stopAudio() {
  window.clearInterval(timer)
  if (ctx && nodes) { const m = nodes.master; m.gain.setTargetAtTime(0, ctx.currentTime, 0.3); const c = ctx; setTimeout(() => { void c.close() }, 900) }
  nodes = null; ctx = null
}
