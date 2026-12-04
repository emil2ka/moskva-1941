import * as THREE from 'three'

export const PI = Math.PI
export const TAU = Math.PI * 2
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
export const ease = t => {
  t = clamp(t, 0, 1)
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

export function rng(seed) {
  let s = seed >>> 0
  return () => {
    s += 0x6d2b79f5
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function noise2(seed) {
  const r = rng(seed)
  const N = 256
  const p = new Float32Array(N * N)
  for (let i = 0; i < N * N; i++) p[i] = r()
  const s = t => t * t * (3 - 2 * t)
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y)
    const u = s(x - xi), v = s(y - yi)
    const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) * N, y1 = ((yi + 1) & 255) * N
    const a = p[y0 + x0], b = p[y0 + x1], c = p[y1 + x0], d = p[y1 + x1]
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
}

export function fbm(n, x, y, oct = 4) {
  let a = 0.5, f = 1, s = 0, t = 0
  for (let i = 0; i < oct; i++) {
    s += a * n(x * f, y * f)
    t += a
    f *= 2.03
    a *= 0.5
  }
  return s / t
}

export function mkCanvas(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

export function canvasTex(c, { repeat, srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = aniso
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(repeat[0], repeat[1])
  }
  return t
}

// Мягкое круглое пятно — для свечений, частиц и пятен света на снегу
let _glow
export function glowTex() {
  if (_glow) return _glow
  const [c, g] = mkCanvas(128)
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.18, 'rgba(255,255,255,0.75)')
  r.addColorStop(0.45, 'rgba(255,255,255,0.22)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  _glow = canvasTex(c)
  return _glow
}
