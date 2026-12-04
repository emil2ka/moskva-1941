// Фигурки людей: шинель, ушанка или каска, винтовка; позы собираются из стержней
import { M, rbox, sph, cyl, box, lathe } from '../engine/kit.js'

const C = {
  coat: 0x57513f, coatW: 0xc9d0da, coatS: 0x6d6b45, coatG: 0x41454a,
  skin: 0xb98c6e, boot: 0x1f1a16, valenki: 0x3c3834, belt: 0x2a1e14,
  wood: 0x4d3220, steel: 0x1d2024, helmet: 0x4a4d3a, hat: 0x6b5b45, bag: 0x5c5236,
}

const HIPS = 0.92

export function person(b, o = {}) {
  const {
    p = [0, 0, 0], ry = 0, s = 1,
    coat = 'coat', hat = 'ushanka', pose = 'stand', gun = 'rifle', bag = true, snow = 0.55,
  } = o
  const body = M(C[coat] ?? coat, { rough: 0.95, snow, st: 0.72 })
  const skin = M(C.skin, { rough: 0.8 })
  const boot = M(coat === 'coatS' ? C.boot : C.valenki, { rough: 1 })
  const belt = M(C.belt, { rough: 0.8 })
  const steel = M(C.steel, { rough: 0.45, metal: 0.6 })
  const wood = M(C.wood, { rough: 0.8 })

  b.push(p, [0, ry, 0], s)
  const prone = pose === 'prone'
  const kneel = pose === 'kneel'
  const run = pose === 'run'
  if (prone) b.push([0, 0.24, -0.7], [Math.PI / 2 - 0.05, 0, 0])

  // ноги
  const hip = kneel ? 0.55 : HIPS
  const legs = {
    stand: [[[-0.12, 0.45, 0.01], [-0.14, 0.06, 0]], [[0.12, 0.45, 0.01], [0.14, 0.06, 0]]],
    prone: [[[-0.16, 0.45, 0], [-0.24, 0.06, 0]], [[0.16, 0.45, 0], [0.24, 0.06, 0]]],
    kneel: [[[-0.14, 0.42, 0.34], [-0.14, 0.06, 0.28]], [[0.13, 0.1, 0.12], [0.14, 0.09, -0.36]]],
    run: [[[-0.13, 0.55, 0.34], [-0.13, 0.12, 0.28]], [[0.13, 0.46, -0.18], [0.14, 0.2, -0.58]]],
    wave: null, march: [[[-0.12, 0.48, 0.18], [-0.12, 0.07, 0.27]], [[0.12, 0.47, -0.1], [0.12, 0.08, -0.26]]],
    march2: [[[-0.12, 0.47, -0.1], [-0.12, 0.08, -0.26]], [[0.12, 0.48, 0.18], [0.12, 0.07, 0.27]]],
  }
  const L = legs[pose] || legs.stand
  L.forEach(([knee, foot], i) => {
    const x = i ? 0.11 : -0.11
    b.rod([x, hip, 0], knee, 0.11, body, 12, 0.082)
    b.rod(knee, foot, 0.086, boot, 12, 0.068)
    b.put(sph(0.084, 12, 10), body, knee)
    b.put(rbox(0.17, 0.13, 0.3, 0.06), boot, [foot[0], Math.max(0.065, foot[1] - 0.02), foot[2] + 0.07])
  })

  // корпус
  const lean = run ? 0.34 : kneel ? 0.14 : 0
  b.push([0, hip, 0], [lean, 0, 0])
  const skirt = kneel || run || prone ? 0.2 : 0.34
  b.put(lathe([[0.001, -skirt], [0.262, -skirt], [0.235, -skirt * 0.55], [0.21, 0.02], [0.188, 0.14], [0.205, 0.28], [0.238, 0.43], [0.225, 0.53], [0.17, 0.6], [0.09, 0.65], [0.001, 0.66]], 20), body, [0, 0, 0], [0, 0, 0], [1, 1, 0.72])
  // плечи, поднятый воротник и застёжка
  b.rod([-0.19, 0.52, -0.005], [0.19, 0.52, -0.005], 0.084, body, 12)
  for (const sx of [-1, 1]) b.put(sph(0.09, 12, 10), body, [sx * 0.205, 0.52, -0.005])
  b.put(cyl(0.088, 0.11, 0.085, 16, true), M(C[coat] ?? coat, { rough: 0.95, snow, st: 0.72, side: 2 }), [0, 0.665, -0.006])
  for (let i = 0; i < 4; i++) b.put(sph(0.014, 6, 5), belt, [0.035, 0.17 + i * 0.105, 0.147 + (i === 2 ? 0.024 : i === 3 ? 0.012 : 0)])
  b.put(cyl(0.213, 0.215, 0.07, 14), belt, [0, 0.08, 0], [0, 0, 0], [1, 1, 0.76])
  b.put(rbox(0.1, 0.13, 0.07, 0.02), belt, [-0.13, 0.03, 0.15])
  if (bag && !prone) b.put(rbox(0.32, 0.36, 0.17, 0.07), M(C.bag, { rough: 1, snow, st: 0.7 }), [0, 0.32, -0.23])

  // голова
  b.put(cyl(0.065, 0.07, 0.1, 8), skin, [0, 0.69, 0])
  b.push([0, 0.82, 0.01], [prone ? -1.25 : -lean * 0.8, 0, 0])
  b.put(sph(0.118, 18, 14), skin, [0, 0, 0], [0, 0, 0], [0.94, 1.08, 1])
  b.put(sph(0.026, 8, 6), skin, [0, -0.018, 0.115], [0, 0, 0], [0.8, 1.2, 0.9])
  for (const sx of [-1, 1]) b.put(sph(0.014, 6, 5), M(0x2a1c14, { rough: 0.6 }), [sx * 0.04, 0.012, 0.108])
  if (hat === 'helmet') {
    const h = M(C.helmet, { rough: 0.55, metal: 0.3, snow: 0.8, st: 0.7 })
    b.put(sph(0.158, 16, 8, Math.PI * 2, 0, Math.PI * 0.52), h, [0, 0.025, -0.008])
    b.put(cyl(0.166, 0.176, 0.025, 18), h, [0, 0.025, -0.008])
  } else if (hat === 'ushanka') {
    const f = M(C.hat, { rough: 1, snow: 0.35, st: 0.8 })
    b.put(sph(0.145, 14, 8, Math.PI * 2, 0, Math.PI * 0.52), f, [0, 0.035, -0.01])
    b.put(rbox(0.3, 0.1, 0.27, 0.04), f, [0, 0.07, -0.015])
    for (const sx of [-1, 1]) b.put(rbox(0.055, 0.17, 0.14, 0.025), f, [sx * 0.14, -0.04, -0.01], [0, 0, sx * 0.14])
    b.put(sph(0.02, 6, 4), M(0xc8281e, { emissive: 0x4a0805 }), [0, 0.09, 0.13])
  } else if (hat === 'papakha') {
    b.put(cyl(0.14, 0.135, 0.17, 14), M(0x8e8a84, { rough: 1 }), [0, 0.12, -0.01])
    b.put(sph(0.02, 6, 4), M(0xc8281e, { emissive: 0x4a0805 }), [0, 0.1, 0.135])
  } else if (hat === 'pilotka') {
    b.put(rbox(0.2, 0.09, 0.27, 0.035), M(C.coatS, { rough: 1 }), [0, 0.12, -0.01], [-0.12, 0, 0])
    b.put(sph(0.018, 6, 4), M(0xc8281e, { emissive: 0x4a0805 }), [0, 0.12, 0.125])
  } else if (hat === 'scarf') {
    const f = M(o.scarf ?? 0x6a2f2c, { rough: 1, snow: 0.3, st: 0.8 })
    b.put(sph(0.15, 14, 10, Math.PI * 2, 0, Math.PI * 0.62), f, [0, 0.015, -0.022], [-0.35, 0, 0])
    b.put(rbox(0.19, 0.22, 0.09, 0.04), f, [0, -0.1, -0.09], [0.25, 0, 0])
  }
  b.pop()

  // руки и оружие (в системе корпуса)
  const arm = (side, elbow, hand) => {
    b.rod([side * 0.222, 0.53, 0], elbow, 0.082, body, 12, 0.062)
    b.rod(elbow, hand, 0.062, body, 12, 0.047)
    b.put(sph(0.063, 12, 10), body, elbow)
    b.put(sph(0.052, 8, 6), M(0x3a2c20, { rough: 1 }), hand)
  }
  const rifle = (butt, muzzle, scope = false) => {
    const d = muzzle.map((v, i) => v - butt[i])
    const at = k => butt.map((v, i) => v + d[i] * k)
    b.rod(butt, at(0.36), 0.045, wood, 6, 0.027)
    b.rod(at(0.34), at(0.76), 0.027, wood, 6, 0.022)
    b.rod(at(0.3), muzzle, 0.015, steel, 6)
    b.rod(muzzle, at(1.18), 0.006, steel, 4)
    if (scope) b.rod(at(0.34).map((v, i) => v + (i === 1 ? 0.075 : 0)), at(0.56).map((v, i) => v + (i === 1 ? 0.075 : 0)), 0.026, steel, 8)
  }
  if (pose === 'wave') {
    arm(-1, [-0.34, 0.74, 0.04], [-0.42, 1.02, 0.08])
    arm(1, [0.31, 0.27, 0], [0.3, 0.0, 0.04])
  } else if (run) {
    arm(-1, [-0.3, 0.3, 0.17], [-0.1, 0.27, 0.34])
    arm(1, [0.32, 0.32, 0.02], [0.19, 0.15, 0.2])
    if (gun) rifle([0.28, 0.06, 0.06], [-0.2, 0.37, 0.5])
  } else if (gun && (pose === 'aim' || kneel || prone)) {
    const y = prone ? 0.8 : 0.52
    if (prone) {
      arm(-1, [-0.28, 0.72, 0.2], [-0.04, 0.86, 0.17])
      arm(1, [0.28, 0.65, 0.18], [0.07, 0.68, 0.19])
      rifle([0.08, 0.56, 0.2], [-0.03, 1.2, 0.2], o.scope)
    } else {
      arm(-1, [-0.21, y - 0.26, 0.31], [-0.01, y - 0.06, 0.54])
      arm(1, [0.37, y - 0.2, 0.04], [0.13, y - 0.07, 0.23])
      rifle([0.17, y - 0.05, 0.07], [0.0, y + 0.03, 0.78], o.scope)
    }
  } else if (pose === 'point') {
    arm(-1, [-0.31, 0.27, 0.02], [-0.3, 0.01, 0.06])
    arm(1, [0.29, 0.55, 0.28], [0.27, 0.62, 0.58])
  } else if (pose === 'binoc') {
    arm(-1, [-0.31, 0.37, 0.2], [-0.09, 0.78, 0.18])
    arm(1, [0.31, 0.37, 0.2], [0.09, 0.78, 0.18])
    b.put(rbox(0.19, 0.075, 0.1, 0.02), steel, [0, 0.81, 0.19])
  } else if (pose === 'cheer') {
    arm(-1, [-0.38, 0.75, 0.04], [-0.42, 1.04, 0.1])
    arm(1, [0.38, 0.75, 0.04], [0.45, 1.02, 0.08])
  } else {
    arm(-1, [-0.31, 0.27, -0.01], [-0.3, 0.01, 0.07])
    if (gun) {
      arm(1, [0.33, 0.28, 0.02], [0.27, 0.19, 0.19])
      rifle([0.27, -0.08, 0.2], [0.24, 0.76, 0.15])
    } else arm(1, [0.31, 0.27, -0.01], [0.3, 0.01, 0.07])
  }
  b.pop()
  if (prone) b.pop()
  b.pop()
}

// Женщина с санками: на санках бидон с водой
export function womanWithSled(b, p, ry = 0) {
  b.push(p, [0, ry, 0])
  person(b, { coat: 'coatG', hat: 'scarf', pose: 'march', gun: null, bag: false })
  const wood = M(0x6a4a2c, { rough: 0.9, snow: 0.35, st: 0.8 })
  const iron = M(0x26282c, { rough: 0.5, metal: 0.6 })
  for (const sx of [-0.28, 0.28]) {
    b.put(box(0.04, 0.05, 1.05), iron, [sx, 0.03, -1.7])
    b.rod([sx, 0.03, -1.17], [sx, 0.22, -1.03], 0.022, iron)
    for (const z of [-2.1, -1.4]) b.rod([sx, 0.04, z], [sx, 0.24, z], 0.02, wood)
  }
  for (let i = 0; i < 4; i++) b.put(box(0.66, 0.04, 0.2), wood, [0, 0.27, -2.14 + i * 0.27])
  b.put(cyl(0.2, 0.2, 0.46, 16), M(0x8a8f94, { rough: 0.4, metal: 0.7, snow: 0.5, st: 0.8 }), [0, 0.53, -1.72])
  b.put(cyl(0.09, 0.18, 0.12, 12), iron, [0, 0.81, -1.72])
  b.rod([-0.27, 0.86, 0.0], [-0.24, 0.26, -1.1], 0.012, M(0x9a8a6a))
  b.pop()
}
