// Железная дорога: полотно, паровоз, теплушки, вокзал, фонари
import * as THREE from 'three'
import { M, box, rbox, cyl, sph, torus, extrude, lathe, glow, pool } from '../engine/kit.js'
import { mkCanvas, canvasTex, rng, PI, TAU } from '../engine/util.js'

// Путь идёт вдоль X
export function track(b, x0, x1, z, y, { snow = 0 } = {}) {
  const rail = M(0x6f6a66, { rough: 0.35, metal: 0.85 })
  const sleeper = M(0x3a2a1e, { rough: 1, snow, st: 0.7 })
  const gravel = M(0x57504a, { rough: 1, flat: true, snow: snow * 0.9, st: 0.65 })
  const len = x1 - x0
  b.push([0, y, z])
  b.put(extrude([[-2.3, -0.5], [2.3, -0.5], [1.55, 0.12], [-1.55, 0.12]], len), gravel, [(x0 + x1) / 2, 0, 0], [0, PI / 2, 0])
  for (let x = x0; x < x1; x += 0.66) b.put(box(0.24, 0.13, 2.5), sleeper, [x, 0.17, 0])
  for (const s of [-0.78, 0.78]) {
    b.put(box(len, 0.1, 0.07), rail, [(x0 + x1) / 2, 0.33, s])
    b.put(box(len, 0.045, 0.13), rail, [(x0 + x1) / 2, 0.395, s])
  }
  b.pop()
}

function railWheel(b, x, r, paint, rim) {
  for (const s of [-0.8, 0.8]) {
    b.put(torus(r - 0.05, 0.06, 8, 26), rim, [x, r, s])
    for (let i = 0; i < 6; i++) b.put(box(0.07, (r - 0.07) * 2, 0.05), paint, [x, r, s], [0, 0, (i * PI) / 6])
    b.put(cyl(r * 0.2, r * 0.2, 0.18, 10), rim, [x, r, s], [PI / 2, 0, 0])
  }
}

// Паровоз смотрит в +X, y = головка рельса
export function locomotive(b, p) {
  const black = M(0x15171a, { rough: 0.42, metal: 0.65 })
  const green = M(0x1f3a2b, { rough: 0.45, metal: 0.5 })
  const red = M(0x9a2318, { rough: 0.5, metal: 0.4 })
  const brass = M(0xc09440, { rough: 0.3, metal: 0.9 })
  const lit = M(0xffdca0, { emissive: 0xffa84a, ei: 2.2 })
  b.push(p)
  b.put(box(9.4, 0.28, 2.1), black, [0, 1.52, 0])
  b.put(cyl(0.9, 0.9, 5.4, 28), black, [0.9, 2.62, 0], [0, 0, PI / 2])
  for (const x of [-1.2, 0.2, 1.6, 2.9]) b.put(torus(0.915, 0.035, 6, 36), brass, [x, 2.62, 0], [0, PI / 2, 0])
  b.put(cyl(0.96, 0.96, 0.85, 28), black, [3.95, 2.62, 0], [0, 0, PI / 2])
  b.put(sph(0.93, 28, 10, PI * 2, 0, PI / 2), black, [4.37, 2.62, 0], [0, 0, -PI / 2], [1, 0.22, 1])
  b.put(torus(0.55, 0.035, 6, 30), brass, [4.56, 2.62, 0], [0, PI / 2, 0])
  // звезда на дымовой коробке
  const star = []
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + PI / 2, r = i % 2 ? 0.13 : 0.34
    star.push([Math.cos(a) * r, Math.sin(a) * r])
  }
  b.put(extrude(star, 0.08, 0.02), M(0xd0301f, { rough: 0.35, metal: 0.4, emissive: 0x3a0703 }), [4.62, 2.62, 0], [0, PI / 2, 0])
  b.put(lathe([[0.001, 0], [0.3, 0], [0.24, 0.35], [0.28, 0.85], [0.38, 0.95], [0.36, 1.05], [0.001, 1.05]], 20), black, [3.6, 3.4, 0])
  b.put(sph(0.42, 18, 10, PI * 2, 0, PI / 2), brass, [1.9, 3.44, 0])
  b.put(sph(0.34, 18, 10, PI * 2, 0, PI / 2), black, [0.35, 3.47, 0])
  b.put(cyl(0.07, 0.07, 0.4, 8), brass, [-0.8, 3.62, 0])
  b.put(sph(0.2, 12, 10), lit, [4.45, 3.62, 0])
  b.put(cyl(0.25, 0.25, 0.3, 14), black, [4.3, 3.62, 0], [0, 0, PI / 2])
  // будка
  b.put(box(2.35, 1.35, 2.45), green, [-2.9, 2.32, 0])
  for (const s of [-1.2, 1.2]) {
    for (const x of [-3.98, -2.9, -1.82]) b.put(box(0.12, 1.05, 0.06), green, [x, 3.52, s])
    b.put(box(0.92, 0.82, 0.02), lit, [-3.44, 3.48, s * 0.96])
    b.put(box(0.92, 0.82, 0.02), lit, [-2.36, 3.48, s * 0.96])
    b.put(box(2.35, 0.1, 0.08), red, [-2.9, 3.0, s * 1.02])
  }
  b.put(extrude([[-1.4, 0], [-1.05, 0.32], [0, 0.46], [1.05, 0.32], [1.4, 0]], 2.65, 0.03), black, [-2.9, 4.0, 0], [0, PI / 2, 0])
  // колёса, дышла, цилиндры
  for (const x of [-1.7, -0.1, 1.5]) railWheel(b, x, 0.78, red, black)
  for (const x of [3.1, 4.05]) railWheel(b, x, 0.42, red, black)
  railWheel(b, -3.35, 0.46, red, black)
  for (const s of [-0.98, 0.98]) {
    b.put(box(3.5, 0.12, 0.07), brass, [-0.1, 0.66, s])
    b.rod([1.5, 0.78, s], [3.2, 0.95, s], 0.06, brass)
    b.put(cyl(0.33, 0.33, 1.05, 16), black, [3.65, 1.05, s], [0, 0, PI / 2])
    b.put(box(8.6, 0.06, 0.04), red, [0, 1.68, s * 1.1])
    b.rod([-4.1, 2.45, s * 0.92], [4.2, 2.45, s * 0.92], 0.025, brass)
  }
  // буферный брус и метельник
  b.put(box(0.25, 0.4, 2.5), red, [4.8, 1.35, 0])
  for (let i = -5; i <= 5; i++) b.rod([4.82, 1.15, i * 0.22], [5.55 - Math.abs(i) * 0.09, 0.18, i * 0.23], 0.035, red)
  // тендер
  b.put(box(3.9, 1.7, 2.3), green, [-6.5, 2.1, 0])
  b.put(box(4.0, 0.14, 2.4), black, [-6.5, 3.0, 0])
  const coal = M(0x0b0b0d, { rough: 0.5, metal: 0.4, flat: true })
  const r = rng(8)
  for (let i = 0; i < 70; i++) b.put(new THREE.IcosahedronGeometry(0.18 + r() * 0.18, 0), coal, [-8.1 + r() * 3.2, 3.05 + r() * 0.22, (r() - 0.5) * 1.9], [r() * 3, r() * 3, 0])
  for (const x of [-7.85, -6.95, -6.05, -5.15]) railWheel(b, x, 0.44, red, black)
  b.pop()
}

let plankT
function planks() {
  if (plankT) return plankT
  const [c, g] = mkCanvas(256)
  const r = rng(12)
  for (let i = 0; i < 16; i++) {
    const v = 200 + r() * 55
    g.fillStyle = `rgb(${v},${v},${v})`
    g.fillRect(i * 16, 0, 16, 256)
    g.fillStyle = 'rgba(0,0,0,0.55)'
    g.fillRect(i * 16, 0, 2, 256)
    for (let k = 0; k < 26; k++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.16})`
      g.fillRect(i * 16 + r() * 14, r() * 256, 1 + r() * 2, 8 + r() * 40)
    }
  }
  plankT = canvasTex(c)
  return plankT
}
export const wagonMat = () => M(0x74392a, { map: planks(), rough: 0.85 })

// Теплушка с открытой дверью в сторону +Z
export function wagon(b, p) {
  const wood = wagonMat()
  const dark = M(0x1b1c1f, { rough: 0.5, metal: 0.6 })
  const warm = M(0x7a4a22, { emissive: 0xc8742c, ei: 0.9, rough: 1 })
  b.push(p)
  b.put(box(7.4, 0.25, 2.5), dark, [0, 1.22, 0])
  b.put(box(7.4, 2.35, 0.1), wood, [0, 2.5, -1.25])
  for (const s of [-1, 1]) {
    b.put(box(2.45, 2.35, 0.1), wood, [s * 2.47, 2.5, 1.25])
    b.put(box(0.1, 2.35, 2.5), wood, [s * 3.69, 2.5, 0])
    b.put(box(0.12, 2.35, 0.14), dark, [s * 1.25, 2.5, 1.28])
    b.put(box(0.12, 2.35, 0.14), dark, [s * 3.62, 2.5, 1.28])
    b.rod([s * 1.35, 1.4, 1.33], [s * 3.55, 3.6, 1.33], 0.035, dark)
    b.put(box(0.55, 0.38, 0.04), warm, [s * 2.5, 3.05, 1.31])
  }
  b.put(box(2.5, 2.2, 0.05), warm, [0, 2.45, -1.17])
  b.put(box(2.5, 0.06, 2.3), M(0x6a4226, { rough: 1, emissive: 0x2a1405 }), [0, 1.38, 0])
  b.put(box(1.9, 2.3, 0.1), wood, [2.3, 2.48, 1.4])
  b.put(box(7.5, 0.07, 0.08), dark, [0, 3.72, 1.42])
  b.put(extrude([[-1.38, 0], [-1.05, 0.34], [0, 0.52], [1.05, 0.34], [1.38, 0]], 7.55, 0.03), M(0x3c3f42, { rough: 0.6, metal: 0.45 }), [0, 3.68, 0], [0, PI / 2, 0])
  b.put(cyl(0.11, 0.11, 0.55, 10), dark, [1.4, 4.35, -0.2])
  for (const x of [-2.6, -1.55, 1.55, 2.6]) railWheel(b, x, 0.44, dark, dark)
  for (const x of [-3.9, 3.9]) b.put(box(0.55, 0.14, 0.3), dark, [x, 1.18, 0])
  b.rod([-1.2, 1.4, 1.5], [-1.2, 1.4, 1.5001], 0.001, dark)
  b.pop()
}

export function signBoard(text, { w = 4, h = 0.8, bg = '#e9e0cb', fg = '#1d2433', font = '800 86px "Fira Sans Extra Condensed"', glowing = 0.25 } = {}) {
  const cw = 1024, ch = Math.round((1024 * h) / w)
  const [c, g] = mkCanvas(cw, ch)
  g.fillStyle = bg
  g.fillRect(0, 0, cw, ch)
  g.strokeStyle = fg
  g.lineWidth = ch * 0.04
  g.strokeRect(ch * 0.08, ch * 0.08, cw - ch * 0.16, ch - ch * 0.16)
  g.fillStyle = fg
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let size = Math.round(ch * 0.62)
  const set = s => (g.font = font.replace(/\d+px/, s + 'px'))
  set(size)
  while (g.measureText(text).width > cw * 0.86 && size > 20) set((size -= 4))
  g.fillText(text, cw / 2, ch * 0.53)
  const t = canvasTex(c)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glowing }))
  return m
}

export function station(b, p, group) {
  const wall = M(0xd9bd8a, { rough: 0.95 })
  const trim = M(0xf0e6d0, { rough: 0.9 })
  const roof = M(0x6e342a, { rough: 0.65, metal: 0.25 })
  const win = M(0xffd9a0, { emissive: 0xffa040, ei: 1.5 })
  const frame = M(0x4c3626, { rough: 0.9 })
  b.push(p)
  b.put(box(17, 4.2, 6), wall, [0, 2.1, 0])
  b.put(box(6, 5.6, 6.5), wall, [0, 2.8, 0])
  b.put(extrude([[-3.7, 0], [0, 2.1], [3.7, 0]], 17.8, 0.05), roof, [0, 4.15, 0], [0, PI / 2, 0])
  b.put(extrude([[-3.4, 0], [0, 2.0], [3.4, 0]], 7.2, 0.05), roof, [0, 5.55, 0])
  b.put(extrude([[-3.0, 0.05], [0, 1.82], [3.0, 0.05]], 6.6, 0.02), wall, [0, 5.55, 0])
  b.put(torus(0.46, 0.08, 8, 28), trim, [0, 6.3, 3.34])
  b.put(cyl(0.44, 0.44, 0.06, 28), win, [0, 6.3, 3.3], [PI / 2, 0, 0])
  b.put(box(17.2, 0.22, 6.2), trim, [0, 4.15, 0])
  b.put(box(17.2, 0.4, 6.2), M(0x8d7a66, { rough: 1 }), [0, 0.2, 0])
  const window = (x, y, w, h, z) => {
    b.put(box(w + 0.26, h + 0.26, 0.1), trim, [x, y, z])
    b.put(box(w, h, 0.06), win, [x, y, z + 0.05])
    b.put(box(0.07, h, 0.06), frame, [x, y, z + 0.08])
    b.put(box(w, 0.07, 0.06), frame, [x, y + h * 0.18, z + 0.08])
    b.put(new THREE.CircleGeometry(w / 2 + 0.13, 16, 0, PI), trim, [x, y + h / 2 + 0.1, z + 0.08])
  }
  for (const x of [-7.2, -5.4, -3.9, 3.9, 5.4, 7.2]) window(x, 2.1, 0.82, 1.55, 3.02)
  for (const x of [-1.7, 1.7]) window(x, 2.2, 0.9, 1.75, 3.27)
  b.put(box(1.4, 2.7, 0.12), frame, [0, 1.35, 3.27])
  // навес
  for (const x of [-8, -5.6, -3.2, 3.2, 5.6, 8]) b.put(cyl(0.07, 0.09, 3, 8), frame, [x, 1.5, 4.7])
  b.put(box(17.4, 0.14, 2), roof, [0, 3.1, 3.95], [0.16, 0, 0])
  b.pop()
  const s = signBoard('АЛМА-АТА', { w: 4.6, h: 0.9 })
  s.position.set(p[0], p[1] + 4.75, p[2] + 3.34)
  group.add(s)
}

export function lamp(b, p, group, { color = 0xffb45a, h = 3.6, light = true } = {}) {
  const dark = M(0x1c1d22, { rough: 0.5, metal: 0.65 })
  b.put(cyl(0.06, 0.1, h, 8), dark, [p[0], p[1] + h / 2, p[2]])
  b.put(new THREE.ConeGeometry(0.34, 0.24, 14), dark, [p[0], p[1] + h + 0.22, p[2]])
  b.put(sph(0.15, 12, 10), M(0xffe2b0, { emissive: 0xffa940, ei: 3 }), [p[0], p[1] + h + 0.03, p[2]])
  const g = glow(color, 2.6, 0.55)
  g.position.set(p[0], p[1] + h + 0.03, p[2])
  group.add(g)
  if (light) {
    const q = pool(color, 7, 7, 0.28)
    q.position.set(p[0], p[1] + 0.07, p[2])
    group.add(q)
  }
}
