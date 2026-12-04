import * as THREE from 'three'
import './style.css'
import { createRenderer } from './engine/render.js'
import { createAtmosphere, PRESETS, clonePreset, mixPreset } from './engine/sky.js'
import { createSnow, tickFx, PX } from './engine/fx.js'
import { ease, clamp } from './engine/util.js'
import { buildAlmaty } from './sets/almaty.js'
import { buildFront } from './sets/front.js'
import { buildMap } from './sets/map.js'
import { buildSquare } from './sets/square.js'
import { CHAPTERS } from './content.js'
import { createUI } from './ui.js'
import { createAudio } from './audio.js'

const canvas = document.getElementById('gl')
const audio = createAudio()
let R, A, snow
const sets = {}
let active = null
let index = 0
let started = false
let busy = false
let queued = null
let focused = false
let introDone = true
let since = 0

const V = (a = [0, 0, 0]) => new THREE.Vector3(...a)
const mkCam = c => ({ p: V(c.p), t: V(c.t), fov: c.fov })
const cam = { from: null, to: null, k: 1, dur: 1, cur: mkCam(CHAPTERS[0].cam) }
const sky = { from: null, to: null, k: 1, dur: 1, cur: clonePreset(PRESETS.almaty) }
const orbit = { yaw: 0, pitch: 0, zoom: 1, tyaw: 0, tpitch: 0, tzoom: 1, mx: 0, my: 0, smx: 0, smy: 0 }

function flyTo(to, dur, arc = true) {
  cam.from = { p: cam.cur.p.clone(), t: cam.cur.t.clone(), fov: cam.cur.fov }
  cam.to = to
  cam.k = 0
  cam.dur = dur
  cam.arc = arc
}
function skyTo(name, dur) {
  sky.from = clonePreset(sky.cur)
  sky.to = PRESETS[name]
  sky.k = 0
  sky.dur = dur
}

/* ---------- пул точечных источников: число постоянно, чтобы шейдеры не пересобирались ---------- */
const POOL = []
function assignLights(set, target) {
  const t = V(target)
  const d = def => Math.hypot(def.p[0] - t.x, def.p[1] - t.y, def.p[2] - t.z) - def.d * 0.6
  const list = [...set.lights].sort((a, b) => d(a) - d(b))
  POOL.forEach((slot, i) => {
    const def = list[i] || null
    if (slot.def !== def) {
      slot.def = def
      slot.fade = 0
    }
  })
}
function updateLights(t, dt) {
  POOL.forEach((s, i) => {
    const def = s.def
    if (!def) { s.light.intensity = 0; return }
    s.fade = Math.min(1, s.fade + dt * 1.4)
    const f = def.flicker ? 1 + def.flicker * (Math.sin(t * 11.3 + i * 4) * 0.5 + Math.sin(t * 23.7 + i * 9) * 0.3 + Math.sin(t * 5.1 + i) * 0.4) : 1
    s.light.position.set(...def.p)
    s.light.color.set(def.color)
    s.light.intensity = def.i * f * s.fade
    s.light.distance = def.d
  })
}

/* ---------- главы ---------- */
function apply(i, jump) {
  index = i
  const ch = CHAPTERS[i]
  const first = ch.intro || ch
  active = sets[ch.set]
  for (const [name, s] of Object.entries(sets)) s.group.visible = name === ch.set
  since = 0
  focused = false
  introDone = !ch.intro
  orbit.tyaw = orbit.tpitch = 0
  orbit.tzoom = 1
  const to = mkCam(first.cam)
  if (jump) {
    const from = mkCam(first.cam)
    from.p.sub(from.t).multiplyScalar(1.2).applyAxisAngle(V([0, 1, 0]), 0.12).add(from.t)
    from.p.y += to.p.distanceTo(to.t) * 0.06
    cam.cur = from
    orbit.yaw = orbit.pitch = 0
    orbit.zoom = 1
    flyTo(to, 3.4, false)
    mixPreset(sky.cur, PRESETS[first.preset], PRESETS[first.preset], 1)
    sky.k = 1
  } else {
    flyTo(to, 2.5)
    skyTo(first.preset, 2.5)
  }
  assignLights(active, first.cam.t)
  A.setShadowSize(ch.intro ? 130 : ch.shadow)
  if (started) ui.show(i)
  audio.setScene(ch.sound)
  if (started) history.replaceState(null, '', '#' + (i + 1))
}

function go(i) {
  i = clamp(i, 0, CHAPTERS.length - 1)
  if (busy) { queued = i; return }
  if (!started) start()
  if (i === index) return
  const ch = CHAPTERS[i]
  const inter = ch.interstitial && i > index ? ch.interstitial : null
  const jump = ch.set !== CHAPTERS[index].set || inter || CHAPTERS[index].intro || ch.intro || cam.cur.t.distanceTo(V(ch.cam.t)) > 110
  ui.closeCard(true)
  if (!jump) { apply(i, false); return }
  busy = true
  ui.wipe(true, inter)
  setTimeout(() => {
    apply(i, true)
    setTimeout(() => {
      ui.wipe(false)
      busy = false
      if (queued !== null) {
        const q = queued
        queued = null
        go(q)
      }
    }, inter ? 2100 : 180)
  }, 620)
}
const step = d => go((queued ?? index) + d)

function focus(p) {
  focused = true
  const ch = CHAPTERS[index]
  const base = mkCam(ch.cam)
  const t = V(p)
  const far = base.p.y > 40
  const pos = base.p.clone().sub(t).multiplyScalar(far ? 0.62 : 0.56).add(t)
  pos.y = Math.max(pos.y, t.y + 1.1)
  t.y -= far ? 0 : 0.3
  orbit.tyaw = orbit.tpitch = 0
  orbit.tzoom = 1
  flyTo({ p: pos, t, fov: base.fov }, 1.5, false)
}
function unfocus() {
  focused = false
  flyTo(mkCam(CHAPTERS[index].cam), 1.4, false)
}

const ui = createUI({ go, step, focus, unfocus })

function start() {
  if (started) return
  started = true
  ui.started()
  ui.show(index)
}

/* ---------- кадр ---------- */
const clock = { last: 0, t: 0, frame: 0, acc: 0, n: 0 }
const sph = new THREE.Spherical()
const off = new THREE.Vector3()
const view = { x: 0, y: 0 }

function frame(now) {
  requestAnimationFrame(frame)
  tick(now)
}

function tick(now) {
  const raw = Math.max(0, (now - clock.last) / 1000) || 0.016
  clock.last = now
  const dt = Math.min(0.05, raw)
  clock.t += dt
  clock.frame++
  since += Math.min(0.1, raw)
  const t = clock.t
  const ch = CHAPTERS[index]

  if (!introDone && since > ch.intro.hold && !busy) {
    introDone = true
    flyTo(mkCam(ch.cam), 4.4, false)
    skyTo(ch.preset, 3.6)
    assignLights(active, ch.cam.t)
    A.setShadowSize(ch.shadow)
  }

  if (cam.k < 1) {
    cam.k = Math.min(1, cam.k + dt / cam.dur)
    const e = ease(cam.k)
    cam.cur.p.lerpVectors(cam.from.p, cam.to.p, e)
    cam.cur.t.lerpVectors(cam.from.t, cam.to.t, e)
    cam.cur.fov = cam.from.fov + (cam.to.fov - cam.from.fov) * e
    if (cam.arc) cam.cur.p.y += Math.sin(Math.PI * e) * Math.min(12, cam.from.p.distanceTo(cam.to.p) * 0.12)
  }
  if (sky.k < 1) {
    sky.k = Math.min(1, sky.k + dt / sky.dur)
    mixPreset(sky.cur, sky.from, sky.to, ease(sky.k))
  }

  const damp = 1 - Math.exp(-dt * 5)
  orbit.yaw += (orbit.tyaw - orbit.yaw) * damp
  orbit.pitch += (orbit.tpitch - orbit.pitch) * damp
  orbit.zoom += (orbit.tzoom - orbit.zoom) * damp
  orbit.smx += (orbit.mx - orbit.smx) * (1 - Math.exp(-dt * 2.2))
  orbit.smy += (orbit.my - orbit.smy) * (1 - Math.exp(-dt * 2.2))

  const W = window.innerWidth, H = window.innerHeight, aspect = W / H
  const camera = R.camera
  off.copy(cam.cur.p).sub(cam.cur.t)
  sph.setFromVector3(off)
  sph.theta += orbit.yaw - orbit.smx * 0.035 + Math.sin(t * 0.11) * 0.014 + (started ? 0 : Math.sin(t * 0.07) * 0.05)
  sph.phi = clamp(sph.phi + orbit.pitch + orbit.smy * 0.016 + Math.sin(t * 0.17) * 0.004, 0.18, 1.66)
  sph.radius *= orbit.zoom * (1 - Math.min(0.045, since * 0.0022))
  camera.position.setFromSpherical(sph).add(cam.cur.t)
  const floor = Math.max(active.height ? active.height(camera.position.x, camera.position.z) : 0, 0) + 0.55
  if (camera.position.y < floor) camera.position.y = floor
  camera.lookAt(cam.cur.t)

  const k = aspect < 1 ? Math.min(1.72, 0.85 / aspect + 0.1) : aspect < 1.45 ? 1.14 : 1
  const fov = (2 * Math.atan(Math.tan((cam.cur.fov * Math.PI) / 360) * k) * 180) / Math.PI
  const wantX = !started ? 0.12 : aspect < 1 || focused ? 0 : ch.shift ?? 0.1
  const wantY = aspect < 1 ? (started ? 0.17 : 0.05) : 0
  view.x += (wantX - view.x) * damp * 0.6
  view.y += (wantY - view.y) * damp * 0.6
  R.view.x = view.x
  R.view.y = view.y
  camera.fov = fov
  R.applyView()
  camera.updateMatrixWorld()

  const p = sky.cur
  A.focus.copy(cam.cur.t)
  A.update(p, t)
  tickFx(t)
  PX.value = R.renderer.domElement.height / (2 * Math.tan((fov * Math.PI) / 360))
  active.update(t, dt, ch.id, { since })
  updateLights(t, dt)
  snow.update(dt, t, p.wind, p.snow)
  audio.update(t)
  if (started) ui.place(camera)
  if (clock.frame % 2 === 0) R.renderer.shadowMap.needsUpdate = true
  R.render(t)

  // если кадры проседают — уменьшаем разрешение
  if (raw < 0.25) { clock.acc += raw; clock.n++ }
  if (clock.acc > 3) {
    const fps = clock.n / clock.acc
    if (fps < 40 && R.budget > 0.8e6) {
      R.budget *= 0.78
      R.resize()
    }
    clock.acc = clock.n = 0
  }
}

/* ---------- управление ---------- */
function bindInput() {
  const toggleSound = () => {
    const on = audio.toggle()
    document.getElementById('b-sound').classList.toggle('on', on)
    audio.setScene(CHAPTERS[index].sound)
  }
  document.getElementById('b-sound').onclick = toggleSound
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())
  document.getElementById('b-full').onclick = full
  document.getElementById('go').onclick = () => {
    start()
    if (!audio.on) toggleSound()
  }

  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const code = e.code
    if (['ArrowRight', 'PageDown', 'Space', 'ArrowDown'].includes(code) || (code === 'Enter' && e.target === document.body)) {
      e.preventDefault()
      if (!started) start()
      else step(1)
    } else if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(code)) {
      e.preventDefault()
      step(-1)
    } else if (code === 'Home') go(0)
    else if (code === 'End') go(CHAPTERS.length - 1)
    else if (code === 'KeyF') full()
    else if (code === 'KeyM') toggleSound()
    else if (code === 'KeyB' || code === 'Period') document.body.classList.toggle('black')
    else if (code === 'KeyH') document.body.classList.toggle('clean')
    else if (code === 'Escape') {
      if (!ui.closeModals()) ui.closeCard()
      document.body.classList.remove('black')
    }
  })
  window.addEventListener('keyup', e => { if (e.code === 'Space' && e.target.tagName === 'BUTTON') e.preventDefault() })
  document.addEventListener('click', e => e.target.closest?.('button')?.blur())

  const ptr = new Map()
  let down = null, pinch = 0
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId)
    ptr.set(e.pointerId, [e.clientX, e.clientY])
    down = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: orbit.tyaw, pitch: orbit.tpitch, touch: e.pointerType === 'touch' }
    pinch = 0
  })
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
      orbit.mx = (e.clientX / window.innerWidth) * 2 - 1
      orbit.my = (e.clientY / window.innerHeight) * 2 - 1
    }
    if (!ptr.has(e.pointerId) || !down) return
    ptr.set(e.pointerId, [e.clientX, e.clientY])
    if (ptr.size === 2) {
      const [a, b] = [...ptr.values()]
      const d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (pinch) orbit.tzoom = clamp((orbit.tzoom * pinch) / d, 0.55, 1.5)
      pinch = d
      down.moved = true
      return
    }
    const dx = e.clientX - down.x, dy = e.clientY - down.y
    orbit.tyaw = clamp(down.yaw - (dx / window.innerWidth) * 2.2, -1.1, 1.1)
    orbit.tpitch = clamp(down.pitch - (dy / window.innerHeight) * 0.9, -0.42, 0.28)
  })
  const up = e => {
    ptr.delete(e.pointerId)
    if (!down) return
    const dx = e.clientX - down.x, dy = e.clientY - down.y, ms = performance.now() - down.t
    // быстрый горизонтальный свайп пальцем — следующая глава
    if (down.touch && !down.moved && ms < 300 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      orbit.tyaw = down.yaw
      orbit.tpitch = down.pitch
      step(dx < 0 ? 1 : -1)
    } else if (Math.hypot(dx, dy) < 5) ui.closeCard()
    if (!ptr.size) down = null
  }
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', e => { ptr.delete(e.pointerId); down = null })
  canvas.addEventListener('dblclick', () => { orbit.tyaw = orbit.tpitch = 0; orbit.tzoom = 1 })

  let wheelAcc = 0, wheelLock = 0
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    if (!started) { start(); wheelLock = performance.now() + 900; return }
    if (e.ctrlKey) { orbit.tzoom = clamp(orbit.tzoom * (1 + e.deltaY * 0.01), 0.55, 1.5); return }
    const now = performance.now()
    if (now < wheelLock) { wheelLock = Math.max(wheelLock, now + 180); return }
    wheelAcc += e.deltaY
    if (Math.abs(wheelAcc) > 60) {
      step(wheelAcc > 0 ? 1 : -1)
      wheelAcc = 0
      wheelLock = now + 900
    }
  }, { passive: false })
  window.addEventListener('resize', () => ui.resized())
}

/* ---------- запуск ---------- */
async function boot() {
  const pause = () => new Promise(r => setTimeout(r, 30))
  try {
    R = createRenderer(canvas)
  } catch (e) {
    ui.fail('Браузеру не удалось запустить 3D (WebGL). Откройте сайт в Chrome или Safari.')
    throw e
  }
  const fonts = ['600 40px "Fira Sans Extra Condensed"', '800 40px "Fira Sans Extra Condensed"', '900 40px "Fira Sans Extra Condensed"', '400 40px "PT Mono"', '500 20px "Golos Text"', '700 20px "Golos Text"']
  await Promise.all(fonts.map(f => document.fonts.load(f, 'Москва Moscow 1941'))).catch(() => {})
  ui.progress(0.08)
  await pause()
  A = createAtmosphere(R)
  for (let i = 0; i < 10; i++) {
    const light = new THREE.PointLight(0xffffff, 0, 10, 2)
    R.scene.add(light)
    POOL.push({ light, def: null, fade: 0 })
  }
  snow = createSnow(R.mobile ? 4200 : 9000)
  R.scene.add(snow.obj)
  const builders = [['almaty', buildAlmaty], ['front', buildFront], ['map', buildMap], ['square', buildSquare]]
  for (let i = 0; i < builders.length; i++) {
    const [name, fn] = builders[i]
    sets[name] = fn()
    R.scene.add(sets[name].group)
    ui.progress(0.08 + ((i + 1) / builders.length) * 0.8)
    await pause()
  }
  R.renderer.compile(R.scene, R.camera)
  ui.progress(1)
  bindInput()
  const h = parseInt(location.hash.slice(1), 10)
  if (h > 0 && h <= CHAPTERS.length) {
    index = h - 1
    started = true
    ui.started()
  }
  apply(index, true)
  requestAnimationFrame(t => {
    clock.last = t
    frame(t)
    ui.ready()
  })
  // для проверки кадров: run прокручивает сцену на n секунд без ожидания
  const run = sec => { for (let k = 0; k < sec * 20; k++) tick(clock.last + 50) }
  window.__show = { go, apply: i => apply(i, true), run, R, sets, orbit, cam }
}

boot().catch(e => {
  console.error(e)
  ui.fail('Не получилось собрать сцену: ' + e.message)
})
