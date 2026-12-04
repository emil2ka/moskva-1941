import * as THREE from 'three'
import { M, Batch, box, rbox, cyl, sph, torus, extrude, lathe, glow, pool } from '../engine/kit.js'
import { rng, PI, TAU, mkCanvas, canvasTex } from '../engine/util.js'
import { signBoard } from './rail.js'

export function signpost(b, p, group, lines, ry = 0) {
  const wood = M(0x5a432c, { rough: 1, snow: 0.8, st: 0.7 })
  b.put(cyl(0.09, 0.11, 3.5, 8), wood, [p[0], p[1] + 1.75, p[2]])
  lines.forEach((t, i) => {
    const y = p[1] + 3.15 - i * 0.62
    b.put(box(2.3, 0.54, 0.08), wood, [p[0], y, p[2]], [0, ry, 0])
    for (const s of [1, -1]) {
      const m = signBoard(t, { w: 2.2, h: 0.46, bg: '#d9cfb4', fg: '#22201c', font: '600 80px "PT Mono"', glowing: 0.12 })
      m.position.set(p[0] + Math.sin(ry) * 0.047 * s, y, p[2] + Math.cos(ry) * 0.047 * s)
      m.rotation.y = ry + (s > 0 ? 0 : PI)
      group.add(m)
    }
  })
}

// Изба из брёвен
export function izba(b, p, ry = 0, { lit = true, burnt = false, s = 1 } = {}) {
  const log = burnt ? M(0x1c1512, { rough: 1, snow: 0.2, st: 0.8 }) : M(0x5b3f2a, { rough: 1, snow: 0.25, st: 0.85 })
  const end = M(burnt ? 0x2a1e16 : 0x8a6a46, { rough: 1 })
  const roof = burnt ? M(0x1a1412, { rough: 1, snow: 0.35, st: 0.5 }) : M(0x4c4038, { rough: 1, snow: 1, st: 0.3 })
  const trim = M(0xb9c6d2, { rough: 0.8, snow: 0.5, st: 0.8 })
  const win = burnt ? M(0xff8a30, { emissive: 0xff5a10, ei: 4 }) : M(lit ? 0xffcf8a : 0x1a2230, { emissive: lit ? 0xff9a3a : 0x000000, ei: 1.9, rough: 0.4 })
  b.push(p, [0, ry, 0], s)
  const W = 5.2, D = 4.2
  for (let i = 0; i < 8; i++) {
    const y = 0.18 + i * 0.32
    for (const z of [-D / 2, D / 2]) b.put(cyl(0.18, 0.18, W + 0.5, 9), log, [0, y, z], [0, 0, PI / 2])
    for (const x of [-W / 2, W / 2]) b.put(cyl(0.18, 0.18, D + 0.5, 9), log, [x, y + 0.16, 0], [PI / 2, 0, 0])
    for (const x of [-W / 2 - 0.26, W / 2 + 0.26]) for (const z of [-D / 2, D / 2]) b.put(cyl(0.165, 0.165, 0.02, 9), end, [x, y, z], [0, 0, PI / 2])
  }
  const peak = burnt ? 1.3 : 1.9
  b.put(extrude([[-D / 2 + 0.1, 0], [0, peak - 0.15], [D / 2 - 0.1, 0]], W - 0.1, 0.02), log, [0, 2.7, 0], [0, PI / 2, 0])
  const slope = Math.atan2(peak, D / 2 + 0.45)
  const len = Math.hypot(peak, D / 2 + 0.45)
  for (const sd of [-1, 1]) {
    if (burnt && sd > 0) {
      for (let i = 0; i < 6; i++) b.rod([-2.5 + i, 2.65, sd * (D / 2 + 0.4)], [-2.4 + i, 2.65 + peak, 0], 0.07, log)
      continue
    }
    b.put(box(W + 0.9, 0.2, len), roof, [0, 2.65 + peak / 2, (sd * (D / 2 + 0.45)) / 2], [sd * slope, 0, 0])
  }
  b.put(box(0.55, 1.5, 0.55), M(0x6b3a2e, { rough: 1, snow: 0.8, st: 0.7 }), [1.4, 2.7 + peak * 0.75, -0.5])
  for (const x of [-1.35, 1.35]) {
    b.put(box(1.06, 1.16, 0.1), trim, [x, 1.45, D / 2 + 0.18])
    b.put(box(0.8, 0.9, 0.06), win, [x, 1.45, D / 2 + 0.22])
    b.put(box(0.06, 0.9, 0.04), trim, [x, 1.45, D / 2 + 0.26])
    b.put(box(0.8, 0.06, 0.04), trim, [x, 1.55, D / 2 + 0.26])
    b.put(new THREE.ConeGeometry(0.7, 0.34, 3), trim, [x, 2.2, D / 2 + 0.22], [0, 0, 0], [1, 1, 0.18])
  }
  b.pop()
}

export function fence(b, from, to, height, seed = 5) {
  const r = rng(seed)
  const wood = M(0x54402e, { rough: 1, snow: 0.8, st: 0.75 })
  const len = Math.hypot(to[0] - from[0], to[1] - from[1])
  const n = Math.floor(len / 0.36)
  const ry = Math.atan2(-(to[1] - from[1]), to[0] - from[0])
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t
    if (r() < 0.08) continue
    b.put(box(0.12, 0.8 + r() * 0.25, 0.04), wood, [x, height(x, z) + 0.45, z], [(r() - 0.5) * 0.12, ry, (r() - 0.5) * 0.18])
  }
  for (const y of [0.3, 0.7]) b.rod([from[0], height(...from) + y, from[1]], [to[0], height(...to) + y, to[1]], 0.035, wood, 4)
}

export function campfireLogs(b, p) {
  const log = M(0x2b1a10, { rough: 1, emissive: 0x1a0600 })
  const stone = M(0x55565a, { rough: 1, flat: true, snow: 0.4, st: 0.85 })
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU
    b.rod([p[0] + Math.cos(a) * 0.62, p[1] + 0.08, p[2] + Math.sin(a) * 0.62], [p[0] - Math.cos(a) * 0.06, p[1] + 0.4, p[2] - Math.sin(a) * 0.06], 0.085, log)
  }
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU
    b.put(new THREE.IcosahedronGeometry(0.17, 0), stone, [p[0] + Math.cos(a) * 0.82, p[1] + 0.07, p[2] + Math.sin(a) * 0.82], [i, i * 2, 0])
  }
}

export function lantern(b, p, group) {
  const dark = M(0x23201c, { rough: 0.5, metal: 0.7 })
  b.put(cyl(0.09, 0.11, 0.07, 10), dark, [p[0], p[1] + 0.035, p[2]])
  b.put(cyl(0.065, 0.075, 0.17, 10), M(0xffd490, { emissive: 0xffa63c, ei: 4 }), [p[0], p[1] + 0.16, p[2]])
  b.put(cyl(0.03, 0.1, 0.08, 10), dark, [p[0], p[1] + 0.29, p[2]])
  b.put(torus(0.1, 0.01, 4, 14, PI), dark, [p[0], p[1] + 0.3, p[2]])
  const g = glow(0xffa84a, 1.5, 0.6)
  g.position.set(p[0], p[1] + 0.17, p[2])
  group.add(g)
}

// Блиндаж: насыпь и бревенчатый вход в сторону +Z
export function dugout(b, p, ry = 0, group) {
  const log = M(0x4f3826, { rough: 1, snow: 0.45, st: 0.8 })
  const snowy = M(0xc9d4e2, { rough: 0.95 })
  b.push(p, [0, ry, 0])
  b.put(sph(3.3, 24, 12, TAU, 0, PI / 2), snowy, [0, -0.1, -1.7], [0, 0, 0], [1.35, 0.72, 1.1])
  b.put(box(1.4, 1.75, 0.2), M(0x0a0807, { rough: 1 }), [0, 0.88, 1.52])
  b.put(box(1.2, 1.5, 0.05), M(0x6a4a2c, { rough: 1, emissive: 0x5a2c08, ei: 0.9 }), [0.32, 0.78, 1.64], [0, -0.5, 0])
  for (const x of [-0.85, 0.85]) b.put(cyl(0.16, 0.18, 2, 9), log, [x, 1, 1.68])
  b.put(cyl(0.18, 0.18, 2.4, 9), log, [0, 2.05, 1.68], [0, 0, PI / 2])
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.put(cyl(0.14, 0.14, 1.3 - i * 0.08, 8), log, [s * (1.5 + i * 0.1), 0.14 + i * 0.27, 1.45 - i * 0.04], [0, 0, PI / 2])
  for (let i = 0; i < 8; i++) b.put(cyl(0.13, 0.13, 2.6, 8), log, [-1.1 + i * 0.315, 2.32, 1.0], [PI / 2, 0, 0])
  b.put(cyl(0.12, 0.12, 1.1, 10), M(0x1b1c1f, { rough: 0.6, metal: 0.6 }), [1.6, 2.5, -0.9])
  b.pop()
}

// Дзот с амбразурой в сторону +Z
export function pillbox(b, p, ry = 0) {
  const log = M(0x46321f, { rough: 1, snow: 0.35, st: 0.82 })
  const snowy = M(0xb9c4d4, { rough: 0.95 })
  const black = M(0x050404, { rough: 1 })
  b.push(p, [0, ry, 0])
  b.put(sph(3.6, 28, 14, TAU, 0, PI / 2), snowy, [0, -0.1, -1.35], [0, 0, 0], [1.25, 0.68, 0.95])
  for (const y of [0.18, 0.46, 0.74, 1.46, 1.74]) b.put(cyl(0.16, 0.16, 4.4 - y * 0.6, 10), log, [0, y, 2.0 - y * 0.12], [0, 0, PI / 2])
  for (const s of [-1, 1]) b.put(box(1.25, 0.42, 0.34), log, [s * 1.2, 1.1, 1.86])
  b.put(box(1.2, 0.46, 0.4), black, [0, 1.1, 1.62])
  for (const s of [-0.66, 0.66]) b.put(cyl(0.13, 0.13, 0.6, 8), log, [s, 1.1, 2.03])
  b.put(cyl(0.045, 0.055, 1.0, 8), M(0x16181b, { rough: 0.4, metal: 0.7 }), [0, 1.08, 2.1], [PI / 2, 0, 0])
  b.put(sph(2.2, 20, 8, TAU, 0, PI / 2), snowy, [0, 1.8, -0.4], [0, 0, 0], [1.4, 0.3, 1])
  b.pop()
}

// Огонёк-память: гильза-светильник на снегу рядом с маркером героя
export function emberLight(group, p) {
  const b = new Batch()
  b.put(cyl(0.1, 0.12, 0.2, 12), M(0x8a6a30, { rough: 0.35, metal: 0.85 }), [p[0], p[1] + 0.1, p[2]])
  b.build(group)
  const core = glow(0xffe2a8, 0.55, 1)
  core.position.set(p[0], p[1] + 0.37, p[2])
  const halo = glow(0xff8a2c, 2.3, 0.55)
  halo.position.copy(core.position)
  const q = pool(0xff9a40, 3.2, 3.2, 0.4)
  q.position.set(p[0], p[1] + 0.08, p[2])
  group.add(core, halo, q)
  const ph = p[0] * 3.1 + p[2]
  return t => {
    const f = 0.9 + Math.sin(t * 9 + ph) * 0.06 + Math.sin(t * 17 + ph * 2) * 0.05
    core.scale.setScalar(0.55 * f)
    halo.material.opacity = 0.55 * f
  }
}

/* ---------- миниатюра Кремля для карты ---------- */
export function kremlin(b, p, s = 1) {
  const brick = M(0x93402f, { rough: 0.85 })
  const white = M(0xd8d0bd, { rough: 0.9 })
  const green = M(0x2f4a42, { rough: 0.7, metal: 0.25 })
  const gold = M(0x8d8a7c, { rough: 0.55, metal: 0.45 }) // в 1941 купола и звёзды были укрыты маскировкой
  b.push(p, [0, 0, 0], s)
  const corners = [[-4, 1.8], [3.6, 2.6], [1.2, -3.8]]
  const tower = (x, z, h, w) => {
    b.put(box(w, h, w), brick, [x, h / 2, z])
    b.put(box(w * 1.18, 0.18, w * 1.18), white, [x, h, z])
    b.put(box(w * 0.78, h * 0.42, w * 0.78), brick, [x, h + h * 0.21, z])
    b.put(box(w * 0.92, 0.12, w * 0.92), white, [x, h * 1.43, z])
    b.put(new THREE.ConeGeometry(w * 0.56, h * 0.9, 8), green, [x, h * 1.43 + h * 0.45, z])
    b.put(sph(w * 0.1, 8, 6), gold, [x, h * 2.35, z])
  }
  for (let i = 0; i < 3; i++) {
    const [ax, az] = corners[i], [cx, cz] = corners[(i + 1) % 3]
    const len = Math.hypot(cx - ax, cz - az), ry = Math.atan2(-(cz - az), cx - ax)
    b.put(box(len, 0.95, 0.34), brick, [(ax + cx) / 2, 0.48, (az + cz) / 2], [0, ry, 0])
    for (let k = 0.3; k < len; k += 0.34) b.put(box(0.18, 0.24, 0.36), brick, [ax + ((cx - ax) * k) / len, 1.06, az + ((cz - az) * k) / len], [0, ry, 0])
    tower(ax, az, 1.9, 0.95)
    tower((ax + cx) / 2, (az + cz) / 2, 1.45, 0.72)
  }
  // колокольня и соборы
  b.put(cyl(0.34, 0.42, 3.4, 8), white, [0.2, 1.7, -0.2])
  b.put(cyl(0.26, 0.3, 0.9, 8), white, [0.2, 3.8, -0.2])
  b.put(sph(0.34, 14, 10), gold, [0.2, 4.45, -0.2], [0, 0, 0], [1, 1.15, 1])
  for (const [x, z] of [[-1.5, 0.3], [-0.6, 1.1]]) {
    b.put(box(1.1, 1.0, 0.9), white, [x, 0.5, z])
    for (const [dx, dz, k] of [[0, 0, 1.25], [-0.34, -0.26, 0.8], [0.34, -0.26, 0.8], [-0.34, 0.26, 0.8], [0.34, 0.26, 0.8]]) {
      b.put(cyl(0.11 * k, 0.11 * k, 0.4 * k, 8), white, [x + dx, 1.0 + 0.2 * k, z + dz])
      b.put(sph(0.15 * k, 10, 8), gold, [x + dx, 1.05 + 0.46 * k, z + dz], [0, 0, 0], [1, 1.2, 1])
    }
  }
  b.pop()
}

/* ---------- Вечный огонь ---------- */
export function memorial(b, p, group) {
  const granite = M(0x3a2c2e, { rough: 0.35, metal: 0.25 })
  const light = M(0x8a8188, { rough: 0.55, metal: 0.15 })
  const bronze = M(0x8a6a34, { rough: 0.32, metal: 0.9 })
  b.push(p)
  b.put(cyl(7.6, 7.9, 0.3, 64), light, [0, 0.15, 0])
  b.put(cyl(5.4, 5.6, 0.3, 64), granite, [0, 0.45, 0])
  b.put(cyl(3.2, 3.35, 0.3, 64), light, [0, 0.75, 0])
  const star = (R, r) => {
    const s = []
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - PI / 2, k = i % 2 ? r : R
      s.push([Math.cos(a) * k, Math.sin(a) * k])
    }
    return s
  }
  b.put(extrude(star(2.35, 0.98), 0.34, 0.07), bronze, [0, 1.07, 0], [PI / 2, 0, 0])
  b.put(cyl(0.72, 0.8, 0.3, 36), granite, [0, 1.35, 0])
  b.put(torus(0.55, 0.08, 10, 40), bronze, [0, 1.52, 0], [PI / 2, 0, 0])
  // стела с плитами позади
  for (let i = -3; i <= 3; i++) {
    const h = 3.6 - Math.abs(i) * 0.38
    b.put(rbox(1.5, h, 0.55, 0.06), granite, [i * 1.75, h / 2 + 0.2, -8.2 - Math.abs(i) * 0.14], [0, -i * 0.045, 0])
    b.put(box(1.55, 0.09, 0.6), bronze, [i * 1.75, h + 0.2, -8.2 - Math.abs(i) * 0.14], [0, -i * 0.045, 0])
  }
  // венки и цветы
  const r = rng(77)
  const leaf = M(0x1e4026, { rough: 1, flat: true })
  const red = M(0xb3161c, { rough: 0.55, emissive: 0x350306 })
  for (const [x, z, ry] of [[-3.8, 2.7, 0.5], [3.8, 2.7, -0.5], [0, 5.1, 0]]) {
    b.push([x, z > 4 ? 0.62 : 0.95, z], [-0.5, ry, 0])
    b.put(torus(0.5, 0.15, 8, 28), leaf, [0, 0.35, 0])
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU
      b.put(sph(0.075, 7, 5), red, [Math.cos(a) * 0.5, 0.35 + Math.sin(a) * 0.5, 0.13])
    }
    b.pop()
  }
  for (let i = 0; i < 40; i++) {
    const a = r() * TAU, d = 2.55 + r() * 0.55
    const x = Math.cos(a) * d, z = Math.sin(a) * d
    if (z < 0.4) continue
    b.rod([x, 0.93, z], [x + 0.32, 0.95, z + (r() - 0.5) * 0.2], 0.012, leaf, 3)
    b.put(sph(0.065, 7, 5), red, [x + 0.34, 0.96, z], [0, 0, 0], [1.2, 0.8, 1])
  }
  b.pop()
}

export function benchStrip(text, w, h) {
  const [c, g] = mkCanvas(1024, Math.round((1024 * h) / w))
  g.font = `800 ${Math.round(c.height * 0.64)}px "Fira Sans Extra Condensed", sans-serif`
  g.fillStyle = '#e8c98a'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 512, c.height / 2)
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true }))
}
