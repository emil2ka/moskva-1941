// Красная площадь, 7 ноября 1941: стена Кремля, Спасская башня, Мавзолей, Василий Блаженный и идущие колонны
import * as THREE from 'three'
import { M, Batch, box, rbox, cyl, sph, cone, extrude, lathe, terrain, glow } from '../engine/kit.js'
import { noise2, fbm, smooth, rng, mkCanvas, canvasTex, PI, TAU } from '../engine/util.js'
import { person } from '../models/people.js'
import { t34 } from '../models/war.js'
import { balloon } from '../models/city.js'
import { pines } from '../models/nature.js'
import { groundMat } from './common.js'

function brickTex() {
  const [c, g] = mkCanvas(512)
  const r = rng(1812)
  g.fillStyle = '#7d6258'
  g.fillRect(0, 0, 512, 512)
  const h = 16
  for (let row = 0; row < 32; row++) {
    for (let x = (row % 2) * -17; x < 512; x += 34) {
      const k = r()
      g.fillStyle = `rgb(${128 + k * 46},${46 + k * 22},${36 + k * 16})`
      g.fillRect(x + 1, row * h + 1, 32, h - 2)
    }
  }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(40,16,12,${r() * 0.2})` : `rgba(235,225,215,${r() * 0.12})`
    g.fillRect(r() * 512, r() * 512, 8 + r() * 60, 6 + r() * 40)
  }
  return canvasTex(c, { repeat: [1, 1] })
}

// кирпичный объём: рисунок не растягивается вместе с размерами
function brickBox(w, h, d) {
  const g = box(w, h, d)
  const uv = g.attributes.uv
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k
    uv.setXY(i, (uv.getX(i) * dims[f][0]) / 6, (uv.getY(i) * dims[f][1]) / 6)
  }
  return g
}

function dial() {
  const [c, g] = mkCanvas(256)
  g.fillStyle = '#14120f'
  g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill()
  g.strokeStyle = '#cfa851'
  g.lineWidth = 9
  g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.stroke()
  g.lineWidth = 3
  g.beginPath(); g.arc(128, 128, 84, 0, TAU); g.stroke()
  g.fillStyle = '#e4c06a'
  g.font = '700 25px "Golos Text", sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const N = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  N.forEach((n, i) => {
    const a = (i / 12) * TAU - PI / 2
    g.fillText(n, 128 + Math.cos(a) * 101, 128 + Math.sin(a) * 101)
  })
  const hand = (turn, len, w) => {
    const a = turn * TAU - PI / 2
    g.lineWidth = w
    g.lineCap = 'round'
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * len, 128 + Math.sin(a) * len); g.stroke()
  }
  // восемь утра — начало парада
  hand(8 / 12, 56, 10)
  hand(0, 88, 6)
  const t = canvasTex(c)
  return new THREE.Mesh(new THREE.CircleGeometry(2.7, 40), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16, roughness: 0.7 }))
}

function domeTex(a, b, kind) {
  const [c, g] = mkCanvas(256)
  g.fillStyle = a
  g.fillRect(0, 0, 256, 256)
  g.strokeStyle = g.fillStyle = b
  if (kind === 'ribs') for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 14, 256)
  else if (kind === 'swirl') {
    g.lineWidth = 17
    for (let x = -256; x < 512; x += 43) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 170, 0); g.stroke() }
  } else {
    g.lineWidth = 6
    for (let x = -256; x < 512; x += 32) {
      g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 256, 0); g.stroke()
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 256, 256); g.stroke()
    }
  }
  return canvasTex(c, { repeat: [1, 1] })
}

const ONION = [[0.001, 0], [0.62, 0], [0.9, 0.18], [1.12, 0.62], [1.06, 1.12], [0.76, 1.55], [0.38, 1.9], [0.13, 2.2], [0.05, 2.42], [0.001, 2.45]]

function swallowtail() {
  return extrude([[-0.62, 0], [0.62, 0], [0.62, 1.75], [0.34, 2.15], [0.2, 1.62], [0, 1.45], [-0.2, 1.62], [-0.34, 2.15], [-0.62, 1.75]], 0.85, 0.03)
}

export function buildSquare() {
  const group = new THREE.Group()
  const updates = []
  const r = rng(1941)
  const n = noise2(7), n2 = noise2(11)

  const brick = M(0xffffff, { map: brickTex(), rough: 0.95, snow: 0.7, st: 0.8 })
  const white = M(0xd9d3c6, { rough: 0.9, snow: 0.85, st: 0.6 })
  const roof = M(0x34524a, { rough: 0.62, metal: 0.25, snow: 0.5, st: 0.42 })
  const dark = M(0x1b1718, { rough: 0.5, metal: 0.2, snow: 0.8, st: 0.75 })
  const granite = M(0x66241f, { rough: 0.34, metal: 0.2, snow: 0.9, st: 0.8 })
  const gold = M(0xb08f4a, { rough: 0.4, metal: 0.85, snow: 0.45, st: 0.8 })
  const stone = M(0x8d8a86, { rough: 0.92, snow: 0.9, st: 0.7 })

  // брусчатка под снегом, колеи от колонн
  const color = (x, z, h, c) => {
    const k = fbm(n, x * 0.07, z * 0.07)
    const f = fbm(n2, x * 0.5, z * 0.5, 3)
    c.setRGB(0.6 + k * 0.2, 0.62 + k * 0.2, 0.66 + k * 0.2)
    const march = (1 - smooth(7.5, 10.5, Math.abs(z + 6))) * 0.75 + (1 - smooth(2.6, 4.2, Math.abs(z - 12))) * 0.9
    if (march > 0) {
      const cob = (Math.sin(x * 4.4 + (Math.floor(z * 1.7) % 2) * 1.6) * Math.sin(z * 5.3)) * 0.035
      c.lerp(new THREE.Color(0.08 + cob + f * 0.11, 0.082 + cob + f * 0.11, 0.092 + cob + f * 0.12), Math.min(0.94, march * (0.55 + f * 0.8)))
    }
  }
  group.add(terrain({ size: 360, seg: 360, center: [0, 0], height: () => 0, color, mat: groundMat(360, { bump: 0.45, rough: 0.82 }) }))

  const b = new Batch()

  /* ---------- стена и зубцы ---------- */
  b.put(brickBox(250, 11, 3.2), brick, [0, 5.5, -31])
  b.put(box(250, 0.5, 3.6), white, [0, 9.4, -31])
  const tooth = swallowtail()
  for (let x = -122; x <= 122; x += 2.05) b.put(tooth, brick, [x, 11, -29.9])

  /* ---------- башни стены ---------- */
  const tower = (x, z, w, h, tent) => {
    b.put(brickBox(w, h, w * 0.85), brick, [x, h / 2, z])
    b.put(box(w + 0.8, 0.7, w * 0.85 + 0.8), white, [x, h, z])
    b.put(brickBox(w * 0.72, h * 0.28, w * 0.62), brick, [x, h * 1.16, z])
    b.put(box(w * 0.8, 0.5, w * 0.7), white, [x, h * 1.31, z])
    b.put(cone(w * 0.55, tent, 4), roof, [x, h * 1.33 + tent / 2, z], [0, PI / 4, 0])
    b.rod([x, h * 1.33 + tent, z], [x, h * 1.33 + tent + 2.2, z], 0.14, gold)
    for (const sx of [-1, 1]) b.put(box(0.9, 2.2, 0.3), dark, [x + sx * w * 0.2, h * 0.62, z + w * 0.43])
  }
  tower(2, -36, 9, 17, 9)
  tower(50, -31, 10, 18, 12)
  tower(-86, -31, 8, 15, 8)

  /* ---------- Спасская башня ---------- */
  const SX = -40, SZ = -31
  b.put(brickBox(13, 23, 11), brick, [SX, 11.5, SZ])
  for (const y of [11, 23]) b.put(box(14, 0.8, 12), white, [SX, y, SZ])
  b.put(box(5, 8, 0.4), dark, [SX, 4, SZ + 5.6])
  b.put(cyl(2.5, 2.5, 0.4, 24, false), dark, [SX, 8, SZ + 5.6], [PI / 2, 0, 0])
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.put(box(1.3, 3.4, 1.3), white, [SX + sx * 5.9, 25, SZ + sz * 4.9])
    b.put(cone(0.9, 2.6, 8), roof, [SX + sx * 5.9, 28, SZ + sz * 4.9])
  }
  b.put(brickBox(10, 8.4, 9), brick, [SX, 27.4, SZ])
  b.put(box(10.9, 0.7, 9.9), white, [SX, 31.9, SZ])
  b.put(cyl(3.55, 3.7, 6, 8), white, [SX, 35.2, SZ], [0, PI / 8, 0])
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    b.put(box(1.15, 3.8, 0.35), dark, [SX + Math.sin(a) * 3.35, 35, SZ + Math.cos(a) * 3.35], [0, a, 0])
  }
  b.put(cyl(3.9, 3.9, 0.6, 8), white, [SX, 38.4, SZ], [0, PI / 8, 0])
  b.put(cyl(0.65, 3.55, 11.5, 8), roof, [SX, 44.4, SZ], [0, PI / 8, 0])
  b.put(cyl(0.42, 0.62, 1.8, 8), gold, [SX, 51, SZ])
  // рубиновая звезда: к параду с неё сняли маскировку
  const star = []
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + PI / 2
    const q = i % 2 ? 0.66 : 1.7
    star.push([Math.cos(a) * q, Math.sin(a) * q])
  }
  b.put(extrude(star, 0.5, 0.12), M(0xc4160c, { emissive: 0xe0200e, ei: 1.5, rough: 0.35 }), [SX, 53.2, SZ])
  const halo = glow(0xff4a30, 7, 0.4)
  halo.position.set(SX, 53.2, SZ + 0.6)
  group.add(halo)
  const clock = dial()
  clock.position.set(SX, 27.6, SZ + 4.56)
  group.add(clock)

  /* ---------- Мавзолей и гостевые трибуны ---------- */
  const MX = 4, MZ = -23
  b.put(box(25, 1.9, 10), granite, [MX, 0.95, MZ])
  b.put(box(25.4, 0.45, 10.4), dark, [MX, 2.1, MZ])
  b.put(box(19, 2, 8.4), granite, [MX, 3.3, MZ])
  b.put(box(19.4, 0.4, 8.8), dark, [MX, 4.45, MZ])
  b.put(box(14.5, 1.1, 7), granite, [MX, 5.15, MZ - 0.3])
  for (let x = -5; x <= 5; x += 1.42) b.put(box(0.55, 2.3, 0.55), dark, [MX + x, 7.9, MZ - 2.6])
  b.put(box(10.8, 0.65, 5.2), granite, [MX, 9.3, MZ - 1.5])
  b.put(box(8.6, 0.55, 4.2), dark, [MX, 9.9, MZ - 1.5])
  b.put(box(3.2, 2.6, 0.3), dark, [MX, 1.3, MZ + 5.05])
  b.put(box(7, 0.5, 0.25), gold, [MX, 3.35, MZ + 4.27])
  b.put(box(13, 0.85, 0.35), granite, [MX, 6.1, MZ + 3.25])
  for (let i = 0; i < 11; i++) person(b, { p: [MX - 5.2 + i * 1.04 + r() * 0.2, 5.15, MZ + 2.2], s: 1.08, coat: 'coatG', hat: i % 3 ? 'ushanka' : 'papakha', gun: null, bag: false, pose: i === 5 ? 'wave' : 'stand' })
  for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x = MX + side * 22.5
    b.put(box(17, 0.75, 1.5), stone, [x, 0.38 + k * 0.72, MZ + 3.4 - k * 1.5])
    for (let i = 0; i < 11; i++) if (r() < 0.62) person(b, { p: [x - 7.6 + i * 1.5 + r() * 0.5, 0.76 + k * 0.72, MZ + 3.4 - k * 1.5], coat: r() < 0.5 ? 'coat' : 'coatG', hat: r() < 0.3 ? 'scarf' : 'ushanka', scarf: 0x3c3a44, gun: null, bag: false, s: 0.96 })
  }

  /* ---------- Василий Блаженный ---------- */
  const VX = -69, VZ = -12
  b.put(brickBox(22, 5.5, 19), brick, [VX, 2.75, VZ])
  b.put(box(23, 0.6, 20), white, [VX, 5.6, VZ])
  b.put(cyl(3.9, 4.6, 14, 8), brick, [VX, 12.9, VZ])
  b.put(cyl(4.4, 4.4, 0.8, 8), white, [VX, 20, VZ])
  b.put(cyl(0.8, 4, 13, 8), M(0x8a4a38, { rough: 0.85, snow: 0.6, st: 0.35 }), [VX, 26.8, VZ])
  b.put(cyl(0.8, 0.8, 1.6, 8), white, [VX, 34, VZ])
  b.put(lathe(ONION, 20), gold, [VX, 34.8, VZ])
  b.rod([VX, 37.4, VZ], [VX, 39.2, VZ], 0.09, gold)
  const domes = [['#2f6a52', '#d8c26a', 'swirl'], ['#9a2f28', '#e6dccb', 'ribs'], ['#2c4f86', '#dcd6c8', 'swirl'], ['#34603a', '#a8382c', 'net'], ['#b98a34', '#35604a', 'net'], ['#8a2e30', '#2f6a52', 'swirl'], ['#2f6a52', '#e0d8c4', 'ribs'], ['#a23a2a', '#d8b24c', 'net']]
  domes.forEach(([a, c, kind], i) => {
    const an = (i / 8) * TAU + 0.2
    const big = i % 2 === 0
    const x = VX + Math.cos(an) * (big ? 8.8 : 7), z = VZ + Math.sin(an) * (big ? 8 : 6.4)
    const h = big ? 14 + r() * 3.5 : 10 + r() * 2
    const R = big ? 2.1 : 1.65
    b.put(cyl(R * 0.92, R, h, 8), i % 3 === 0 ? white : brick, [x, 5.6 + h / 2, z])
    b.put(cyl(R * 1.18, R * 1.18, 0.5, 8), white, [x, 5.6 + h, z])
    for (let k = 0; k < 8; k++) {
      const q = (k / 8) * TAU
      b.put(sph(R * 0.34, 10, 8, TAU, 0, PI / 2), white, [x + Math.cos(q) * R * 0.88, 5.8 + h, z + Math.sin(q) * R * 0.88])
    }
    b.put(cyl(R * 0.72, R * 0.72, 1.3, 12), white, [x, 6.8 + h, z])
    b.put(lathe(ONION, 24), M(0xffffff, { map: domeTex(a, c, kind), rough: 0.5, metal: 0.25, snow: 0.45, st: 0.78 }), [x, 7.4 + h, z], [0, 0, 0], [R * 1.15, R * 1.15, R * 1.15])
    b.rod([x, 7.4 + h + R * 2.75, z], [x, 7.4 + h + R * 2.75 + 1, z], 0.06, gold)
  })

  /* ---------- Исторический музей ---------- */
  const HX = 58, HZ = -10
  b.put(brickBox(18, 15, 30), brick, [HX, 7.5, HZ])
  for (const y of [5, 10, 15]) b.put(box(19, 0.6, 31), white, [HX, y, HZ])
  for (const dz of [-14, -5, 5, 14]) {
    b.put(brickBox(4.2, 6, 4.2), brick, [HX - 8, 18, HZ + dz])
    b.put(cone(3, 7, 4), white, [HX - 8, 24.5, HZ + dz], [0, PI / 4, 0])
  }
  b.put(extrude([[-9, 0], [0, 6], [9, 0]], 30.4, 0.1), M(0xb9bec8, { rough: 0.6, metal: 0.3, snow: 0.9, st: 0.3 }), [HX, 15.3, HZ])

  /* ---------- ели у стены, флагштоки, часовые на переднем плане ---------- */
  const firs = []
  for (let x = -112; x < 112; x += 3.6) if (Math.abs(x - MX) > 33 && Math.abs(x - SX) > 8) firs.push({ p: [x, 0, -27.4], r: [0, r() * 6, 0], s: 0.82 + r() * 0.2 })
  pines(group, firs, { color: 0x2c4440 })
  // оцепление спиной к камере и несколько командиров ближе
  for (let x = -58; x < 36; x += 2.9) {
    person(b, { p: [x + (r() - 0.5) * 0.2, 0, 19.6], ry: PI + (r() - 0.5) * 0.12, coat: 'coatG', hat: 'ushanka', pose: 'stand', snow: 0.85 })
  }
  for (const [x, z, pose] of [[2.5, 28, 'point'], [4.1, 28.6, 'stand'], [-15, 31, 'binoc'], [-16.7, 30.2, 'stand'], [19, 25, 'stand']]) {
    person(b, { p: [x, 0, z], ry: PI + (r() - 0.5) * 0.9, coat: 'coat', hat: 'ushanka', pose, gun: null, snow: 0.8 })
  }
  b.build(group)

  const flagPoles = [[-27, -17], [-20, -17.5], [28, -17.5], [35, -17], [-56, 6], [-40, 18]]
  flagPoles.forEach(([x, z], k) => {
    const pole = new THREE.Mesh(cyl(0.09, 0.13, 9.5, 8), M(0x3a2e24, { rough: 0.8 }))
    pole.position.set(x, 4.75, z)
    pole.castShadow = true
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.3, 18, 6), new THREE.MeshStandardMaterial({ color: 0xb3180f, emissive: 0x3a0503, roughness: 0.85, side: THREE.DoubleSide }))
    flag.position.set(x - 1.95, 8.25, z)
    flag.castShadow = true
    group.add(pole, flag)
    const base = flag.geometry.attributes.position.array.slice()
    updates.push(t => {
      const a = flag.geometry.attributes.position
      for (let i = 0; i < a.count; i++) {
        const u = 1.9 - base[i * 3]
        a.setZ(i, Math.sin(u * 2.1 - t * 5.2 + k * 2) * 0.12 * u)
        a.setY(i, base[i * 3 + 1] - u * u * 0.028)
      }
      a.needsUpdate = true
      flag.geometry.computeVertexNormals()
    })
  })

  /* ---------- колонны: два положения шага, тысячи деталей одним вызовом ---------- */
  const template = (pose, coat) => {
    const g = new THREE.Group()
    const tb = new Batch()
    person(tb, { pose, coat, hat: coat === 'coatW' ? 'ushanka' : 'helmet', gun: 'rifle', snow: 0.6 })
    tb.build(g)
    return g.children
  }
  const soldiers = []
  const SPAN = 150
  const block = (x0, z0, cols, rows, coat) => {
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) soldiers.push({ x: x0 + i * 1.25, z: z0 + j * 1.28, i, coat })
  }
  for (let k = 0; k < 8; k++) block(k * (SPAN / 8), -14, 9, 6, k === 3 || k === 6 ? 'coatW' : k % 2 ? 'coat' : 'coatG')
  for (let k = 0; k < 8; k++) block(k * (SPAN / 8) + 5, -4.6, 9, 5, k === 1 || k === 4 ? 'coatW' : k % 2 ? 'coatG' : 'coat')
  const crowds = ['coat', 'coatG', 'coatW'].map(coat => {
    const list = soldiers.filter(s => s.coat === coat)
    const poses = ['march', 'march2'].map(pose => template(pose, coat).map(m => {
      const inst = new THREE.InstancedMesh(m.geometry, m.material, list.length)
      inst.castShadow = true
      inst.receiveShadow = true
      inst.frustumCulled = false
      group.add(inst)
      return inst
    }))
    return { list, poses }
  })
  const dummy = new THREE.Object3D()
  const zero = new THREE.Matrix4().makeScale(0, 0, 0)
  updates.push(t => {
    for (const { list, poses } of crowds) {
      list.forEach((s, k) => {
        const x = ((((s.x - t * 1.45) % SPAN) + SPAN) % SPAN) - 92
        const step = t * 1.85 + s.i * 0.5
        const phase = Math.floor(step) % 2
        dummy.position.set(x, Math.abs(Math.sin(step * PI)) * 0.055, s.z)
        dummy.rotation.set(0, -PI / 2, 0)
        dummy.updateMatrix()
        for (let p = 0; p < 2; p++) for (const inst of poses[p]) inst.setMatrixAt(k, p === phase ? dummy.matrix : zero)
      })
      for (const pose of poses) for (const inst of pose) inst.instanceMatrix.needsUpdate = true
    }
  })

  /* ---------- танки ---------- */
  const tg = new THREE.Group()
  const tb = new Batch()
  t34(tb, { p: [0, 0, 0], ry: -PI / 2, white: false })
  tb.build(tg)
  const tanks = [0, 11, 22, 33, 72, 83, 94, 105, 130].map((off, i) => {
    const o = tg.clone()
    group.add(o)
    return { o, off, i }
  })
  updates.push(t => {
    for (const k of tanks) {
      const x = ((((k.off - t * 2.3) % SPAN) + SPAN) % SPAN) - 92
      k.o.position.set(x, 0.02 + Math.sin(t * 17 + k.i * 3) * 0.012, 12)
    }
  })

  /* ---------- аэростаты заграждения ---------- */
  ;[[-95, 62, -95], [-20, 78, -120], [38, 58, -90]].forEach((p, i) => {
    const o = balloon()
    o.position.set(...p)
    o.rotation.y = 0.5 + i * 0.2
    group.add(o)
    updates.push(t => (o.position.y = p[1] + Math.sin(t * 0.3 + i * 2) * 1.2))
  })
  // пар из выхлопных труб и дыхание строя читаются как лёгкая дымка у земли
  for (const [x, z, s] of [[-18, 6, 16], [20, 3, 14], [-52, -2, 18]]) {
    const g = glow(0xdfe6ee, s, 0.07, false)
    g.position.set(x, 1.6, z)
    group.add(g)
  }

  const lights = [
    { p: [MX, 12, -12], color: 0xdfe6f4, i: 60, d: 28 },
    { p: [SX, 30, -20], color: 0xdfe6f4, i: 120, d: 36 },
  ]
  return { group, lights, height: () => 0, update: t => updates.forEach(f => f(t)) }
}
