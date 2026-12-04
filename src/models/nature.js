import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { M, cyl, instances } from '../engine/kit.js'
import { rng, TAU, mkCanvas, canvasTex } from '../engine/util.js'

// Ярус хвои: конус с рваным «зубчатым» краем и провисшими лапами
function tier(radius, h, y, seed, seg = 14) {
  const r = rng(seed)
  const g = new THREE.ConeGeometry(radius, h, seg, 2, true)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), py = p.getY(i), z = p.getZ(i)
    if (py < -h * 0.45) {
      const a = Math.atan2(z, x)
      const jag = (Math.round((a / TAU) * seg) % 2 ? 1.16 : 0.74) * (0.9 + r() * 0.2)
      p.setXYZ(i, x * jag, py - (jag > 1 ? h * 0.13 : 0), z * jag)
    }
  }
  g.translate(0, y + h / 2, 0)
  g.computeVertexNormals()
  return g
}

function conifer({ tiers = 6, base = 1.45, height = 6, seed = 1 }) {
  const parts = []
  for (let i = 0; i < tiers; i++) {
    const k = i / (tiers - 1)
    parts.push(tier(base * (1 - k * 0.78), (height / tiers) * 1.75, 0.65 + k * (height - 1.9), seed + i * 17))
  }
  return mergeGeometries(parts)
}

export function pines(parent, list, { snow = true, color = 0x1f3328 } = {}) {
  if (!list.length) return
  const leaf = M(color, { side: THREE.DoubleSide, rough: 0.95, snow: snow ? 0.92 : 0, st: 0.36, flat: true })
  const trunk = M(0x3a2a1f, { rough: 1 })
  const a = conifer({ seed: 4 }), b = conifer({ tiers: 7, base: 1.15, height: 7.2, seed: 31 })
  instances(a, leaf, list.filter((_, i) => i % 2 === 0), parent)
  instances(b, leaf, list.filter((_, i) => i % 2 === 1), parent)
  const t = cyl(0.12, 0.2, 1.6, 7)
  t.translate(0, 0.7, 0)
  instances(t, trunk, list, parent)
}

let barkTex
function bark() {
  if (barkTex) return barkTex
  const [c, g] = mkCanvas(128, 512)
  g.fillStyle = '#d8d6cf'
  g.fillRect(0, 0, 128, 512)
  const r = rng(9)
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(30,28,26,${0.25 + r() * 0.65})`
    const w = 4 + r() * r() * 46
    g.fillRect(r() * 128, r() * 512, w, 1 + r() * r() * 9)
  }
  barkTex = canvasTex(c)
  return barkTex
}

function birchGeos(seed) {
  const r = rng(seed)
  const trunk = cyl(0.05, 0.17, 6.4, 8)
  trunk.translate(0, 3.2, 0)
  const twigs = []
  const up = new THREE.Vector3(0, 1, 0)
  const add = (a, b, rad) => {
    const d = b.clone().sub(a)
    const g = new THREE.CylinderGeometry(rad * 0.35, rad, d.length(), 4, 1, true)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()))
    const m = a.clone().add(b).multiplyScalar(0.5)
    g.translate(m.x, m.y, m.z)
    twigs.push(g)
  }
  for (let i = 0; i < 16; i++) {
    const y = 2.6 + (i / 16) * 3.9
    const an = i * 2.4 + r()
    const l = 0.7 + r() * 1.1 * (1 - i / 22)
    const a = new THREE.Vector3(0, y, 0)
    const b = new THREE.Vector3(Math.cos(an) * l, y + l * (0.45 + r() * 0.5), Math.sin(an) * l)
    add(a, b, 0.045)
    for (let k = 0; k < 3; k++) {
      const s = a.clone().lerp(b, 0.35 + k * 0.22)
      add(s, s.clone().add(new THREE.Vector3((r() - 0.5) * 0.9, 0.15 + r() * 0.5, (r() - 0.5) * 0.9)), 0.018)
    }
  }
  return [trunk, mergeGeometries(twigs)]
}

export function birches(parent, list, { snow = true } = {}) {
  if (!list.length) return
  const tm = M(0xffffff, { map: bark(), rough: 0.9, snow: snow ? 0.6 : 0, st: 0.7 })
  const wm = M(0x3b302b, { rough: 1, snow: snow ? 0.55 : 0, st: 0.55, side: THREE.DoubleSide })
  ;[3, 21].forEach((seed, k) => {
    const sub = list.filter((_, i) => i % 2 === k)
    if (!sub.length) return
    const [t, w] = birchGeos(seed)
    instances(t, tm, sub, parent)
    instances(w, wm, sub, parent)
  })
}

function blob(rx, ry, seed, detail = 3) {
  const r = rng(seed)
  const g = new THREE.IcosahedronGeometry(1, detail)
  const p = g.attributes.position
  const seen = new Map()
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`
    let f = seen.get(k)
    if (f === undefined) seen.set(k, (f = 0.82 + r() * 0.34))
    p.setXYZ(i, p.getX(i) * rx * f, p.getY(i) * ry * f, p.getZ(i) * rx * f)
  }
  g.computeVertexNormals()
  return g
}

export function poplars(parent, list) {
  const crown = blob(0.8, 3.6, 5)
  crown.translate(0, 4.6, 0)
  instances(crown, M(0x2e4a2c, { rough: 1, flat: true }), list, parent)
  const t = cyl(0.12, 0.2, 2, 6)
  t.translate(0, 1, 0)
  instances(t, M(0x4a3a2a, { rough: 1 }), list, parent)
}

export function rocks(parent, list, { color = 0x585d66, snow = true } = {}) {
  instances(blob(1, 0.6, 13, 1), M(color, { rough: 1, flat: true, snow: snow ? 1 : 0 }), list, parent)
}

export function tufts(parent, list, color = 0x7a6a3c) {
  const blades = []
  const r = rng(17)
  for (let i = 0; i < 9; i++) {
    const g = new THREE.ConeGeometry(0.025, 0.3 + r() * 0.35, 3)
    g.translate(0, 0.2, 0)
    g.rotateZ((r() - 0.5) * 0.9)
    g.rotateY(r() * TAU)
    g.translate((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25)
    blades.push(g)
  }
  instances(mergeGeometries(blades), M(color, { rough: 1 }), list, parent, { cast: false })
}

// Случайные места: keep(x, z) решает, можно ли здесь ставить
export function scatter({ n, x: [x0, x1], z: [z0, z1], keep, height, s: [s0, s1] = [0.8, 1.25], seed = 1, sink = 0.05 }) {
  const r = rng(seed)
  const out = []
  let guard = n * 12
  while (out.length < n && guard-- > 0) {
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0)
    if (keep && !keep(x, z)) continue
    out.push({ p: [x, height ? height(x, z) - sink : 0, z], r: [0, r() * TAU, 0], s: s0 + r() * (s1 - s0) })
  }
  return out
}
