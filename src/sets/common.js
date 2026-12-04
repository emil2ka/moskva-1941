import * as THREE from 'three'
import { mkCanvas, canvasTex, noise2, fbm, rng } from '../engine/util.js'
import { snowify } from '../engine/kit.js'

let normalT
// Мелкая зернистость снега — карта нормалей из шума
export function snowNormal() {
  if (normalT) return normalT
  const N = 256
  const n = noise2(99)
  const h = new Float32Array(N * N)
  // бесшовный шум: смешиваем четыре сдвинутые выборки
  const f = (x, y) => fbm(n, x / 14, y / 14, 4)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N
    h[y * N + x] = f(x, y) * (1 - u) * (1 - v) + f(x - N, y) * u * (1 - v) + f(x, y - N) * (1 - u) * v + f(x - N, y - N) * u * v
  }
  const [c, g] = mkCanvas(N)
  const img = g.createImageData(N, N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * 7
    const dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * 7
    const l = Math.hypot(dx, dy, 1)
    const i = (y * N + x) * 4
    img.data[i] = (-dx / l) * 127 + 128
    img.data[i + 1] = (dy / l) * 127 + 128
    img.data[i + 2] = (1 / l) * 127 + 128
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  normalT = canvasTex(c, { srgb: false, repeat: [1, 1] })
  return normalT
}

export function groundMat(size, { rough = 0.92, bump = 0.8, tile = 9 } = {}) {
  const nm = snowNormal().clone()
  nm.needsUpdate = true
  nm.repeat.set(size / tile, size / tile)
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, normalMap: nm, normalScale: new THREE.Vector2(bump, bump) })
}

// Лёд: тёмная гладь, наносы снега и трещины
export function iceMat(w, d, seed = 3) {
  const N = 1024
  const [c, g] = mkCanvas(N)
  const n = noise2(seed)
  const r = rng(seed + 1)
  const small = mkCanvas(256)
  const img = small[1].createImageData(256, 256)
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = x / 256, v = y / 256
    const f = (a, b) => fbm(n, a / 38, b / 38, 5)
    const k = f(x, y) * (1 - u) * (1 - v) + f(x - 256, y) * u * (1 - v) + f(x, y - 256) * (1 - u) * v + f(x - 256, y - 256) * u * v
    const s = Math.min(1, Math.max(0, (k - 0.49) * 7))
    const i = (y * 256 + x) * 4
    img.data[i] = 46 + s * 150
    img.data[i + 1] = 66 + s * 148
    img.data[i + 2] = 94 + s * 140
    img.data[i + 3] = 255
  }
  small[1].putImageData(img, 0, 0)
  g.drawImage(small[0], 0, 0, N, N)
  const crack = (x, y, a, len, lw) => {
    g.lineWidth = lw
    g.beginPath()
    g.moveTo(x, y)
    for (let i = 0; i < len; i++) {
      a += (r() - 0.5) * 0.9
      x += Math.cos(a) * 16
      y += Math.sin(a) * 16
      g.lineTo(x, y)
      if (lw > 1 && r() < 0.09) {
        g.stroke()
        crack(x, y, a + (r() < 0.5 ? 1.1 : -1.1), len * 0.4, lw * 0.55)
        g.lineWidth = lw
        g.beginPath()
        g.moveTo(x, y)
      }
    }
    g.stroke()
  }
  g.strokeStyle = 'rgba(190,220,255,0.55)'
  for (let i = 0; i < 16; i++) crack(100 + r() * 820, 100 + r() * 820, r() * 7, 12 + r() * 14, 0.8 + r() * 2)
  const t = canvasTex(c, { repeat: [w / 46, d / 46] })
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.12, envMapIntensity: 1.2 })
}

export const dist = (x, z, a, b) => Math.hypot(x - a, z - b)

export function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - ax - dx * t, z - az - dz * t)
}

export { snowify }
