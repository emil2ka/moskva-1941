// Алма-Ата: отправка эшелона на закате и Вечный огонь ночью, за ними Заилийский Алатау
import * as THREE from 'three'
import { M, Batch, box, rbox, cyl, terrain, glow, pool } from '../engine/kit.js'
import { noise2, fbm, smooth, lerp, rng, clamp, PI } from '../engine/util.js'
import { createSmoke, createFire, createEmbers } from '../engine/fx.js'
import { pines, poplars, tufts, scatter, rocks } from '../models/nature.js'
import { person } from '../models/people.js'
import { track, locomotive, wagon, station, lamp, signBoard } from '../models/rail.js'
import { memorial, benchStrip } from '../models/props.js'
import { groundMat, dist } from './common.js'

const MEM = [-140, -10]

export function buildAlmaty() {
  const group = new THREE.Group()
  const n = noise2(5), n2 = noise2(61)
  const updates = []

  const height = (x, z) => {
    const far = smooth(-95, -330, z)
    let h = (fbm(n, x * 0.02, z * 0.02) - 0.5) * 2.4 * smooth(26, 70, Math.abs(z + 5))
    if (far > 0) {
      const ridge = 1 - Math.abs(fbm(n2, x * 0.012, z * 0.012, 5) * 2 - 1)
      const peaks = Math.pow(ridge, 2.6) * 58 + fbm(n, x * 0.035, z * 0.035, 5) * 24
      h += far * far * peaks
    }
    const m = 1 - smooth(12, 28, dist(x, z, ...MEM))
    return lerp(h, 0, m)
  }
  const color = (x, z, h, c) => {
    const k = fbm(n2, x * 0.09, z * 0.09)
    if (h > 5) {
      const snowline = smooth(26, 38, h + (fbm(n, x * 0.07, z * 0.07) - 0.5) * 18)
      c.setRGB(0.045 + k * 0.05, 0.062 + k * 0.045, 0.07 + k * 0.05)
      if (h < 18) c.lerp(new THREE.Color(0.035, 0.07, 0.035), smooth(18, 6, h) * 0.8)
      c.lerp(new THREE.Color(0.72, 0.76, 0.86), snowline)
    } else {
      c.setRGB(0.12 + k * 0.1, 0.105 + k * 0.075, 0.035 + k * 0.02)
      if (Math.abs(z) < 8 && x > -75) c.lerp(new THREE.Color(0.11, 0.085, 0.065), 0.8)
      if (dist(x, z, ...MEM) < 15) c.setRGB(0.06 + k * 0.02, 0.055 + k * 0.02, 0.058 + k * 0.02)
    }
  }
  group.add(terrain({ size: 760, seg: 300, center: [-60, -150], height, color, mat: groundMat(760, { bump: 0.35 }) }))

  const b = new Batch()
  track(b, -110, 90, 0, 0)

  // эшелон
  locomotive(b, [10, 0.42, 0])
  for (const x of [-2.5, -10.7, -18.9, -27.1, -35.3]) wagon(b, [x, 0.42, 0])
  const banner = (text, x) => {
    const s = signBoard(text, { w: 2.25, h: 0.42, bg: '#8f1d16', fg: '#f2dcae', font: '800 92px "Fira Sans Extra Condensed"', glowing: 0.3 })
    s.position.set(x, 2.55, 1.325)
    group.add(s)
  }
  banner('НАШЕ ДЕЛО ПРАВОЕ!', -4.97)
  banner('ВСЁ ДЛЯ ФРОНТА!', -13.17)

  // перрон
  const deck = M(0x6a5844, { rough: 0.95 })
  const edge = M(0x8d7a62, { rough: 0.9 })
  b.put(box(66, 0.62, 3.8), deck, [-13, 0.31, 4.3])
  b.put(box(66, 0.1, 0.2), edge, [-13, 0.66, 2.45])
  for (let x = -46; x < 20; x += 0.9) b.put(box(0.03, 0.01, 3.75), M(0x3c3024), [x, 0.626, 4.3])
  const Y = 0.62
  const r = rng(24)
  // бойцы у дверей вагонов
  for (const door of [-2.5, -10.7, -18.9, -27.1]) {
    for (let i = 0; i < 5; i++) {
      const x = door - 2 + i * 0.95 + r() * 0.35, z = 2.9 + r() * 1.5
      person(b, { p: [x, Y, z], ry: PI + (r() - 0.5) * 2.4, coat: 'coatS', hat: r() < 0.6 ? 'pilotka' : 'helmet', pose: r() < 0.2 ? 'march' : 'stand', gun: r() < 0.6 ? 'rifle' : null, snow: 0 })
    }
    person(b, { p: [door - 0.45, 1.8, 0.92], ry: (r() - 0.5) * 0.6, coat: 'coatS', hat: 'pilotka', pose: 'wave', snow: 0 })
    person(b, { p: [door + 0.4, 1.8, 0.55], ry: (r() - 0.5) * 0.8, coat: 'coatS', hat: 'pilotka', gun: null, snow: 0 })
  }
  // провожающие
  const scarves = [0x8a2e28, 0xd8cfc0, 0x2f4a6a, 0x6a5a2a, 0xe0dccf]
  for (let i = 0; i < 13; i++) {
    const x = -24 + i * 2.35 + r() * 1.2, z = 5.1 + r() * 1.1
    const child = r() < 0.22
    person(b, { p: [x, Y, z], ry: PI + (r() - 0.5) * 0.7, s: child ? 0.66 : 0.95, coat: r() < 0.5 ? 'coatG' : 'coat', hat: 'scarf', scarf: scarves[i % 5], pose: r() < 0.45 ? 'wave' : 'stand', gun: null, bag: false, snow: 0 })
  }
  person(b, { p: [4.4, Y, 3.6], ry: -2.5, coat: 'coatS', hat: 'papakha', pose: 'point', snow: 0 })
  for (let i = 0; i < 9; i++) b.put(rbox(0.55 + r() * 0.3, 0.32 + r() * 0.25, 0.4, 0.05), M(r() < 0.5 ? 0x6c5632 : 0x4a4d36, { rough: 1 }), [-30 + r() * 38, Y + 0.2, 2.95 + r() * 2.6], [0, r() * 3, 0])

  for (const x of [-31, -15, 0.8, 15.5]) lamp(b, [x, Y, 5.7], group)
  station(b, [-3, 0, -17], group)
  b.put(box(60, 0.4, 5), deck, [-8, 0.2, -8.2])
  for (const x of [-24, -13, 9, 20]) lamp(b, [x, 0.4, -7.5], group, { h: 3.2 })

  // мемориал
  memorial(b, [MEM[0], 0, MEM[1]], group)
  for (const [x, z] of [[-11, 5], [11, 5], [-8.5, -4], [8.5, -4]]) lamp(b, [MEM[0] + x, 0, MEM[1] + z], group, { h: 1.3, color: 0xffc47a })
  b.build(group)

  const motto = benchStrip('НИКТО НЕ ЗАБЫТ, НИЧТО НЕ ЗАБЫТО', 10.4, 0.82)
  motto.position.set(MEM[0], 4.55, MEM[1] - 7.9)
  group.add(motto)
  const eternal = createFire({ s: 1.05, n: 130 })
  eternal.position.set(MEM[0], 1.52, MEM[1])
  group.add(eternal)
  updates.push(eternal.userData.update)
  const sp = createEmbers({ n: 150, r: 4.5, rise: 18 })
  sp.position.set(MEM[0], 1.8, MEM[1])
  group.add(sp)
  const fp = pool(0xff9438, 15, 15, 0.42)
  fp.position.set(MEM[0], 0.93, MEM[1])
  group.add(fp)

  // деревья
  const keep = (x, z) => !(Math.abs(z) < 12 && x > -78) && dist(x, z, ...MEM) > 15 && !(Math.abs(x + 3) < 12 && z > -23 && z < -9)
  const rows = []
  for (let x = -75; x < 62; x += 4.4) {
    if (Math.abs(x + 3) > 12) rows.push({ p: [x + r(), 0, -22 - r() * 2], s: 0.9 + r() * 0.35 })
    rows.push({ p: [x + 2 + r(), 0, -31 - r() * 3], s: 0.85 + r() * 0.4 })
  }
  for (const z of [-24, -18, -12, -6, 0]) for (const x of [-173, -167, -113, -107]) rows.push({ p: [x + r() * 2, 0, z - 6 + r() * 2], s: 1 + r() * 0.3 })
  poplars(group, rows)
  const spr = scatter({ n: 520, x: [-290, 150], z: [-175, -38], keep, height, s: [0.8, 1.7], seed: 8 })
  for (const dx of [-13, -16.5, -20, 13, 16.5, 20]) for (const dz of [-9, -3.5, 2.5]) spr.push({ p: [MEM[0] + dx + r(), 0, MEM[1] + dz + r() * 2], r: [0, r() * 6, 0], s: 0.85 + r() * 0.35 })
  for (let x = -168; x <= -112; x += 4.2) spr.push({ p: [x + r() * 2, 0, MEM[1] - 14 - r() * 5], r: [0, r() * 6, 0], s: 1 + r() * 0.5 })
  pines(group, spr, { snow: false, color: 0x1d3a2c })
  tufts(group, scatter({ n: 1100, x: [-60, 45], z: [6.6, 26], height, seed: 4, s: [0.5, 1.1] }), 0x8a7438)
  tufts(group, scatter({ n: 500, x: [-165, -115], z: [-4, 18], keep: (x, z) => dist(x, z, ...MEM) > 8.4, height, seed: 14, s: [0.5, 1] }), 0x3f4a32)
  rocks(group, scatter({ n: 90, x: [-80, 70], z: [8, 30], height, seed: 16, s: [0.08, 0.3] }), { color: 0x6a5c4c, snow: false })

  // пар паровоза
  const smoke = createSmoke({ s: 0.95, n: 60, color: 0xb8a8a0, opacity: 0.42, rise: 13, drift: [-9, -1.5] })
  smoke.position.set(13.6, 4.95, 0)
  const steam = createSmoke({ s: 0.45, n: 26, color: 0xd8ccc4, opacity: 0.35, rise: 3.5, drift: [1.2, 2.4] })
  steam.position.set(13.4, 0.9, 1.1)
  group.add(smoke, steam)
  const head = glow(0xffd890, 3.4, 0.65)
  head.position.set(14.75, 4.05, 0)
  group.add(head)

  const lights = [
    { p: [-2.5, 2.7, 1.9], color: 0xffa04a, i: 14, d: 11 },
    { p: [-10.7, 2.7, 1.9], color: 0xffa04a, i: 14, d: 11 },
    { p: [0.8, 4.1, 5.4], color: 0xffb45a, i: 16, d: 13 },
    { p: [-15, 4.1, 5.4], color: 0xffb45a, i: 16, d: 13 },
    { p: [15.5, 4.1, 5.4], color: 0xffb45a, i: 16, d: 13 },
    { p: [-3, 3.5, -11.5], color: 0xffa04a, i: 24, d: 15 },
    { p: [MEM[0], 3.0, MEM[1] + 0.4], color: 0xff8a32, i: 75, d: 30, flicker: 0.16 },
    { p: [MEM[0] - 8, 3.4, MEM[1] - 4.8], color: 0xffc080, i: 30, d: 16 },
    { p: [MEM[0] + 8, 3.4, MEM[1] - 4.8], color: 0xffc080, i: 30, d: 16 },
    { p: [MEM[0], 5.5, MEM[1] - 5.5], color: 0xffb468, i: 28, d: 13 },
  ]

  return { group, lights, height, update: t => updates.forEach(f => f(t)) }
}
