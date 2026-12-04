// Весь звук синтезируется на лету: ветер, канонада, метроном, поезд, огонь, салют
export function createAudio() {
  let ctx, master, noiseBuf, wind, windF, engine, engineG
  let on = false
  let scene = {}
  const next = {}

  const noise = (dur, type, freq, q, gain, attack = 0.005, when = 0, pan = 0) => {
    const t = ctx.currentTime + when
    const s = ctx.createBufferSource()
    s.buffer = noiseBuf
    s.loop = true
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    s.connect(f).connect(g).connect(p).connect(master)
    s.start(t, Math.random() * 1.5)
    s.stop(t + dur + 0.05)
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    master = ctx.createGain()
    master.gain.value = 0
    const comp = ctx.createDynamicsCompressor()
    master.connect(comp).connect(ctx.destination)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    let last = 0
    for (let i = 0; i < d.length; i++) {
      last = last * 0.6 + (Math.random() * 2 - 1) * 0.4
      d[i] = last * 1.7
    }
    const src = ctx.createBufferSource()
    src.buffer = noiseBuf
    src.loop = true
    windF = ctx.createBiquadFilter()
    windF.type = 'bandpass'
    windF.frequency.value = 420
    windF.Q.value = 0.7
    wind = ctx.createGain()
    wind.gain.value = 0
    src.connect(windF).connect(wind).connect(master)
    src.start()
    engine = ctx.createOscillator()
    engine.type = 'sawtooth'
    engine.frequency.value = 54
    const ef = ctx.createBiquadFilter()
    ef.type = 'lowpass'
    ef.frequency.value = 170
    engineG = ctx.createGain()
    engineG.gain.value = 0
    engine.connect(ef).connect(engineG).connect(master)
    engine.start()
  }

  const every = (name, now, min, max, fn) => {
    const k = scene[name]
    if (!k) { next[name] = 0; return }
    if (!next[name]) next[name] = now + Math.random() * min
    if (now >= next[name]) {
      next[name] = now + min + Math.random() * (max - min)
      fn(k)
    }
  }

  const tick1 = (freq, gain) => {
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = freq
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)
    o.connect(g).connect(master)
    o.start(t)
    o.stop(t + 0.09)
  }

  // колокол из нескольких обертонов
  const bell = (freq, gain, when) => {
    const t = ctx.currentTime + when
    for (const [m, k, len] of [[1, 1, 2.4], [2.01, 0.42, 1.3], [2.98, 0.2, 0.8]]) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = freq * m
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(gain * k, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + len)
      o.connect(g).connect(master)
      o.start(t)
      o.stop(t + len + 0.05)
    }
  }

  return {
    get on() { return on },
    toggle() {
      if (!ctx) init()
      on = !on
      ctx.resume()
      master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.2)
      return on
    },
    setScene(s) { scene = s || {} },
    bang() {
      if (!on || !scene.salute) return
      const pan = Math.random() * 1.4 - 0.7
      noise(1.1, 'lowpass', 210, 0.5, 0.75, 0.008, 0.12, pan)
      for (let i = 0; i < 14; i++) noise(0.06, 'highpass', 2600, 0.7, 0.07, 0.002, 0.45 + Math.random() * 0.9, pan)
    },
    update(t) {
      if (!on || !ctx) return
      const now = ctx.currentTime
      wind.gain.setTargetAtTime((scene.wind || 0) * (0.2 + 0.07 * Math.sin(t * 0.7) + 0.04 * Math.sin(t * 1.9)), now, 0.3)
      windF.frequency.setTargetAtTime(330 + 190 * Math.sin(t * 0.31) + 80 * Math.sin(t * 1.1), now, 0.3)
      engineG.gain.setTargetAtTime((scene.engine || 0) * (0.07 + 0.015 * Math.sin(t * 6)), now, 0.4)
      engine.frequency.setTargetAtTime(52 + 6 * Math.sin(t * 0.4), now, 0.3)
      every('guns', now, 0.7, 3.6, k => noise(1.4 + Math.random(), 'lowpass', 90 + Math.random() * 90, 0.6, 0.55 * k, 0.015, 0, Math.random() * 1.6 - 0.8))
      every('cannon', now, 5.2, 5.2, k => noise(2.2, 'lowpass', 150, 0.5, 1.1 * k, 0.006))
      every('mg', now, 2.3, 2.3, k => { for (let i = 0; i < 9; i++) noise(0.07, 'bandpass', 900, 0.9, 0.3 * k, 0.002, i * 0.095, -0.3) })
      every('metro', now, 1.05, 1.05, k => tick1(980, 0.17 * k))
      every('train', now, 0.62, 0.62, k => {
        noise(0.34, 'bandpass', 520, 0.8, 0.3 * k, 0.02)
        noise(0.2, 'bandpass', 360, 0.8, 0.17 * k, 0.02, 0.3)
      })
      every('fire', now, 0.04, 0.22, k => noise(0.025 + Math.random() * 0.03, 'highpass', 1400 + Math.random() * 2600, 0.8, 0.09 * k * Math.random(), 0.002))
      every('rockets', now, 1.3, 2.4, k => noise(1.2, 'bandpass', 1100 + Math.random() * 600, 1.4, 0.2 * k, 0.12, 0, 0.3))
      every('steps', now, 0.54, 0.54, k => {
        noise(0.13, 'lowpass', 210, 0.9, 0.42 * k, 0.006)
        noise(0.05, 'bandpass', 1500, 1.1, 0.07 * k, 0.003, 0.012, 0.2)
      })
      every('chimes', now, 17, 17, k => [659, 523, 587, 392, 392, 587, 659, 523].forEach((f, i) => bell(f, 0.09 * k, i * 0.62 + (i > 3 ? 0.5 : 0))))
      every('crowd', now, 0.5, 1.3, k => noise(1.1, 'bandpass', 700 + Math.random() * 500, 2.2, 0.08 * k, 0.4, 0, Math.random() - 0.5))
    },
  }
}
