// Техника и фронтовые вещи: танки, ежи, орудие, пулемёт «Максим», мешки, проволока, «катюша»
import * as THREE from 'three'
import { M, box, rbox, cyl, sph, torus, extrude, lathe } from '../engine/kit.js'
import { rng, TAU, PI } from '../engine/util.js'

const steelDark = () => M(0x1a1c1f, { rough: 0.55, metal: 0.65, snow: 0.35, st: 0.85 })
const rubber = () => M(0x151515, { rough: 0.95 })

// Гусеница: замкнутый контур с траками
function track(b, { len, h, w, x, mat }) {
  const r = h / 2
  const a = len / 2 - r
  const path = []
  const N = 54
  const per = 4 * a + TAU * r
  for (let i = 0; i < N; i++) {
    let s = (i / N) * per
    if (s < 2 * a) path.push([-a + s, 2 * r, 0])
    else if (s < 2 * a + PI * r) {
      const t = (s - 2 * a) / r
      path.push([a + Math.sin(t) * r, r + Math.cos(t) * r, -t])
    } else if (s < 4 * a + PI * r) path.push([a - (s - 2 * a - PI * r), 0, PI])
    else {
      const t = (s - 4 * a - PI * r) / r
      path.push([-a - Math.sin(t) * r, r - Math.cos(t) * r, -t + PI])
    }
  }
  // контур строится вдоль Z (вперёд), поэтому наклон трака — вокруг X
  for (const [z, y, rot] of path) b.put(box(w, 0.09, (per / N) * 0.86), mat, [x, y + 0.04, z], [-rot, 0, 0])
}

function wheel(b, x, y, z, r, w, mat, hub) {
  b.put(cyl(r, r, w, 18), mat, [x, y, z], [0, 0, PI / 2])
  b.put(cyl(r * 0.62, r * 0.62, w + 0.04, 14), hub, [x, y, z], [0, 0, PI / 2])
  b.put(cyl(r * 0.18, r * 0.18, w + 0.12, 8), mat, [x, y, z], [0, 0, PI / 2])
}

// Профиль задан как (вдоль корпуса, вверх), ширина — по X
function hull(b, pts, width, mat, bevel = 0.05) {
  b.put(extrude(pts, width, bevel), mat, [0, 0, 0], [0, -PI / 2, 0])
}

export function germanTank(b, { p, ry = 0, turret = 0, wreck = false, s = 1, tilt = 0 }) {
  const paint = wreck ? M(0x1f1c1b, { rough: 0.9, metal: 0.3, snow: 0.25, st: 0.8 }) : M(0x474d55, { rough: 0.6, metal: 0.35, snow: 0.55, st: 0.8 })
  const dark = steelDark()
  b.push(p, [tilt, ry, tilt * 0.6], s)
  for (const x of [-1.18, 1.18]) {
    track(b, { len: 5.2, h: 0.86, w: 0.44, x, mat: dark })
    for (let i = 0; i < 6; i++) wheel(b, x, 0.4, -1.75 + i * 0.7, 0.31, 0.3, rubber(), paint)
    wheel(b, x, 0.56, 2.15, 0.27, 0.28, dark, paint)
    wheel(b, x, 0.56, -2.15, 0.29, 0.28, dark, paint)
    b.put(box(0.56, 0.06, 5.35), paint, [x, 0.99, 0])
    b.put(rbox(0.34, 0.22, 1.1, 0.04), paint, [x * 1.03, 1.12, -1.3])
  }
  hull(b, [[-2.45, 0.5], [2.15, 0.45], [2.62, 0.92], [2.45, 1.02], [1.65, 1.12], [1.45, 1.55], [-1.55, 1.55], [-2.6, 1.2]], 1.9, paint)
  b.put(box(2.2, 0.36, 3.0), paint, [0, 1.36, -0.15])
  b.put(box(0.4, 0.12, 0.08), dark, [-0.45, 1.42, 1.37])
  b.push([0, 1.58, -0.2], [wreck ? 0.07 : 0, turret, wreck ? -0.06 : 0])
  hull(b, [[-1.0, 0], [0.95, 0], [0.78, 0.68], [-0.9, 0.7]], 1.62, paint, 0.09)
  b.put(rbox(0.95, 0.5, 0.3, 0.07), paint, [0, 0.34, 0.97])
  b.put(cyl(0.085, 0.1, 2.3, 10), dark, [0, 0.36, 2.15], [PI / 2 + (wreck ? 0.12 : -0.015), 0, 0])
  b.put(cyl(0.13, 0.13, 0.28, 10), dark, [0, 0.36 + (wreck ? -0.14 : 0.02), 3.2], [PI / 2 + (wreck ? 0.12 : -0.015), 0, 0])
  b.put(cyl(0.4, 0.43, 0.3, 14), paint, [-0.2, 0.82, -0.45])
  b.put(cyl(0.34, 0.34, 0.05, 14), dark, [-0.2, 0.99, -0.45])
  b.put(rbox(1.35, 0.4, 0.36, 0.06), paint, [0, 0.35, -1.17])
  b.rod([0.55, 0.7, -0.7], [0.62, 1.95, -0.85], 0.012, dark)
  b.pop()
  b.pop()
}

export function t34(b, { p, ry = 0, turret = 0, s = 1, white = false }) {
  const paint = white ? M(0xb9c1ca, { rough: 0.7, metal: 0.2, snow: 0.8, st: 0.75 }) : M(0x3d4a31, { rough: 0.65, metal: 0.25, snow: 0.55, st: 0.82 })
  const dark = steelDark()
  b.push(p, [0, ry, 0], s)
  for (const x of [-1.26, 1.26]) {
    track(b, { len: 5.6, h: 0.98, w: 0.52, x, mat: dark })
    for (let i = 0; i < 5; i++) wheel(b, x, 0.5, -1.72 + i * 0.86, 0.41, 0.3, rubber(), paint)
    wheel(b, x, 0.55, 2.38, 0.3, 0.3, dark, paint)
    wheel(b, x, 0.55, -2.38, 0.33, 0.3, dark, paint)
  }
  hull(b, [[-2.75, 0.72], [-2.35, 0.45], [2.3, 0.45], [3.0, 0.98], [1.6, 1.62], [-1.9, 1.62], [-2.85, 1.15]], 1.95, paint)
  for (const x of [-1.24, 1.24]) hull2(b, x, paint)
  b.put(cyl(0.2, 0.2, 0.05, 14), dark, [0.45, 1.3, 2.35], [0.45, 0, 0])
  for (const x of [-0.55, 0.55]) b.put(cyl(0.1, 0.1, 0.5, 8), dark, [x, 0.95, -2.9], [PI / 2, 0, 0])
  b.push([0, 1.64, 0.35], [0, turret, 0])
  b.put(cyl(0.78, 0.98, 0.66, 8), paint, [0, 0.33, 0], [0, PI / 8, 0], [1, 1, 1.12])
  b.put(rbox(0.82, 0.42, 0.42, 0.14), paint, [0, 0.33, 0.97])
  b.put(cyl(0.085, 0.11, 2.4, 10), paint, [0, 0.33, 2.3], [PI / 2 - 0.03, 0, 0])
  b.put(cyl(0.3, 0.3, 0.09, 14), dark, [-0.25, 0.7, -0.15])
  b.put(sph(0.045, 6, 6), M(0xc0261c, { emissive: 0x3a0a06 }), [0.84, 0.4, 0])
  b.pop()
  b.pop()
}
function hull2(b, x, mat) {
  b.push([x, 0, 0], [0, -PI / 2, 0])
  b.put(extrude([[-2.8, 1.05], [2.85, 1.05], [2.25, 1.4], [-2.55, 1.4]], 0.56, 0.03), mat)
  b.pop()
}

export function hedgehog(b, p, ry = 0, s = 1) {
  const m = M(0x33302d, { rough: 0.65, metal: 0.55, snow: 0.7, st: 0.55 })
  b.push([p[0], p[1] + 0.62 * s, p[2]], [0, ry, 0], s)
  const beam = r => {
    b.push([0, 0, 0], r)
    b.put(box(0.17, 2.15, 0.04), m, [0, 0, -0.06])
    b.put(box(0.17, 2.15, 0.04), m, [0, 0, 0.06])
    b.put(box(0.04, 2.15, 0.12), m)
    b.pop()
  }
  beam([0, 0, 0.95])
  beam([0, 0, -0.95])
  beam([0.95, PI / 2, 0])
  b.pop()
}

export function sandbags(b, path, { rows = 3, seed = 2 } = {}) {
  const r = rng(seed)
  const m = M(0x8b7b58, { rough: 1, snow: 0.8, st: 0.6 })
  const g = rbox(0.72, 0.24, 0.4, 0.11)
  for (let k = 1; k < path.length; k++) {
    const [ax, ay, az] = path[k - 1], [bx, by, bz] = path[k]
    const len = Math.hypot(bx - ax, bz - az)
    const n = Math.max(1, Math.round(len / 0.7))
    const ry = Math.atan2(-(bz - az), bx - ax)
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < n; i++) {
        const t = (i + (row % 2 ? 0.5 : 0) + 0.25) / n
        if (t > 1.02) continue
        b.put(g, m, [ax + (bx - ax) * t + (r() - 0.5) * 0.07, ay + (by - ay) * t + 0.12 + row * 0.215, az + (bz - az) * t + (r() - 0.5) * 0.07], [(r() - 0.5) * 0.06, ry + (r() - 0.5) * 0.12, (r() - 0.5) * 0.06])
      }
    }
  }
}

export function atGun(b, p, ry = 0) {
  const paint = M(0x44502f, { rough: 0.6, metal: 0.3, snow: 0.7, st: 0.75 })
  const dark = steelDark()
  b.push(p, [0, ry, 0])
  for (const x of [-0.72, 0.72]) {
    b.put(torus(0.4, 0.085, 8, 22), rubber(), [x, 0.48, 0], [0, PI / 2, 0])
    b.put(cyl(0.34, 0.34, 0.09, 16), paint, [x, 0.48, 0], [0, 0, PI / 2])
  }
  b.rod([-0.7, 0.48, 0], [0.7, 0.48, 0], 0.07, dark)
  for (const x of [-1, 1]) b.rod([x * 0.2, 0.48, -0.1], [x * 0.95, 0.08, -1.9], 0.075, paint)
  b.put(box(1.5, 0.72, 0.045), paint, [0, 0.98, 0.22], [-0.2, 0, 0])
  for (const x of [-1, 1]) b.put(box(0.42, 0.6, 0.045), paint, [x * 0.9, 0.92, 0.12], [-0.2, x * 0.45, 0])
  b.put(rbox(0.26, 0.24, 0.8, 0.05), paint, [0, 0.82, -0.12])
  b.put(cyl(0.062, 0.085, 1.95, 10), dark, [0, 0.9, 1.0], [PI / 2 - 0.035, 0, 0])
  b.pop()
}

export function maxim(b, p, ry = 0) {
  const paint = M(0x39422c, { rough: 0.55, metal: 0.4, snow: 0.5, st: 0.82 })
  const dark = steelDark()
  b.push(p, [0, ry, 0])
  for (const x of [-0.33, 0.33]) {
    b.put(torus(0.22, 0.035, 8, 20), dark, [x, 0.255, 0.05], [0, PI / 2, 0])
    for (let i = 0; i < 4; i++) b.put(box(0.025, 0.42, 0.025), paint, [x, 0.255, 0.05], [(i * PI) / 4, 0, 0])
  }
  b.rod([-0.34, 0.255, 0.05], [0.34, 0.255, 0.05], 0.025, dark)
  b.rod([0, 0.25, 0], [0, 0.05, -0.92], 0.035, paint)
  b.rod([0, 0.25, 0], [0, 0.45, 0.02], 0.045, dark)
  b.put(rbox(0.15, 0.17, 0.5, 0.03), dark, [0, 0.53, -0.07])
  b.put(cyl(0.085, 0.085, 0.66, 16), paint, [0, 0.54, 0.5], [PI / 2, 0, 0])
  for (const z of [0.2, 0.8]) b.put(cyl(0.095, 0.095, 0.05, 16), dark, [0, 0.54, z], [PI / 2, 0, 0])
  b.put(cyl(0.025, 0.025, 0.2, 8), dark, [0, 0.54, 0.93], [PI / 2, 0, 0])
  b.put(box(0.58, 0.44, 0.025), paint, [0, 0.6, 0.27], [-0.12, 0, 0])
  b.put(rbox(0.18, 0.16, 0.3, 0.025), paint, [-0.25, 0.46, -0.02])
  b.pop()
}

export function barbedWire(b, from, to, height, seed = 4) {
  const r = rng(seed)
  const wire = M(0x2c2a28, { rough: 0.6, metal: 0.6 })
  const post = M(0x4a3524, { rough: 1, snow: 0.7, st: 0.8 })
  const len = Math.hypot(to[0] - from[0], to[1] - from[1])
  const n = Math.round(len / 2.2)
  const pts = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t
    const y = height(x, z)
    pts.push([x, y, z])
    b.rod([x, y - 0.2, z], [x + (r() - 0.5) * 0.25, y + 0.95, z + (r() - 0.5) * 0.25], 0.06, post)
  }
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], c = pts[i]
    for (const [h0, h1] of [[0.85, 0.85], [0.45, 0.45], [0.2, 0.85], [0.85, 0.2]]) {
      let prev = null
      for (let k = 0; k <= 6; k++) {
        const t = k / 6
        const q = [a[0] + (c[0] - a[0]) * t + (r() - 0.5) * 0.06, a[1] + (c[1] - a[1]) * t + h0 + (h1 - h0) * t - Math.sin(t * PI) * 0.1, a[2] + (c[2] - a[2]) * t]
        if (prev) b.rod(prev, q, 0.009, wire, 3)
        prev = q
      }
    }
  }
}

// БМ-13 на грузовике: направляющие подняты вперёд-вверх
export function katyusha(b, p, ry = 0) {
  const paint = M(0x3c472e, { rough: 0.65, metal: 0.25, snow: 0.55, st: 0.82 })
  const dark = steelDark()
  const glass = M(0x1a2430, { rough: 0.15, metal: 0.6 })
  b.push(p, [0, ry, 0])
  for (const [x, z] of [[-0.98, 2.2], [0.98, 2.2], [-0.98, -0.85], [0.98, -0.85], [-0.98, -2.0], [0.98, -2.0]]) {
    b.put(cyl(0.5, 0.5, 0.34, 18), rubber(), [x, 0.5, z], [0, 0, PI / 2])
    b.put(cyl(0.22, 0.22, 0.38, 10), paint, [x, 0.5, z], [0, 0, PI / 2])
    if (z > 0) b.put(torus(0.62, 0.07, 6, 18, PI), paint, [x, 0.55, z], [0, PI / 2, 0])
  }
  b.put(box(1.3, 0.22, 5.6), dark, [0, 0.82, 0])
  b.put(rbox(1.15, 0.8, 1.35, 0.2), paint, [0, 1.3, 2.35])
  b.put(box(1.0, 0.66, 0.06), dark, [0, 1.28, 3.05])
  b.put(rbox(2.05, 1.35, 1.35, 0.18), paint, [0, 1.62, 1.1])
  for (const x of [-0.45, 0.45]) {
    b.put(box(0.74, 0.46, 0.04), glass, [x, 1.9, 1.79])
    b.put(sph(0.16, 12, 8), M(0xffe0ac, { emissive: 0xffb45a, ei: 2.5 }), [x * 1.7, 1.3, 2.82])
  }
  b.put(box(2.15, 0.14, 3.1), paint, [0, 1.12, -1.35])
  b.push([0, 2.35, -0.85], [-0.4, 0, 0])
  for (let i = 0; i < 8; i++) {
    const x = -0.98 + i * 0.28
    b.put(box(0.07, 0.16, 5.0), paint, [x, 0, 0.3])
  }
  for (const z of [-1.9, -0.2, 1.5, 2.6]) b.put(box(2.2, 0.08, 0.12), dark, [0, -0.1, z])
  for (let i = 0; i < 5; i++) {
    const x = -0.84 + i * 0.42
    b.put(cyl(0.07, 0.07, 1.1, 8), M(0x6a6f5e, { rough: 0.5, metal: 0.5 }), [x, 0.17, 1.4], [PI / 2, 0, 0])
    b.put(new THREE.ConeGeometry(0.07, 0.3, 8), dark, [x, 0.17, 2.1], [PI / 2, 0, 0])
  }
  b.pop()
  for (const x of [-0.75, 0.75]) b.rod([x, 1.15, -1.6], [x, 2.3, -0.9], 0.08, dark)
  b.pop()
}

export function ammoCrate(b, p, ry = 0) {
  const wood = M(0x5c4a2c, { rough: 0.95, snow: 0.45, st: 0.8 })
  b.push(p, [0, ry, 0])
  b.put(rbox(0.95, 0.38, 0.45, 0.025), wood, [0, 0.19, 0])
  for (const x of [-0.3, 0.3]) b.put(box(0.07, 0.4, 0.47), M(0x2e2a22, { rough: 0.6, metal: 0.4 }), [x, 0.19, 0])
  b.pop()
}

export function shellCasing(b, p, ry) {
  b.put(lathe([[0.001, 0], [0.06, 0], [0.06, 0.26], [0.045, 0.32]], 8), M(0x9a7a3a, { rough: 0.4, metal: 0.8 }), p, [PI / 2, ry, 0])
}
