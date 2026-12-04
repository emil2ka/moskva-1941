// Блокадный Ленинград: тёмные дома, замаскированные шпили и купола, мосты, аэростаты, трамвай
import * as THREE from 'three'
import { M, Batch, box, rbox, cyl, sph, torus, extrude, lathe, glow } from '../engine/kit.js'
import { rng, mkCanvas, canvasTex, PI, TAU } from '../engine/util.js'

// Фасад: окна затемнены, редкие щели тёплого света
function facade(seed, tone) {
  const [c, g] = mkCanvas(256)
  const [e, ge] = mkCanvas(256)
  const r = rng(seed)
  g.fillStyle = tone
  g.fillRect(0, 0, 256, 256)
  ge.fillStyle = '#000'
  ge.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(0,0,0,${r() * 0.12})`
    g.fillRect(r() * 256, r() * 256, 2 + r() * 7, 2 + r() * 7)
  }
  for (let row = 0; row < 4; row++) {
    g.fillStyle = 'rgba(255,255,255,0.14)'
    g.fillRect(0, row * 64, 256, 4)
    for (let col = 0; col < 5; col++) {
      const x = col * 51 + 14, y = row * 64 + 14
      g.fillStyle = 'rgba(235,235,240,0.30)'
      g.fillRect(x - 3, y - 3, 29, 42)
      g.fillStyle = '#0c0f16'
      g.fillRect(x, y, 23, 36)
      // бумажные кресты на стёклах
      g.strokeStyle = 'rgba(200,200,200,0.32)'
      g.lineWidth = 1.6
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + 23, y + 36)
      g.moveTo(x + 23, y)
      g.lineTo(x, y + 36)
      g.stroke()
      if (r() < 0.06) {
        ge.fillStyle = r() < 0.5 ? '#ffb257' : '#c97f36'
        ge.fillRect(x + 2, y + 8 + r() * 10, 19, 10 + r() * 16)
      }
    }
  }
  return [canvasTex(c, { repeat: [1, 1] }), canvasTex(e, { repeat: [1, 1] })]
}

let facades
function facadeMats() {
  if (!facades)
    facades = ['#7b7268', '#6c6f78', '#85765f', '#6f625f'].map((tone, i) => {
      const [map, em] = facade(20 + i, tone)
      return M(0xffffff, { map, emissiveMap: em, emissive: 0xffffff, ei: 1.5, rough: 0.92 })
    })
  return facades
}

// Дом: фасадная текстура с одинаковым шагом окон при любых размерах
function block(b, x, y, z, w, h, d, mat, r) {
  const side = (len, ox, oz, ry) => {
    const p = new THREE.PlaneGeometry(len, h)
    const uv = p.attributes.uv
    const u = Math.max(1, Math.round(len / 7.5)), v = Math.max(0.5, Math.round(h / 3) / 4)
    const shift = Math.floor(r() * 5) / 5
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u + shift, uv.getY(i) * v)
    b.put(p, mat, [x + ox, y + h / 2, z + oz], [0, ry, 0])
  }
  side(w, 0, d / 2, 0)
  side(w, 0, -d / 2, PI)
  side(d, w / 2, 0, PI / 2)
  side(d, -w / 2, 0, -PI / 2)
  const roof = M(0x4a4e57, { rough: 0.7, metal: 0.3, snow: 0.95, st: 0.35 })
  const cornice = M(0xa59d90, { rough: 0.9, snow: 0.9, st: 0.5 })
  b.put(box(w + 0.5, 0.32, d + 0.5), cornice, [x, y + h + 0.1, z])
  b.put(extrude([[-d / 2 - 0.1, 0], [0, 1.1 + d * 0.1], [d / 2 + 0.1, 0]], w + 0.2, 0.02), roof, [x, y + h + 0.25, z], [0, PI / 2, 0])
  const brick = M(0x4a3530, { rough: 1, snow: 0.8, st: 0.7 })
  for (let i = 0; i < Math.floor(w / 3.5); i++) if (r() < 0.75) b.put(box(0.55, 1.1, 0.55), brick, [x - w / 2 + 1.5 + i * 3.5 + r(), y + h + 1.1, z + (r() - 0.5) * d * 0.4])
}

export function houses(b, { rows, x0, x1, y, skip, seed = 6 }) {
  const r = rng(seed)
  const mats = facadeMats()
  for (const [z, hMin, hMax] of rows) {
    let x = x0 + r() * 6
    while (x < x1) {
      const w = 9 + r() * 15
      const h = hMin + r() * (hMax - hMin)
      const d = 7 + r() * 4
      const cx = x + w / 2, cz = z + (r() - 0.5) * 3
      if (!skip || !skip(cx, cz, w, d)) block(b, cx, y, cz, w, h, d, mats[Math.floor(r() * mats.length)], r)
      x += w + (r() < 0.2 ? 3 + r() * 5 : 0.4)
    }
  }
}

const camo = () => M(0x8d939c, { rough: 0.75, metal: 0.25, snow: 0.55, st: 0.75 })
const stone = () => M(0x9b9488, { rough: 0.9, snow: 0.75, st: 0.65 })
const darkRoof = () => M(0x55606a, { rough: 0.6, metal: 0.4, snow: 0.7, st: 0.6 })

function colonnade(b, w, d, h, y, n, mat) {
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w / (n - 1)) * i
    for (const z of [-d / 2, d / 2]) b.put(cyl(0.34, 0.4, h, 9), mat, [x, y + h / 2, z])
  }
}

// Исаакиевский собор: барабан с колоннами и купол (в блокаду закрашен серым)
export function isaac(b, p) {
  const s = stone()
  b.push(p)
  b.put(box(26, 11, 20), s, [0, 5.5, 0])
  colonnade(b, 15, 23, 9, 0.5, 8, s)
  b.put(extrude([[-9, 0], [0, 3.4], [9, 0]], 23.6, 0.05), darkRoof(), [0, 10, 0])
  b.put(box(18, 0.9, 24), s, [0, 9.8, 0])
  for (const x of [-9.5, 9.5]) for (const z of [-7, 7]) {
    b.put(cyl(2, 2, 4, 14), s, [x, 13, z])
    b.put(sph(2.15, 18, 10, TAU, 0, PI / 2), camo(), [x, 15, z], [0, 0, 0], [1, 1.2, 1])
    b.put(cyl(0.4, 0.5, 1.2, 8), s, [x, 17.9, z])
    b.put(sph(0.45, 10, 6, TAU, 0, PI / 2), camo(), [x, 18.5, z])
  }
  b.put(cyl(7.2, 7.4, 2.4, 28), s, [0, 12.2, 0])
  b.put(cyl(5.2, 5.2, 7.6, 28), s, [0, 17.2, 0])
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU
    b.put(cyl(0.32, 0.36, 7, 8), s, [Math.cos(a) * 6.5, 16.9, Math.sin(a) * 6.5])
  }
  b.put(cyl(6.9, 6.9, 0.8, 28), s, [0, 20.8, 0])
  b.put(cyl(5.8, 6, 1.5, 28), s, [0, 21.8, 0])
  b.put(lathe([[5.8, 0], [5.75, 1.5], [5.1, 3.6], [3.7, 5.6], [1.9, 6.8], [0.001, 7.1]], 32), camo(), [0, 22.4, 0])
  b.put(cyl(1.2, 1.4, 2.6, 14), s, [0, 30.2, 0])
  b.put(sph(1.35, 14, 8, TAU, 0, PI / 2), camo(), [0, 31.5, 0], [0, 0, 0], [1, 1.3, 1])
  b.rod([0, 33, 0], [0, 35.4, 0], 0.14, camo())
  b.rod([-0.6, 34.6, 0], [0.6, 34.6, 0], 0.1, camo())
  b.pop()
}

// Петропавловский собор с высоким шпилем и крепостная стена
export function peterPaul(b, p) {
  const s = M(0xa38f72, { rough: 0.9, snow: 0.75, st: 0.65 })
  b.push(p)
  b.put(box(11, 10, 22), s, [0, 5, -13])
  b.put(extrude([[-5.7, 0], [0, 4], [5.7, 0]], 22.4, 0.05), darkRoof(), [0, 10, -13])
  b.put(box(9, 15, 9), s, [0, 7.5, 0])
  b.put(box(9.8, 0.8, 9.8), stone(), [0, 15.2, 0])
  b.put(box(7, 6, 7), s, [0, 18.4, 0])
  b.put(box(7.8, 0.6, 7.8), stone(), [0, 21.6, 0])
  b.put(cyl(3, 3.4, 6, 8), s, [0, 24.9, 0], [0, PI / 8, 0])
  b.put(lathe([[3.5, 0], [3.1, 1.2], [1.8, 2.4], [1.5, 3.2]], 8), camo(), [0, 27.9, 0], [0, PI / 8, 0])
  b.put(cyl(1.15, 1.45, 4.4, 8), s, [0, 33.3, 0], [0, PI / 8, 0])
  b.put(cyl(0.12, 1.35, 25, 8), camo(), [0, 48, 0], [0, PI / 8, 0])
  b.put(sph(0.45, 10, 8), camo(), [0, 60.8, 0])
  b.rod([0, 60.8, 0], [0, 64, 0], 0.1, camo())
  b.rod([-0.8, 62.9, 0], [0.8, 62.9, 0], 0.09, camo())
  for (const y of [8, 12.5, 18.5, 24.8]) b.put(box(1.3, 2, 0.15), M(0x141820, { rough: 0.4 }), [0, y, y < 15 ? 4.55 : y < 22 ? 3.55 : 3.2])
  const wall = M(0x6f5a50, { rough: 1, snow: 0.9, st: 0.6 })
  for (const [x, z, w, ry] of [[-17, 11, 22, 0.28], [4, 14, 22, 0], [25, 9, 22, -0.35]]) {
    b.put(extrude([[-1.7, 0], [1.7, 0], [1.15, 5], [-1.15, 5]], w, 0.04), wall, [x, -0.4, z], [0, PI / 2 + ry, 0])
    b.put(cyl(1.5, 1.8, 6.4, 10), wall, [x - w / 2, 2.6, z + Math.sin(ry) * (w / 2)])
  }
  b.pop()
}

// Адмиралтейство: длинный корпус и башня со шпилем и корабликом
export function admiralty(b, p) {
  const y = M(0xb09a62, { rough: 0.9, snow: 0.7, st: 0.65 })
  const s = stone()
  b.push(p)
  b.put(box(40, 7, 8), y, [0, 3.5, 0])
  b.put(box(40.6, 0.7, 8.6), s, [0, 7.2, 0])
  for (let i = 0; i < 24; i++) if (Math.abs(i - 11.5) > 3) b.put(cyl(0.22, 0.26, 5.6, 7), s, [-19 + i * 1.65, 3, 4.15])
  b.put(box(10, 11, 10), y, [0, 5.5, 0])
  b.put(box(2.8, 4.6, 0.3), M(0x14161c, { rough: 0.6 }), [0, 2.3, 5.05])
  b.put(box(10.8, 0.7, 10.8), s, [0, 11.2, 0])
  b.put(box(6.4, 5.4, 6.4), y, [0, 14.2, 0])
  for (let i = 0; i < 6; i++) {
    const o = -3.6 + i * 1.44
    b.put(cyl(0.2, 0.23, 5, 7), s, [o, 14, 3.8])
    b.put(cyl(0.2, 0.23, 5, 7), s, [o, 14, -3.8])
    b.put(cyl(0.2, 0.23, 5, 7), s, [3.8, 14, o])
    b.put(cyl(0.2, 0.23, 5, 7), s, [-3.8, 14, o])
  }
  b.put(box(8.4, 0.6, 8.4), s, [0, 16.8, 0])
  b.put(lathe([[3.4, 0], [3, 1.5], [1.7, 2.8], [1.05, 3.2]], 18), camo(), [0, 17.1, 0])
  b.put(cyl(1, 1.15, 3.2, 8), s, [0, 21.8, 0])
  b.put(cyl(0.08, 0.95, 15, 8), camo(), [0, 30.8, 0])
  b.put(extrude([[-0.9, 0.3], [-0.6, -0.1], [0.7, -0.1], [1.1, 0.4]], 0.16), camo(), [0, 38.5, 0])
  b.put(extrude([[-0.1, 0.3], [0.75, 0.55], [-0.1, 1.5]], 0.05), camo(), [0, 38.5, 0])
  b.pop()
}

export function bridge(b, x, z0, z1, deckY = 3) {
  const s = M(0x77716a, { rough: 0.9, snow: 0.85, st: 0.6 })
  const iron = M(0x23272e, { rough: 0.5, metal: 0.6, snow: 0.5, st: 0.75 })
  const len = Math.abs(z1 - z0)
  const mid = (z0 + z1) / 2
  b.put(box(8, 0.8, len), s, [x, deckY, mid])
  const spans = 5
  for (let i = 0; i <= spans; i++) {
    const z = z0 + ((z1 - z0) * i) / spans
    b.put(box(9, deckY + 0.5, 2.4), s, [x, (deckY + 0.5) / 2 - 0.4, z])
    for (const sx of [-3.8, 3.8]) {
      b.rod([x + sx, deckY, z], [x + sx, deckY + 3.2, z], 0.09, iron)
      b.put(sph(0.28, 8, 6), iron, [x + sx, deckY + 3.4, z])
    }
  }
  const seg = len / spans
  for (let i = 0; i < spans; i++) {
    const z = Math.min(z0, z1) + seg * (i + 0.5)
    for (const sx of [-3.6, 3.6]) b.put(torus(seg / 2 - 1.1, 0.22, 6, 24, PI), iron, [x + sx, deckY - 0.4 - (seg / 2 - 1.1) * 0.38, z], [0, PI / 2, 0], [1, 0.4, 1])
  }
  for (const sx of [-3.9, 3.9]) {
    b.put(box(0.14, 0.12, len), iron, [x + sx, deckY + 1.4, mid])
    for (let z = Math.min(z0, z1); z < Math.max(z0, z1); z += 1.5) b.put(box(0.08, 1, 0.08), iron, [x + sx, deckY + 0.9, z])
  }
}

export function embankment(b, { x0, x1, z, y, face = 1 }) {
  const granite = M(0x6c5f5c, { rough: 0.85, snow: 0.9, st: 0.7 })
  const iron = M(0x1c2026, { rough: 0.45, metal: 0.65, snow: 0.55, st: 0.75 })
  const len = x1 - x0, mid = (x0 + x1) / 2
  b.put(box(len, y + 1, 1.2), granite, [mid, (y - 1) / 2, z])
  b.put(box(len, 0.3, 1.5), granite, [mid, y + 0.1, z])
  for (let x = x0; x <= x1; x += 5) b.put(box(0.6, 1.15, 0.6), granite, [x, y + 0.8, z])
  b.put(box(len, 0.1, 0.14), iron, [mid, y + 1.15, z])
  b.put(box(len, 0.08, 0.1), iron, [mid, y + 0.45, z])
  for (let x = x0; x <= x1; x += 0.62) b.put(box(0.06, 0.8, 0.06), iron, [x, y + 0.75, z])
}

export function balloon() {
  const g = new THREE.Group()
  const b = new Batch()
  const skin = M(0x9aa1ab, { rough: 0.55, metal: 0.35 })
  b.put(sph(2.2, 24, 16), skin, [0, 0, 0], [0, 0, 0], [2.5, 1, 1])
  for (const r of [0, (2 * PI) / 3, (4 * PI) / 3]) {
    b.push([-4.3, 0, 0], [r, 0, 0])
    b.put(sph(1, 14, 10), skin, [-0.4, -1.45, 0], [0, 0, -0.25], [1.7, 0.75, 0.55])
    b.pop()
  }
  const wire = M(0x6a7080, { rough: 0.8 })
  for (const x of [-2.4, 0, 2.4]) b.rod([x, -2, 0], [0, -9, 0], 0.025, wire, 3)
  b.rod([0, -9, 0], [0, -70, 0], 0.03, wire, 3)
  b.build(g, { cast: false, receive: false })
  return g
}

// Застывший трамвай
export function tram(b, p, ry = 0) {
  const red = M(0x7a2a22, { rough: 0.55, metal: 0.35, snow: 0.8, st: 0.75 })
  const cream = M(0xc9b88e, { rough: 0.7, metal: 0.2, snow: 0.8, st: 0.75 })
  const dark = M(0x14171c, { rough: 0.3, metal: 0.7 })
  const frost = M(0x7f93a8, { rough: 0.25, metal: 0.4 })
  b.push(p, [0, ry, 0])
  b.put(rbox(9.4, 1.15, 2.4, 0.22), red, [0, 1.2, 0])
  b.put(box(9.2, 0.14, 2.42), cream, [0, 1.82, 0])
  for (let i = 0; i <= 8; i++) for (const s of [-1.15, 1.15]) b.put(box(0.16, 1.05, 0.1), cream, [-4.4 + i * 1.1, 2.4, s])
  for (const s of [-1.12, 1.12]) b.put(box(8.8, 0.98, 0.03), frost, [0, 2.4, s])
  for (const x of [-4.55, 4.55]) {
    b.put(box(0.05, 0.98, 2.2), frost, [x, 2.4, 0])
    b.put(sph(0.16, 10, 8), M(0xb8c0c8, { rough: 0.2, metal: 0.7 }), [x * 1.04, 1.25, 0])
  }
  b.put(rbox(9.5, 0.34, 2.5, 0.16), cream, [0, 3.05, 0])
  b.put(rbox(6.6, 0.38, 1.4, 0.14), red, [0, 3.34, 0])
  b.rod([-1, 3.45, 0], [0.3, 4.5, 0], 0.035, dark)
  b.rod([0.3, 4.5, 0], [-0.7, 5.4, 0], 0.035, dark)
  b.rod([-0.7, 5.4, -0.7], [-0.7, 5.4, 0.7], 0.035, dark)
  b.put(box(8.6, 0.4, 1.8), dark, [0, 0.58, 0])
  for (const x of [-3, -1.9, 1.9, 3]) for (const s of [-0.8, 0.8]) b.put(cyl(0.38, 0.38, 0.14, 16), dark, [x, 0.38, s], [PI / 2, 0, 0])
  b.pop()
}

export function speakerPole(b, p, group, headY = 6.2) {
  const wood = M(0x4b382a, { rough: 1, snow: 0.7, st: 0.75 })
  const black = M(0x15171b, { rough: 0.38, metal: 0.65, side: THREE.DoubleSide, snow: 0.55, st: 0.8 })
  b.push(p)
  b.put(cyl(0.14, 0.2, headY + 1.2, 10), wood, [0, (headY + 1.2) / 2, 0])
  b.put(box(1.7, 0.12, 0.12), wood, [0, headY + 0.85, 0])
  b.rod([0, headY, 0], [0.55, headY, 0], 0.07, black)
  b.put(lathe([[0.14, 0], [0.16, 0.4], [0.24, 0.75], [0.46, 1.1], [0.82, 1.38], [0.9, 1.42], [0.86, 1.43]], 30), black, [0.55, headY, 0], [0, 0, -PI / 2])
  b.put(sph(0.23, 14, 10), black, [0.5, headY, 0])
  b.pop()
  const wire = M(0x20232a)
  for (const s of [-0.7, 0.7]) b.rod([p[0] + s, p[1] + headY + 0.92, p[2]], [p[0] + s * 6 - 18, p[1] + headY - 0.4, p[2] - 5], 0.012, wire, 3)
  const g = glow(0xffd9a0, 1.4, 0.4)
  g.position.set(p[0] + 1.7, p[1] + headY, p[2])
  group.add(g)
}
