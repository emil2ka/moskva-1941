// Подмосковье: рубеж на Волоколамском шоссе, разъезд Дубосеково, лес комбата, деревня и контрнаступление
import * as THREE from 'three'
import { M, Batch, box, rbox, cyl, terrain, glow, pool } from '../engine/kit.js'
import { noise2, fbm, smooth, lerp, rng, TAU, PI, V } from '../engine/util.js'
import { createSmoke, createFire, createTracers, createRockets } from '../engine/fx.js'
import { pines, birches, rocks, tufts, scatter } from '../models/nature.js'
import { person } from '../models/people.js'
import { germanTank, t34, hedgehog, sandbags, atGun, maxim, barbedWire, katyusha, ammoCrate, shellCasing } from '../models/war.js'
import { track } from '../models/rail.js'
import { signpost, izba, fence, campfireLogs, lantern, dugout, emberLight } from '../models/props.js'
import { createTruck } from '../models/truck.js'
import { groundMat, dist, segDist } from './common.js'

export function buildFront() {
  const group = new THREE.Group()
  const n = noise2(31), n2 = noise2(77)
  const r = rng(101)
  const updates = []

  const craters = []
  for (let i = 0; i < 46; i++) craters.push([-62 + r() * 54, -76 + r() * 30, 0.9 + r() * 2.1])
  for (let i = 0; i < 18; i++) craters.push([-46 + r() * 30, -34 + r() * 68, 0.8 + r() * 1.6])

  const inTrench1 = (x, z) => Math.abs(z) > 5.4 && Math.abs(z) < 34
  const inTrench2 = z => z > -73.5 && z < -57.5
  const flat = (h, x, z, cx, cz, r0, r1) => lerp(h, 0, 1 - smooth(r0, r1, dist(x, z, cx, cz)))

  const height = (x, z) => {
    let h = (fbm(n, x * 0.022, z * 0.022) - 0.5) * 4.2 + (fbm(n2, x * 0.13, z * 0.13) - 0.5) * 0.38
    h = lerp(h, 0, 1 - smooth(4.2, 10, Math.abs(z)))
    h = lerp(h, 0, (1 - smooth(8, 18, Math.abs(x))) * (1 - smooth(36, 48, Math.abs(z))))
    h = flat(h, x, z, -4, -66, 16, 30)
    h = flat(h, x, z, 0, 76, 12, 20)
    h = flat(h, x, z, -72, 46, 22, 34)
    h = flat(h, x, z, 16, 26, 16, 30)
    h = lerp(h, 1.5, 1 - smooth(2.3, 6.2, Math.abs(z + 82)))
    if (inTrench1(x, z)) {
      const ends = smooth(5.4, 6.2, Math.abs(z)) * (1 - smooth(33, 34, Math.abs(z)))
      h -= 1.0 * (1 - smooth(0.85, 1.5, Math.abs(x))) * ends
      h += 0.2 * (1 - smooth(0.5, 1.2, Math.abs(x + 2.3))) * ends
    }
    if (inTrench2(z)) {
      h -= 0.95 * (1 - smooth(0.8, 1.4, Math.abs(x - 2.2)))
      h += 0.22 * (1 - smooth(0.4, 1.1, Math.abs(x + 0.1)))
    }
    for (const [cx, cz, cr] of craters) {
      const d = dist(x, z, cx, cz)
      if (d < cr * 1.5) h += -cr * 0.3 * (1 - smooth(0, cr, d)) + cr * 0.1 * Math.max(0, 1 - Math.abs(d - cr) / (cr * 0.45))
    }
    return h
  }

  const dirt = new THREE.Color(0.075, 0.052, 0.036)
  const slush = new THREE.Color(0.25, 0.25, 0.27)
  const rut = new THREE.Color(0.1, 0.09, 0.09)
  const soot = new THREE.Color(0.07, 0.058, 0.052)
  const color = (x, z, h, c) => {
    const k = fbm(n2, x * 0.07, z * 0.07)
    c.setRGB(0.58 + k * 0.24, 0.64 + k * 0.23, 0.76 + k * 0.2)
    if (Math.abs(z) < 5) {
      c.lerp(slush, 1 - smooth(3.4, 5, Math.abs(z) + (k - 0.5) * 1.8))
      const az = Math.abs(Math.abs(z) - 1.75) + (k - 0.5) * 0.4
      if (Math.abs(z) < 4) c.lerp(rut, (1 - smooth(0.2, 0.65, az)) * 0.85)
    }
    if (inTrench1(x, z) && Math.abs(x) < 1.55) c.lerp(dirt, 1 - smooth(0.95, 1.55, Math.abs(x) + (k - 0.5) * 0.7))
    if (inTrench2(z) && Math.abs(x - 2.2) < 1.5) c.lerp(dirt, 1 - smooth(0.9, 1.5, Math.abs(x - 2.2) + (k - 0.5) * 0.7))
    for (const [cx, cz, cr] of craters) {
      const d = dist(x, z, cx, cz) + (k - 0.5) * 2.2
      if (d < cr * 1.3) c.lerp(soot, (1 - smooth(cr * 0.3, cr * 1.3, d)) * 0.9)
    }
  }
  group.add(terrain({ size: 440, seg: 380, center: [-20, 0], height, color, mat: groundMat(440, { bump: 0.7 }) }))

  const b = new Batch()
  const stand = (x, z, o) => person(b, { p: [x, height(x, z), z], ...o })
  const W = -PI / 2 // лицом на запад

  /* ===== рубеж 316-й дивизии ===== */
  for (const [z0, z1] of [[6.4, 33], [-33, -6.4]]) {
    const path = []
    for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 12) path.push([-1.65, height(-1.65, z) - 0.04, z])
    sandbags(b, path, { rows: 2, seed: z0 | 0 })
    for (let z = z0 + 0.6; z < z1; z += 1.9 + r()) {
      stand(0.12 + r() * 0.2, z, { ry: W + (r() - 0.5) * 0.35, pose: 'aim', hat: r() < 0.55 ? 'ushanka' : 'helmet', coat: r() < 0.3 ? 'coatW' : 'coat' })
    }
    for (let z = z0; z < z1; z += 2.4) for (const x of [-1.12, 1.12]) b.put(cyl(0.07, 0.08, 1.15, 6), M(0x4a3322, { rough: 1 }), [x, -0.55, z])
    for (const x of [-1.18, 1.18]) for (const y of [-0.72, -0.38]) b.put(box(0.07, 0.26, Math.abs(z1 - z0)), M(0x573d28, { rough: 1 }), [x, y, (z0 + z1) / 2])
  }
  atGun(b, [3.2, height(3.2, -10.5), -10.5], W + 0.08)
  atGun(b, [3.4, height(3.4, 13), 13], W - 0.1)
  stand(4.4, -11.9, { ry: W, pose: 'kneel', hat: 'helmet', gun: null })
  stand(4.5, -9.2, { ry: W - 0.3, pose: 'kneel', hat: 'helmet', gun: null })
  maxim(b, [-0.2, 0.12, 20], W)
  for (const [x, z] of [[4.4, -13.4], [4.9, -12.9], [4.6, 15], [3.6, 5.8], [4.3, 5.9]]) ammoCrate(b, [x, height(x, z), z], r() * 3)
  for (let z = -34; z <= 34; z += 4.1) {
    const x = -10.5 - r() * 2.5 - (Math.abs(z) < 5 ? 1 : 0)
    hedgehog(b, [x, height(x, z) - 0.1, z + r()], r() * 3, 0.95 + r() * 0.15)
    if (Math.abs(z) > 7) hedgehog(b, [x - 3.4, height(x - 3.4, z + 2) - 0.1, z + 2], r() * 3, 0.9)
  }
  for (const z of [-2.4, 0.4, 3]) hedgehog(b, [-15.4 + r(), -0.05, z], r() * 3)
  barbedWire(b, [-19, -36], [-19, -6.5], height, 3)
  barbedWire(b, [-19, 6.5], [-19, 36], height, 8)
  signpost(b, [7.4, height(7.4, 6.4), 6.4], group, ['МОСКВА  →', '←  ВОЛОКОЛАМСК'], PI / 4)
  // Панфилов с командирами
  stand(6.2, -5.7, { ry: W + 0.12, pose: 'binoc', hat: 'papakha', coat: 'coatG', gun: null })
  stand(7.4, -6.9, { ry: W + 0.45, pose: 'stand', hat: 'ushanka', gun: null })
  stand(7.7, -4.9, { ry: W - 0.5, pose: 'point', hat: 'ushanka', gun: null })
  lantern(b, [2.1, height(2.1, -7.4), -7.4], group)
  for (const z of [-22, 25]) lantern(b, [0.9, -0.55, z], group)

  /* ===== разъезд Дубосеково ===== */
  track(b, -190, 130, -82, 1.5, { snow: 0.85 })
  izba(b, [9, height(9, -92.5), -92.5], 0.1, { s: 0.85 })
  signpost(b, [-3.4, height(-3.4, -76.4), -76.4], group, ['ДУБОСЕКОВО'], 0.75)
  b.put(cyl(0.11, 0.15, 6.4, 10), M(0x3a3d42, { rough: 0.5, metal: 0.6, snow: 0.5, st: 0.8 }), [-14, 4.6, -78.2])
  b.put(box(0.16, 0.34, 1.8), M(0xa02a1e, { rough: 0.6 }), [-14, 7.4, -77.4], [-0.5, 0, 0])
  b.put(box(0.2, 0.2, 0.2), M(0xff3a20, { emissive: 0xff2a10, ei: 4 }), [-14, 7.9, -78.2])
  for (let x = -150; x < 100; x += 16) {
    const y = height(x, -88)
    b.put(cyl(0.1, 0.14, 7, 7), M(0x4a3626, { rough: 1, snow: 0.6, st: 0.8 }), [x, y + 3.5, -88])
    b.put(box(0.1, 0.1, 1.4), M(0x3a2a1e), [x, y + 6.6, -88])
    for (const dz of [-0.6, 0.6]) b.rod([x, y + 6.65, -88 + dz], [x + 16, height(x + 16, -88) + 6.65, -88 + dz], 0.012, M(0x1c1e22), 3)
  }
  const path2 = []
  for (let z = -72.6; z <= -58.3; z += 1.43) path2.push([0.62, height(0.62, z) - 0.05, z])
  sandbags(b, path2, { rows: 2, seed: 41 })
  for (let z = -71.8; z < -58.5; z += 1.75) stand(2.25 + r() * 0.2, z, { ry: W + (r() - 0.5) * 0.4, pose: 'aim', hat: r() < 0.6 ? 'ushanka' : 'helmet', coat: r() < 0.35 ? 'coatW' : 'coat' })
  // расчёты противотанковых ружей и гранатомётчик
  for (const [x, z, a] of [[-2.6, -63.5, -0.05], [-3.4, -70.5, 0.15]]) {
    stand(x, z, { ry: W + a, pose: 'prone', hat: 'ushanka', coat: 'coatW', gun: null, bag: false })
    const y = height(x - 1.2, z) + 0.34
    b.rod([x - 0.2, y, z + 0.14], [x - 2.5, y + 0.1, z + 0.14], 0.035, M(0x181a1d, { rough: 0.4, metal: 0.7 }), 6)
    stand(x + 0.3, z + 1.1, { ry: W + a, pose: 'prone', hat: 'helmet', coat: 'coat', bag: false })
  }
  stand(-5.2, -66.8, { ry: W + 0.1, pose: 'wave', hat: 'ushanka', coat: 'coat', gun: null })
  stand(4.6, -60.5, { ry: W - 0.2, pose: 'run', hat: 'ushanka' })
  for (let i = 0; i < 26; i++) shellCasing(b, [1.4 + r() * 2, height(2, -64) + 0.04, -71 + r() * 12], r() * 6)

  const tanks = [
    [-17.5, -59.5, 1.82, false], [-26, -72, 1.35, true], [-33, -50.5, 1.95, false], [-42, -65.5, 1.62, true],
    [-52, -47, 1.9, false], [-57, -74, 1.45, false], [-72, -58, 1.65, false],
  ]
  tanks.forEach(([x, z, ry, wreck], i) => {
    germanTank(b, { p: [x, height(x, z) - 0.06, z], ry, wreck, turret: wreck ? 0.75 - i * 0.4 : (r() - 0.5) * 0.4, tilt: wreck ? 0.045 : 0 })
    if (wreck) {
      const y = height(x, z)
      const f = createFire({ s: 1.7, n: 90 })
      f.position.set(x - 0.5, y + 1.75, z + 0.1)
      const s = createSmoke({ s: 1.3, n: 55, color: 0x141214, opacity: 0.72, rise: 17, drift: [6, 2.4] })
      s.position.set(x - 0.6, y + 2.4, z)
      group.add(f, s)
      updates.push(f.userData.update)
    } else {
      const g = glow(0xe8f0ff, 0.5, 0.7)
      g.position.set(x + Math.sin(ry) * 2.2 + 0.4, height(x, z) + 1.2, z + Math.cos(ry) * 2.2 + 0.75)
      group.add(g)
    }
  })
  const flashes = tanks.filter(t => !t[3]).slice(0, 4).map(([x, z, ry], i) => {
    const g = glow(0xffc070, 6, 0)
    g.position.set(x + Math.sin(ry) * 4.1, height(x, z) + 1.95, z + Math.cos(ry) * 4.1)
    group.add(g)
    return { g, off: i * 1.27 }
  })
  const flashLight = { p: [-13, 2.4, -60.6], color: 0xffb060, i: 0, d: 18 }
  updates.push(t => {
    flashes.forEach((f, i) => {
      const s = (t + f.off) % 4.6
      const k = s < 0.3 ? Math.pow(1 - s / 0.3, 2) : 0
      f.g.material.opacity = k
      if (i === 0) flashLight.i = k * 220
    })
  })
  const tr1 = createTracers({ from: [-1, 0.7, -65], to: [-34, 1.3, -62], n: 12, color: 0xffa040, spread: [2, 0.8, 16], seed: 5 })
  const tr2 = createTracers({ from: [-31, 1.6, -57], to: [7, 1.2, -68], n: 7, color: 0x9ae07a, spread: [8, 1, 18], seed: 9 })
  group.add(tr1, tr2)
  updates.push(tr1.userData.update, tr2.userData.update)

  /* ===== лес комбата ===== */
  dugout(b, [-5.4, height(-5.4, 71), 71], 0.75, group)
  campfireLogs(b, [1.8, 0, 78])
  const camp = createFire({ s: 0.8, n: 55 })
  camp.position.set(1.8, 0.16, 78)
  const camps = createSmoke({ s: 0.35, n: 22, color: 0x55505a, opacity: 0.3, rise: 11, drift: [2, 0.5] })
  camps.position.set(1.8, 1.4, 78)
  group.add(camp, camps)
  updates.push(camp.userData.update)
  const cp = pool(0xff8a30, 8, 8, 0.16)
  cp.position.set(1.8, 0.06, 78)
  group.add(cp)
  for (const [a, pose, hat] of [[0.2, 'kneel', 'ushanka'], [2.35, 'kneel', 'ushanka'], [3.5, 'stand', 'helmet'], [4.5, 'kneel', 'ushanka'], [5.35, 'stand', 'ushanka']]) {
    const x = 1.8 + Math.sin(a) * 1.9, z = 78 + Math.cos(a) * 1.9
    stand(x, z, { ry: a + PI, pose, hat, gun: pose === 'stand' ? 'rifle' : null, bag: pose === 'stand' })
  }
  // комбат у карты
  stand(5.1, 73.6, { ry: 0.75, pose: 'point', hat: 'ushanka', coat: 'coatG', gun: null, bag: false, s: 1.04 })
  stand(6.9, 74.1, { ry: -0.9, pose: 'binoc', hat: 'ushanka', gun: null })
  ammoCrate(b, [6.15, 0, 74.9], 0.7)
  ammoCrate(b, [6.15, 0.39, 74.9], 0.82)
  b.put(box(0.82, 0.012, 0.58), M(0xd8c9a0, { rough: 1, emissive: 0x2a1c0a }), [6.12, 0.79, 74.9], [0, 0.82, 0])
  lantern(b, [6.45, 0.79, 74.66], group)
  lantern(b, [-2.9, 0, 73.9], group)
  for (let i = 0; i < 11; i++) {
    const x = -2.5 - i * 1.55 - r() * 0.5, z = 80.5 + i * 0.42 + (i % 2) * 0.9
    stand(x, z, { ry: 1.82 + (r() - 0.5) * 0.2, pose: 'march', hat: r() < 0.7 ? 'ushanka' : 'helmet', coat: r() < 0.4 ? 'coatW' : 'coat' })
  }
  for (const [x, z] of [[-1, 70.8], [3.8, 70.2], [9, 79]]) ammoCrate(b, [x, 0, z], r() * 3)
  maxim(b, [8.3, 0, 71], 2.3)

  /* ===== деревня ===== */
  izba(b, [-86, height(-86, 38), 38], 0.85, {})
  izba(b, [-74.5, height(-74.5, 31), 31], 0.4, { burnt: true })
  izba(b, [-92, height(-92, 56), 56], 1.25, { lit: false })
  izba(b, [-61, height(-61, 27.5), 27.5], 0.05, { lit: true, s: 0.92 })
  izba(b, [-84, height(-84, 70), 70], 2.2, { s: 0.9 })
  fence(b, [-82, 43], [-72, 38.5], height, 3)
  fence(b, [-68, 36], [-56, 33], height, 6)
  fence(b, [-83, 62], [-88, 49], height, 9)
  const vf = createFire({ s: 2.9, n: 150 })
  vf.position.set(-74.8, height(-74.5, 31) + 3.1, 31.4)
  const vf2 = createFire({ s: 1.3, n: 70 })
  vf2.position.set(-72.8, height(-74.5, 31) + 1.1, 33.5)
  const vs = createSmoke({ s: 1.7, n: 60, color: 0x1a1517, opacity: 0.68, rise: 17, drift: [5, 1.5] })
  vs.position.set(-74.8, 5.4, 31)
  group.add(vf, vf2, vs)
  updates.push(vf.userData.update, vf2.userData.update)
  b.put(cyl(0.75, 0.75, 0.8, 12), M(0x54402c, { rough: 1, snow: 0.7, st: 0.7 }), [-79, 0.4, 47])
  for (const s of [-0.7, 0.7]) b.put(box(0.13, 2.1, 0.13), M(0x4a3524, { rough: 1 }), [-79 + s, 1.05, 47])
  b.put(box(2, 0.16, 1.1), M(0x4a3a30, { rough: 1, snow: 1, st: 0.4 }), [-79, 2.2, 47])
  // Тохтаров в атаке, Габдуллин ведёт группу
  stand(-62.4, 48.6, { ry: W - 0.45, pose: 'run', hat: 'ushanka', coat: 'coat', s: 1.04 })
  stand(-69.3, 54, { ry: W - 0.7, pose: 'point', hat: 'ushanka', coat: 'coat', s: 1.04, gun: null })
  for (let i = 0; i < 13; i++) {
    const x = -64 - r() * 15, z = 37 + r() * 22
    if (dist(x, z, -69.3, 54) < 2 || dist(x, z, -62.4, 48.6) < 2.5) continue
    stand(x, z, { ry: W - 0.5 + (r() - 0.5) * 0.4, pose: r() < 0.7 ? 'run' : 'kneel', hat: r() < 0.6 ? 'ushanka' : 'helmet', coat: r() < 0.75 ? 'coatW' : 'coat' })
  }
  const tr3 = createTracers({ from: [-66, 1.2, 52], to: [-92, 2, 34], n: 8, color: 0xffa040, spread: [4, 1, 12], seed: 15 })
  group.add(tr3)
  updates.push(tr3.userData.update)

  /* ===== контрнаступление ===== */
  katyusha(b, [19, height(19, 22.5), 22.5], W)
  katyusha(b, [24, height(24, 33), 33], W - 0.12)
  katyusha(b, [26, height(26, 13.5), 13.5], W + 0.1)
  t34(b, { p: [-1, height(-1, 36.5), 36.5], ry: W - 0.1, white: false })
  t34(b, { p: [-15, height(-15, 24), 24], ry: W + 0.08, white: true, turret: 0.2 })
  t34(b, { p: [-31, height(-31, 40), 40], ry: W - 0.2, white: true, turret: -0.15 })
  t34(b, { p: [-24, height(-24, -2), -1.6], ry: W, white: false })
  for (let i = 0; i < 30; i++) {
    const x = -34 + r() * 42, z = 11 + r() * 32
    if (dist(x, z, -1, 36.5) < 4.5 || dist(x, z, -15, 24) < 4.5) continue
    stand(x, z, { ry: W + (r() - 0.5) * 0.5, pose: 'run', hat: r() < 0.6 ? 'ushanka' : 'helmet', coat: r() < 0.55 ? 'coatW' : 'coat' })
  }
  // знаменосец
  const flagX = 6.5, flagZ = 33.5, fy = height(flagX, flagZ)
  stand(flagX, flagZ, { ry: W, pose: 'run', hat: 'ushanka', gun: null })
  b.rod([flagX - 0.15, fy + 0.7, flagZ + 0.1], [flagX + 0.35, fy + 3.9, flagZ + 0.1], 0.03, M(0x4a3322))
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.05, 18, 6), new THREE.MeshStandardMaterial({ color: 0xc01c14, side: THREE.DoubleSide, roughness: 0.85, emissive: 0x3a0502 }))
  flag.position.set(flagX + 1.2, fy + 3.35, flagZ + 0.1)
  group.add(flag)
  const fb = flag.geometry.attributes.position.array.slice()
  updates.push(t => {
    const p = flag.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = fb[i * 3] + 0.85
      p.setZ(i, Math.sin(x * 3.6 - t * 7) * 0.16 * x)
    }
    p.needsUpdate = true
    flag.geometry.computeVertexNormals()
  })
  b.build(group)

  const rk = [
    createRockets({ from: [17, 3.7, 22.5], dir: [-1, 0, -0.04], seed: 11 }),
    createRockets({ from: [22, 3.8, 33], dir: [-1, 0, 0.1], seed: 23, period: 4.9, high: 41 }),
    createRockets({ from: [24, 3.7, 13.5], dir: [-1, 0, -0.18], seed: 37, period: 5.6, high: 28 }),
  ]
  rk.forEach(o => {
    group.add(o)
    updates.push(o.userData.update)
  })
  const launch = [[17.2, 3.9, 22.5], [22.2, 4, 33]].map(p => {
    const g = glow(0xffa850, 7, 0.4)
    g.position.set(...p)
    group.add(g)
    const s = createSmoke({ s: 0.8, n: 40, color: 0x9a8c92, opacity: 0.45, rise: 6, drift: [8, 1] })
    s.position.set(p[0] + 4, 1.2, p[2])
    group.add(s)
    return g
  })
  const launchLight = { p: [18, 5, 26], color: 0xff9440, i: 90, d: 32 }
  updates.push(t => {
    launch.forEach((g, i) => (g.material.opacity = 0.35 + Math.abs(Math.sin(t * 13 + i * 2)) * 0.4))
    launchLight.i = 80 + Math.sin(t * 23) * 25 + Math.sin(t * 7.3) * 20
  })

  // полуторка подвозит снаряды
  const truck = createTruck({ cargo: 'tarp', lights: false, seed: 4 })
  truck.position.set(31, 0, -1.9)
  truck.rotation.y = W
  group.add(truck)

  /* дальние пожары на западе */
  for (const [x, z, s] of [[-108, -22, 3.4], [-128, 20, 4.2], [-100, -112, 3], [-155, -62, 4.6]]) {
    const sm = createSmoke({ s, n: 45, color: 0x1e181c, opacity: 0.55, rise: 15, drift: [3, 1] })
    sm.position.set(x, height(x, z) + 1, z)
    const f = createFire({ s: s * 0.8, n: 50 })
    f.position.copy(sm.position)
    group.add(sm, f)
    updates.push(f.userData.update)
  }

  /* ===== леса ===== */
  const cams = [[16, 15, -4, -6], [13, -55, -14, -67], [13, 89, 0, 75], [-50, 66, -70, 48], [37, 45, -2, 21]]
  const keep = (x, z) => {
    if (Math.abs(z) < 11.5) return false
    if (Math.abs(x) < 17 && Math.abs(z) < 43) return false
    if (x > -78 && x < 30 && z < -42 && z > -97) return false
    if (Math.abs(z + 85) < 9) return false
    if (dist(x, z, 0, 76) < 12.5) return false
    if (dist(x, z, -73, 45) < 26) return false
    if (x > -50 && x < 42 && z > 6 && z < 48) return false
    for (const [ax, az, bx, bz] of cams) if (segDist(x, z, ax, az, bx, bz) < 6.5) return false
    return true
  }
  const woods = [
    ...scatter({ n: 360, x: [-200, 130], z: [-175, -96], keep, height, seed: 2 }),
    ...scatter({ n: 260, x: [-200, 110], z: [48, 150], keep, height, seed: 3 }),
    ...scatter({ n: 200, x: [-210, -90], z: [-90, 50], keep, height, seed: 4 }),
    ...scatter({ n: 70, x: [18, 120], z: [-70, -12], keep, height, seed: 5 }),
    ...scatter({ n: 50, x: [46, 130], z: [10, 55], keep, height, seed: 6 }),
    ...scatter({ n: 90, x: [-30, 24], z: [55, 100], keep, height, seed: 7, s: [0.75, 1.2] }),
    ...scatter({ n: 50, x: [-58, -20], z: [-40, -13], keep, height, seed: 8, s: [0.7, 1] }),
  ]
  pines(group, woods)
  const bk = [
    ...scatter({ n: 70, x: [10, 60], z: [-42, -11.5], keep, height, seed: 12 }),
    ...scatter({ n: 55, x: [-26, 22], z: [58, 96], keep, height, seed: 13 }),
    ...scatter({ n: 40, x: [-105, -50], z: [12, 80], keep, height, seed: 14 }),
    ...scatter({ n: 50, x: [-40, 40], z: [-112, -92], keep, height, seed: 15 }),
    ...scatter({ n: 30, x: [-80, -22], z: [11.5, 34], keep, height, seed: 18 }),
  ]
  birches(group, bk)
  tufts(group, scatter({ n: 600, x: [-60, 30], z: [-78, 78], keep: (x, z) => Math.abs(z) > 5 && Math.abs(x) > 3, height, seed: 21, s: [0.45, 0.85] }), 0x77684a)
  rocks(group, scatter({ n: 240, x: [-60, 30], z: [-76, 40], keep: (x, z) => Math.abs(x) > 3, height, seed: 22, s: [0.08, 0.34] }), { color: 0x453a32 })

  const lights = [
    { p: [2.1, 0.9, -7.4], color: 0xffa04a, i: 12, d: 10, flicker: 0.1 },
    { p: [0.9, 0.2, -22], color: 0xffa04a, i: 8, d: 8, flicker: 0.1 },
    { p: [-26.4, 3.8, -72], color: 0xff7a26, i: 190, d: 28, flicker: 0.28 },
    { p: [-42.4, 3.8, -65.5], color: 0xff7a26, i: 190, d: 28, flicker: 0.3 },
    flashLight,
    { p: [1.8, 1.25, 78], color: 0xff8630, i: 26, d: 18, flicker: 0.22 },
    { p: [-4.2, 1.2, 73.2], color: 0xff9c48, i: 16, d: 9, flicker: 0.08 },
    { p: [6.4, 1.5, 74.7], color: 0xffb060, i: 7, d: 6, flicker: 0.08 },
    { p: [-73.6, 4.6, 34], color: 0xff6c1e, i: 180, d: 40, flicker: 0.24 },
    { p: [-84, 1.8, 41], color: 0xffa050, i: 24, d: 12 },
    launchLight,
    { p: [23, 5, 36], color: 0xff9440, i: 60, d: 24, flicker: 0.4 },
  ]

  return {
    group, lights, height,
    update(t, dt, id) {
      updates.forEach(f => f(t))
      // залпы «катюш» видны только в главе контрнаступления
      for (const o of rk) o.visible = id === 'counter'
    },
  }
}
