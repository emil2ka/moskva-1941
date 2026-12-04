// Эффекты: снегопад, огонь, дым, прожекторы, трассеры, «катюши», салют, звуковые волны
import * as THREE from 'three'
import { glowTex, rng, V, TAU } from './util.js'
import { glow } from './kit.js'

// Общий масштаб точек (зависит от высоты канваса и угла камеры) — обновляется из main
export const PX = { value: 600 }

const POINT_FRAG = /* glsl */ `
  uniform sampler2D uMap; varying float vA; varying vec3 vC;
  void main(){ float a = texture2D(uMap, gl_PointCoord).a * vA; if (a < 0.003) discard; gl_FragColor = vec4(vC, a); }`

function points(n, attrs) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  for (const [name, size, fn] of attrs) {
    const a = new Float32Array(n * size)
    for (let i = 0; i < n; i++) {
      const v = fn(i)
      if (size === 1) a[i] = v
      else a.set(v, i * size)
    }
    g.setAttribute(name, new THREE.BufferAttribute(a, size))
  }
  return g
}

export function createSnow(count, R = 34) {
  const r = rng(7)
  const g = points(count, [
    ['base', 3, () => [r() * 2 * R, r() * 2 * R, r() * 2 * R]],
    ['seed', 1, () => r()],
  ])
  const u = { uMap: { value: glowTex() }, uR: { value: R }, uOff: { value: V() }, uTime: { value: 0 }, uPx: PX, uCol: { value: new THREE.Color(0xe8f0ff) }, uAlpha: { value: 1 } }
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 base; attribute float seed;
      uniform float uR, uTime, uPx, uAlpha; uniform vec3 uOff, uCol; varying float vA; varying vec3 vC;
      void main(){
        vec3 p = base + uOff * (0.7 + seed * 0.6);
        p.y -= uTime * (1.1 + seed * 1.5);
        p.x += sin(uTime * 1.1 + seed * 40.0) * 0.45; p.z += cos(uTime * 0.9 + seed * 23.0) * 0.35;
        p = mod(p - cameraPosition + uR, 2.0 * uR) - uR + cameraPosition;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = -mv.z;
        gl_PointSize = clamp((0.045 + seed * seed * 0.085) * uPx / dist, 0.0, 26.0);
        vA = smoothstep(0.6, 3.5, dist) * (1.0 - smoothstep(uR * 0.55, uR, length(p - cameraPosition))) * (0.45 + seed * 0.45) * uAlpha;
        vC = uCol;
      }`,
    fragmentShader: POINT_FRAG,
  })
  const obj = new THREE.Points(g, m)
  obj.frustumCulled = false
  obj.renderOrder = 8
  return {
    obj,
    update(dt, t, wind, amount) {
      u.uTime.value = t
      u.uOff.value.addScaledVector(wind, dt)
      u.uAlpha.value = Math.min(1, amount * 1.4)
      g.setDrawRange(0, Math.floor(count * Math.min(1, amount)))
      obj.visible = amount > 0.01
    },
  }
}

const TIME = { value: 0 }
export const tickFx = t => (TIME.value = t)

export function createFire({ s = 1, n = 70, light = true } = {}) {
  const r = rng(Math.floor(s * 991) + n)
  const g = points(n, [['a', 4, () => [r() * TAU, Math.sqrt(r()), r(), 0.7 + r() * 0.7]]])
  const m = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: glowTex() }, uTime: TIME, uPx: PX, uS: { value: s } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec4 a; uniform float uTime, uPx, uS; varying float vA; varying vec3 vC;
      void main(){
        float k = fract(uTime * a.w * 0.9 + a.z);
        float rad = a.y * 0.55 * uS * (1.0 - k * 0.75);
        vec3 p = vec3(cos(a.x) * rad + sin(uTime * 3.0 + a.z * 20.0) * 0.12 * k * uS, k * k * 1.1 * uS + k * 0.9 * uS, sin(a.x) * rad);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.75 - k * 0.55) * uS * uPx / -mv.z;
        vA = smoothstep(0.0, 0.12, k) * (1.0 - k) * 0.85;
        vC = mix(vec3(2.6, 1.55, 0.45), vec3(1.5, 0.2, 0.02), smoothstep(0.05, 0.7, k));
      }`,
    fragmentShader: POINT_FRAG,
  })
  const obj = new THREE.Group()
  const p = new THREE.Points(g, m)
  p.frustumCulled = false
  p.renderOrder = 6
  obj.add(p)
  if (light) {
    const gl = glow(0xff8a2a, 3.6 * s, 0.5)
    gl.position.y = 0.55 * s
    obj.add(gl)
    obj.userData.update = t => (gl.material.opacity = 0.42 + Math.sin(t * 11 + s * 9) * 0.07 + Math.sin(t * 23) * 0.05)
  }
  return obj
}

export function createSmoke({ s = 1, n = 40, color = 0x1b1a1d, opacity = 0.55, rise = 14, drift = [3, 1] } = {}) {
  const r = rng(n + Math.floor(rise * 13))
  const g = points(n, [['a', 3, () => [r(), r(), r()]]])
  const m = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: glowTex() }, uTime: TIME, uPx: PX, uS: { value: s }, uRise: { value: rise }, uDrift: { value: new THREE.Vector2(...drift) }, uCol: { value: new THREE.Color(color) }, uOp: { value: opacity } },
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 a; uniform float uTime, uPx, uS, uRise, uOp; uniform vec2 uDrift; uniform vec3 uCol; varying float vA; varying vec3 vC;
      void main(){
        float k = fract(uTime * (0.07 + a.x * 0.03) + a.y);
        vec3 p = vec3((a.z - 0.5) * (0.4 + k * 2.6) + uDrift.x * k * k, k * uRise, (a.x - 0.5) * (0.4 + k * 2.6) + uDrift.y * k * k) * uS;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min((0.9 + k * 4.2) * uS * uPx / -mv.z, 400.0);
        vA = smoothstep(0.0, 0.1, k) * (1.0 - k) * uOp;
        vC = uCol * (0.8 + a.z * 0.5);
      }`,
    fragmentShader: POINT_FRAG,
  })
  const p = new THREE.Points(g, m)
  p.frustumCulled = false
  p.renderOrder = 5
  return p
}

// Луч прожектора: конус с мягкими краями
export function createBeam({ len = 220, r = 9, color = 0x9fc0ff, power = 0.34 } = {}) {
  const g = new THREE.CylinderGeometry(r, 0.4, len, 28, 1, true)
  g.translate(0, len / 2, 0)
  const m = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(color) }, uP: { value: power }, uLen: { value: len } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `uniform float uLen; varying float vH; varying vec3 vN, vV;
      void main(){ vH = position.y / uLen; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform vec3 uCol; uniform float uP; varying float vH; varying vec3 vN, vV;
      // vH на краю грани бывает чуть больше 1: без max() получается NaN, и bloom заливает кадр чёрным
      void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.4); float a = f * pow(max(1.0 - vH, 0.0), 1.3) * uP; gl_FragColor = vec4(uCol, a); }`,
  })
  const mesh = new THREE.Mesh(g, m)
  mesh.frustumCulled = false
  mesh.renderOrder = 7
  return mesh
}

// Трассирующие очереди между двумя областями
export function createTracers({ from, to, n = 14, color = 0xffb35a, spread = [3, 1, 14], speed = 70, seed = 3 }) {
  const r = rng(seed)
  const group = new THREE.Group()
  const geo = new THREE.BoxGeometry(0.06, 0.06, 1.8)
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  const items = Array.from({ length: n }, () => {
    const mesh = new THREE.Mesh(geo, mat)
    group.add(mesh)
    return { mesh, off: r() * 4, a: V(), b: V(), d: 1, k: -1 }
  })
  const j = (p) => V(p[0] + (r() - 0.5) * spread[0], p[1] + (r() - 0.5) * spread[1], p[2] + (r() - 0.5) * spread[2])
  group.userData.update = t => {
    for (const it of items) {
      const period = 2.6
      const k = Math.floor((t + it.off) / period)
      if (k !== it.k) {
        it.k = k
        it.a.copy(j(from))
        it.b.copy(j(to))
        it.d = it.a.distanceTo(it.b)
      }
      const s = (((t + it.off) % period) * speed) / it.d
      it.mesh.visible = s < 1
      if (s < 1) {
        it.mesh.position.lerpVectors(it.a, it.b, s)
        it.mesh.lookAt(group.localToWorld(it.b.clone()))
      }
    }
  }
  return group
}

// Залпы «катюш»: огненные дуги с дымным следом
export function createRockets({ from, dir, n = 18, reach = 130, high = 34, period = 4.2, seed = 11 }) {
  const r = rng(seed)
  const TRAIL = 46
  const g = new THREE.BufferGeometry()
  const pos = new Float32Array(n * TRAIL * 3)
  const al = new Float32Array(n * TRAIL)
  const kk = new Float32Array(n * TRAIL)
  for (let i = 0; i < n * TRAIL; i++) kk[i] = (i % TRAIL) / TRAIL
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('al', new THREE.BufferAttribute(al, 1))
  g.setAttribute('kk', new THREE.BufferAttribute(kk, 1))
  const m = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: glowTex() }, uPx: PX },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `attribute float al, kk; uniform float uPx; varying float vA; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((kk < 0.01 ? 1.45 : 0.45 + kk * 1.3) * uPx / -mv.z, 1.5, 60.0);
        vA = al; vC = kk < 0.01 ? vec3(3.4, 1.9, 0.7) : mix(vec3(2.4, 0.9, 0.25), vec3(0.45, 0.4, 0.45), smoothstep(0.0, 0.35, kk)); }`,
    fragmentShader: POINT_FRAG,
  })
  const obj = new THREE.Points(g, m)
  obj.frustumCulled = false
  obj.renderOrder = 7
  const items = Array.from({ length: n }, (_, i) => ({
    start: V(from[0] + (r() - 0.5) * 3, from[1] + r() * 0.6, from[2] + ((i % 6) - 2.5) * 0.7 + (i % 2) * 6),
    off: (i / n) * period * 0.75 + r() * 0.2,
    reach: reach * (0.8 + r() * 0.4),
    high: high * (0.8 + r() * 0.4),
    side: (r() - 0.5) * 24,
  }))
  const d = V(...dir).normalize()
  const side = V(-d.z, 0, d.x)
  const tmp = V()
  const at = (it, s) => tmp.copy(it.start).addScaledVector(d, it.reach * s).addScaledVector(side, it.side * s).setY(it.start.y + 4 * it.high * s * (1 - s))
  obj.userData.update = t => {
    items.forEach((it, i) => {
      const s = ((t + it.off) % period) / 2.7
      for (let j = 0; j < TRAIL; j++) {
        const sj = s - j * 0.0085
        const idx = i * TRAIL + j
        if (sj <= 0 || sj >= 1) { al[idx] = 0; continue }
        const p = at(it, sj)
        pos[idx * 3] = p.x
        pos[idx * 3 + 1] = p.y
        pos[idx * 3 + 2] = p.z
        al[idx] = j === 0 ? 1 : (1 - j / TRAIL) * 0.55
      }
    })
    g.attributes.position.needsUpdate = true
    g.attributes.al.needsUpdate = true
  }
  return obj
}

export function createFireworks({ center, area = [170, 40, 40], bursts = 12, n = 240, seed = 5, onBurst }) {
  const r = rng(seed)
  const group = new THREE.Group()
  const dirs = points(n, [
    ['dir', 3, () => {
      const u = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - u * u)
      const k = 0.55 + r() * 0.45
      return [Math.cos(a) * q * k, u * k, Math.sin(a) * q * k]
    }],
    ['seed', 1, () => r()],
  ])
  const palette = [[3.2, 0.5, 0.35], [3.0, 2.1, 0.6], [0.6, 2.6, 1.0], [2.6, 2.6, 3.0], [3.2, 0.9, 0.3]]
  const list = Array.from({ length: bursts }, (_, i) => {
    const u = { uMap: { value: glowTex() }, uPx: PX, uT: { value: 99 }, uC: { value: new THREE.Vector3() } }
    const m = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: /* glsl */ `attribute vec3 dir; attribute float seed; uniform float uT, uPx; uniform vec3 uC; varying float vA; varying vec3 vC;
        void main(){
          float t = max(uT - seed * 0.05, 0.0);
          vec3 p = dir * 26.0 * (1.0 - exp(-2.1 * t)) ; p.y -= 1.7 * t * t;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((1.5 - t * 0.3) * uPx / -mv.z, 1.0, 22.0);
          float tw = t > 1.2 ? 0.5 + 0.5 * sin(t * 34.0 + seed * 60.0) : 1.0;
          vA = (1.0 - smoothstep(1.1, 2.9, t)) * tw * step(0.001, t);
          vC = mix(vec3(3.0), uC, smoothstep(0.0, 0.22, t));
        }`,
      fragmentShader: POINT_FRAG,
    })
    const p = new THREE.Points(dirs, m)
    p.frustumCulled = false
    group.add(p)
    return { p, u, next: i * 0.37, t0: -99 }
  })
  group.userData.update = (t, live) => {
    for (const b of list) {
      if (live && t >= b.next) {
        b.t0 = t
        b.next = t + 2.6 + r() * 2.4
        b.p.position.set(center[0] + (r() - 0.5) * area[0], center[1] + (r() - 0.5) * area[1], center[2] + (r() - 0.5) * area[2])
        const c = palette[Math.floor(r() * palette.length)]
        b.u.uC.value.set(...c)
        onBurst?.(c, b.p.position)
      }
      b.u.uT.value = t - b.t0
      b.p.visible = t - b.t0 < 3.1
      if (b.next > t + 8) b.next = t + r() * 2
    }
  }
  return group
}

// Искры-огоньки, медленно поднимающиеся вверх
export function createEmbers({ n = 90, r: radius = 3, rise = 16 } = {}) {
  const r = rng(41)
  const g = points(n, [['a', 4, () => [r() * TAU, Math.sqrt(r()), r(), 0.6 + r() * 0.8]]])
  const m = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: glowTex() }, uTime: TIME, uPx: PX, uR: { value: radius }, uH: { value: rise } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `attribute vec4 a; uniform float uTime, uPx, uR, uH; varying float vA; varying vec3 vC;
      void main(){
        float k = fract(uTime * 0.055 * a.w + a.z);
        float rr = a.y * uR * (0.25 + k * 1.2);
        vec3 p = vec3(cos(a.x + uTime * 0.12) * rr + sin(uTime * 0.7 + a.z * 30.0) * 0.4, k * uH, sin(a.x + uTime * 0.12) * rr);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.07 + a.y * 0.1) * uPx / -mv.z;
        vA = smoothstep(0.0, 0.08, k) * (1.0 - k) * (0.65 + 0.35 * sin(uTime * 5.0 + a.z * 50.0));
        vC = vec3(2.8, 1.5, 0.55);
      }`,
    fragmentShader: POINT_FRAG,
  })
  const p = new THREE.Points(g, m)
  p.frustumCulled = false
  p.renderOrder = 6
  return p
}

// Волны голоса из репродуктора
export function createWaves({ color = 0xffd9a0, n = 5, r = 0.6 } = {}) {
  const group = new THREE.Group()
  const geo = new THREE.TorusGeometry(r, 0.018, 6, 64, Math.PI * 0.9)
  geo.rotateZ(-Math.PI * 0.45)
  const list = Array.from({ length: n }, (_, i) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    const mesh = new THREE.Mesh(geo, m)
    group.add(mesh)
    return { mesh, k: i / n }
  })
  group.userData.update = t => {
    for (const w of list) {
      const k = (t * 0.28 + w.k) % 1
      w.mesh.scale.setScalar(0.5 + k * 4.2)
      w.mesh.position.x = k * 3.4
      w.mesh.material.opacity = (1 - k) * 0.75 * Math.min(1, k * 8)
    }
  }
  return group
}
