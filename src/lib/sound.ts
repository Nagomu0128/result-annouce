// 効果音はすべて Web Audio API で合成する（音源ファイル不要）

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noiseBuffer: AudioBuffer | null = null
let muted = false

const MASTER_VOLUME = 0.9

function makeNoise(c: AudioContext): AudioBuffer {
  const len = c.sampleRate * 2
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  return buf
}

/** ユーザー操作（クリック等）の中で呼ぶこと。ブラウザの自動再生制限を解除する */
export function ensureAudio(): AudioContext | null {
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      ctx = new AC()
      const comp = ctx.createDynamicsCompressor()
      comp.threshold.value = -10
      comp.ratio.value = 4
      master = ctx.createGain()
      master.gain.value = muted ? 0 : MASTER_VOLUME
      master.connect(comp)
      comp.connect(ctx.destination)
      noiseBuffer = makeNoise(ctx)
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

export function setMuted(value: boolean): void {
  muted = value
  if (ctx && master) master.gain.setTargetAtTime(value ? 0 : MASTER_VOLUME, ctx.currentTime, 0.02)
}

export function isMuted(): boolean {
  return muted
}

// ---- 楽器 ----

function envGain(c: AudioContext, dest: AudioNode, t: number, peak: number, decay: number, attack = 0.002) {
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  g.connect(dest)
  return g
}

function noiseSource(c: AudioContext, t: number, dur: number) {
  const src = c.createBufferSource()
  src.buffer = noiseBuffer
  src.start(t, Math.random() * 1.5, dur)
  return src
}

function snare(c: AudioContext, dest: AudioNode, t: number, vel: number) {
  // スナッピー（ノイズ）
  const hp = c.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 900
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 2400 + Math.random() * 500
  bp.Q.value = 0.6
  const g = envGain(c, dest, t, vel, 0.085)
  noiseSource(c, t, 0.12).connect(hp).connect(bp).connect(g)

  // 胴鳴り
  const osc = c.createOscillator()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(230, t)
  osc.frequency.exponentialRampToValueAtTime(150, t + 0.05)
  osc.connect(envGain(c, dest, t, vel * 0.45, 0.06))
  osc.start(t)
  osc.stop(t + 0.1)
}

function kick(c: AudioContext, dest: AudioNode, t: number, vel: number) {
  const osc = c.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(140, t)
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.3)
  osc.connect(envGain(c, dest, t, vel, 0.55, 0.004))
  osc.start(t)
  osc.stop(t + 0.7)
}

function crash(c: AudioContext, dest: AudioNode, t: number, vel: number) {
  const hp = c.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 4200
  noiseSource(c, t, 2.6).connect(hp).connect(envGain(c, dest, t, vel, 2.4, 0.004))

  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 7500
  bp.Q.value = 0.8
  noiseSource(c, t, 1.4).connect(bp).connect(envGain(c, dest, t, vel * 0.7, 1.2, 0.002))
}

/** クラッカーの「パンッ」 */
function popper(c: AudioContext, dest: AudioNode, t: number, vel: number) {
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 1400
  bp.Q.value = 0.9
  noiseSource(c, t, 0.15).connect(bp).connect(envGain(c, dest, t, vel, 0.07, 0.001))
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 500
  noiseSource(c, t, 0.2).connect(lp).connect(envGain(c, dest, t, vel * 0.8, 0.12, 0.001))
}

function brass(c: AudioContext, dest: AudioNode, freq: number, t: number, dur: number, vel: number) {
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 1.2
  lp.frequency.setValueAtTime(700, t)
  lp.frequency.linearRampToValueAtTime(3600, t + 0.05)
  lp.frequency.exponentialRampToValueAtTime(1800, t + Math.max(0.1, dur))

  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.03)
  g.gain.setValueAtTime(vel * 0.85, t + Math.max(0.04, dur - 0.05))
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35)
  lp.connect(g).connect(dest)

  for (const detune of [-7, 7]) {
    const osc = c.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = freq
    osc.detune.value = detune
    osc.connect(lp)
    osc.start(t)
    osc.stop(t + dur + 0.4)
  }
}

// ---- 公開 API ----

export type Drumroll = { stop: () => void }

/** ドラムロール（だんだん大きくなる）。duration 秒で終わるように予約する */
export function startDrumroll(durationSec: number): Drumroll {
  const c = ensureAudio()
  if (!c || !master) return { stop: () => {} }

  const bus = c.createGain()
  bus.gain.value = 1
  bus.connect(master)

  const t0 = c.currentTime + 0.03
  kick(c, bus, t0, 0.9)

  const interval = 1 / 17
  let i = 0
  for (let t = t0; t < t0 + durationSec - 0.02; t += interval, i++) {
    const k = (t - t0) / durationSec
    const accent = i % 2 === 0 ? 1 : 0.82
    const vel = (0.1 + 0.6 * Math.pow(k, 1.7)) * accent
    snare(c, bus, t + (Math.random() - 0.5) * 0.006, vel)
  }

  let stopped = false
  return {
    stop: () => {
      if (stopped) return
      stopped = true
      const now = c.currentTime
      bus.gain.cancelScheduledValues(now)
      bus.gain.setValueAtTime(bus.gain.value, now)
      bus.gain.linearRampToValueAtTime(0, now + 0.04)
      window.setTimeout(() => bus.disconnect(), 200)
    },
  }
}

/** スロットが1行進むたびの「カチッ」 */
export function playTick(intensity = 1): void {
  if (!ctx || !master || ctx.state !== 'running') return
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  osc.type = 'square'
  osc.frequency.setValueAtTime(2100, t)
  osc.frequency.exponentialRampToValueAtTime(900, t + 0.02)
  osc.connect(envGain(ctx, master, t, 0.06 * intensity, 0.03, 0.001))
  osc.start(t)
  osc.stop(t + 0.05)
}

/** 停止時のフィナーレ：シンバル + バスドラ + クラッカー + ファンファーレ「ジャジャーン！」 */
export function playFinale(): void {
  const c = ensureAudio()
  if (!c || !master) return
  const t = c.currentTime + 0.01

  kick(c, master, t, 1)
  crash(c, master, t, 0.55)
  popper(c, master, t + 0.02, 0.9)
  popper(c, master, t + 0.09, 0.8)

  const ta = [523.25, 659.25, 783.99] // C5 E5 G5
  const da = [523.25, 659.25, 783.99, 1046.5] // + C6
  for (const f of ta) brass(c, master, f, t, 0.13, 0.06)
  for (const f of da) brass(c, master, f, t + 0.17, 1.5, 0.065)
  brass(c, master, 130.81, t + 0.17, 1.5, 0.08) // C3
  brass(c, master, 261.63, t + 0.17, 1.5, 0.05) // C4
}
