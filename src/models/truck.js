// Полуторка ГАЗ-АА. Смотрит в +Z, колёса — отдельные узлы, чтобы крутиться
import * as THREE from 'three'
import { M, Batch, box, rbox, cyl, sph, torus, extrude, glow, pool } from '../engine/kit.js'
import { createBeam } from '../engine/fx.js'
import { rng, PI } from '../engine/util.js'

export function createTruck({ cargo = 'sacks', lights = true, seed = 1 } = {}) {
  const paint = M(0x4c5a3a, { rough: 0.6, metal: 0.25, snow: 0.7, st: 0.8 })
  const wood = M(0x6e5a38, { rough: 0.9, snow: 0.55, st: 0.8 })
  const dark = M(0x16181a, { rough: 0.55, metal: 0.55 })
  const rubber = M(0x121212, { rough: 0.95 })
  const glass = M(0x1a2636, { rough: 0.12, metal: 0.7, emissive: 0x3a2410 })
  const lamp = M(0xfff0c8, { emissive: 0xffc060, ei: 5 })
  const tail = M(0x6a0e08, { emissive: 0xff2410, ei: 2.4 })
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)
  const b = new Batch()
  // рама
  for (const x of [-0.5, 0.5]) b.put(box(0.12, 0.18, 4.9), dark, [x, 0.72, -0.1])
  // капот с радиатором
  b.put(extrude([[-0.52, 0], [0.52, 0], [0.5, 0.52], [0.34, 0.72], [-0.34, 0.72], [-0.5, 0.52]], 1.15, 0.03), paint, [0, 0.82, 1.9])
  b.put(extrude([[-0.46, -0.04], [0.46, -0.04], [0.44, 0.55], [0.28, 0.76], [-0.28, 0.76], [-0.44, 0.55]], 0.13, 0.03), M(0x9aa0a4, { rough: 0.35, metal: 0.85 }), [0, 0.84, 2.52])
  b.put(box(0.72, 0.62, 0.03), dark, [0, 1.16, 2.59])
  for (let i = -4; i <= 4; i++) b.put(box(0.025, 0.6, 0.03), M(0x9aa0a4, { rough: 0.35, metal: 0.85 }), [i * 0.08, 1.16, 2.61])
  b.put(cyl(0.06, 0.07, 0.09, 10), dark, [0, 1.65, 2.5])
  // крылья
  for (const s of [-1, 1]) {
    b.push([s * 0.8, 0, 0], [0, -PI / 2, 0])
    b.put(extrude([[1.02, 0.52], [1.14, 0.88], [1.4, 1.06], [1.9, 1.1], [2.36, 0.99], [2.62, 0.72], [2.66, 0.6], [2.54, 0.6], [2.5, 0.7], [2.28, 0.9], [1.9, 0.99], [1.46, 0.96], [1.23, 0.8], [1.13, 0.52]], 0.42, 0.04), dark)
    b.put(extrude([[0.18, 0.5], [1.16, 0.5], [1.16, 0.58], [0.18, 0.58]], 0.36, 0.015), dark)
    b.pop()
    // фары
    b.rod([s * 0.5, 1.05, 2.3], [s * 0.66, 1.27, 2.45], 0.03, dark)
    b.put(sph(0.14, 16, 12), dark, [s * 0.68, 1.31, 2.45], [0, 0, 0], [1, 1, 1.15])
    b.put(cyl(0.105, 0.105, 0.04, 18), lamp, [s * 0.68, 1.31, 2.6], [PI / 2, 0, 0])
    b.put(box(0.1, 0.1, 0.04), tail, [s * 0.86, 0.86, -2.57])
  }
  b.put(box(1.75, 0.08, 0.1), dark, [0, 0.66, 2.72])
  // кабина
  b.put(rbox(1.56, 0.74, 1.12, 0.07), paint, [0, 1.19, 0.76])
  for (const x of [-0.75, 0.75]) for (const z of [0.24, 1.27]) b.put(box(0.09, 0.72, 0.09), paint, [x, 1.88, z])
  b.put(box(0.07, 0.66, 0.07), paint, [0, 1.88, 1.29])
  b.put(box(1.46, 0.66, 0.03), glass, [0, 1.88, 1.25])
  for (const x of [-0.76, 0.76]) b.put(box(0.02, 0.62, 0.96), glass, [x, 1.88, 0.76])
  b.put(box(1.5, 0.72, 0.06), paint, [0, 1.88, 0.23])
  b.put(rbox(1.68, 0.17, 1.28, 0.08), paint, [0, 2.31, 0.77])
  for (const s of [-1, 1]) {
    b.put(box(0.015, 0.62, 0.015), dark, [s * 0.79, 1.18, 0.35])
    b.put(box(0.015, 0.62, 0.015), dark, [s * 0.79, 1.18, 1.15])
    b.put(box(0.04, 0.035, 0.13), M(0x9aa0a4, { rough: 0.35, metal: 0.85 }), [s * 0.8, 1.4, 0.46])
  }
  // кузов
  b.put(box(1.96, 0.1, 2.75), wood, [0, 1.08, -1.2])
  for (const s of [-0.96, 0.96]) {
    for (let i = 0; i < 3; i++) b.put(box(0.07, 0.165, 2.75), wood, [s, 1.24 + i * 0.19, -1.2])
    for (const z of [-2.5, -1.65, -0.75, 0.12]) b.put(box(0.1, 0.62, 0.08), dark, [s * 1.02, 1.37, z])
  }
  for (const z of [-2.56, 0.16]) for (let i = 0; i < 3; i++) b.put(box(1.96, 0.165, 0.07), wood, [0, 1.24 + i * 0.19, z])
  const r = rng(seed)
  if (cargo === 'sacks') {
    const sack = M(0xb3a278, { rough: 1, snow: 0.65, st: 0.72 })
    for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 2 - k * 0; j++) {
      if (k === 1 && r() < 0.35) continue
      b.put(rbox(0.76, 0.3, 0.56, 0.14), sack, [-0.43 + j * 0.86 + (r() - 0.5) * 0.08, 1.3 + k * 0.28, -2.2 + i * 0.64], [(r() - 0.5) * 0.1, (r() - 0.5) * 0.25, (r() - 0.5) * 0.1])
    }
  } else if (cargo === 'tarp') {
    b.put(extrude([[-0.98, 0], [0.98, 0], [0.95, 0.7], [0.55, 1.12], [0, 1.22], [-0.55, 1.12], [-0.95, 0.7]], 2.72, 0.05), M(0x6a6448, { rough: 1, snow: 0.8, st: 0.68 }), [0, 1.14, -1.2])
  }
  b.put(cyl(0.05, 0.05, 0.9, 8), dark, [-0.4, 0.55, -2.4], [PI / 2, 0, 0])
  b.build(body)

  const wheels = []
  for (const [x, z, w] of [[-0.82, 1.9, 0.24], [0.82, 1.9, 0.24], [-0.84, -1.55, 0.42], [0.84, -1.55, 0.42]]) {
    const wb = new Batch()
    wb.put(torus(0.34, 0.115, 10, 24), rubber, [0, 0, 0], [0, PI / 2, 0])
    wb.put(cyl(0.3, 0.3, w, 18), rubber, [0, 0, 0], [0, 0, PI / 2])
    wb.put(cyl(0.23, 0.23, w + 0.03, 14), paint, [0, 0, 0], [0, 0, PI / 2])
    for (let i = 0; i < 3; i++) wb.put(box(w + 0.07, 0.4, 0.06), dark, [0, 0, 0], [(i * PI) / 3, 0, 0])
    wb.put(cyl(0.075, 0.075, w + 0.12, 10), dark, [0, 0, 0], [0, 0, PI / 2])
    const g = new THREE.Group()
    wb.build(g)
    g.position.set(x, 0.455, z)
    group.add(g)
    wheels.push(g)
  }

  if (lights) {
    for (const s of [-1, 1]) {
      const g = glow(0xffc87a, 1.5, 0.85)
      g.position.set(s * 0.68, 1.31, 2.7)
      body.add(g)
      const beam = createBeam({ len: 13, r: 1.7, color: 0xffd9a0, power: 0.2 })
      beam.position.set(s * 0.68, 1.31, 2.62)
      beam.rotation.x = PI / 2 + 0.075
      body.add(beam)
    }
    const q = pool(0xffc880, 6.5, 12, 0.55)
    q.position.set(0, 0.09, 9.2)
    group.add(q)
    const t = pool(0xff2a14, 3, 3, 0.35)
    t.position.set(0, 0.08, -3.3)
    group.add(t)
  }

  group.userData.drive = (t, dist) => {
    for (const w of wheels) w.rotation.x = dist / 0.455
    body.position.y = Math.sin(t * 9 + seed) * 0.012 + Math.sin(t * 3.7 + seed * 2) * 0.012
    body.rotation.z = Math.sin(t * 2.3 + seed) * 0.006
  }
  return group
}
