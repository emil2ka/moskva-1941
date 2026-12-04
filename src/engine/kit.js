// Набор для сборки моделей: материалы (со снегом на верхних гранях), примитивы и склейка в один меш на материал
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { glowTex } from './util.js'

export const SNOW = { value: new THREE.Color(0xdce6f2) }

export function snowify(mat, amount = 1, threshold = 0.45) {
  mat.onBeforeCompile = shader => {
    shader.uniforms.uSnowAmt = { value: amount }
    shader.uniforms.uSnowT = { value: threshold }
    shader.uniforms.uSnowCol = SNOW
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSnowN;\nvarying vec3 vSnowP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      {
        vec4 sw = vec4(transformed, 1.0);
        vec3 sn = objectNormal;
        #ifdef USE_INSTANCING
          sw = instanceMatrix * sw;
          sn = mat3(instanceMatrix) * sn;
        #endif
        vSnowP = (modelMatrix * sw).xyz;
        vSnowN = mat3(modelMatrix) * sn;
      }`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
      varying vec3 vSnowN; varying vec3 vSnowP;
      uniform float uSnowAmt, uSnowT; uniform vec3 uSnowCol;
      float snH(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float snN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(snH(i), snH(i + vec2(1.0, 0.0)), f.x), mix(snH(i + vec2(0.0, 1.0)), snH(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float snowK = smoothstep(uSnowT, uSnowT + 0.3, normalize(vSnowN).y + (snN(vSnowP.xz * 2.6 + vSnowP.y * 1.7) - 0.5) * 0.5) * uSnowAmt;
      diffuseColor.rgb = mix(diffuseColor.rgb, uSnowCol, snowK);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.85, snowK);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      metalnessFactor = mix(metalnessFactor, 0.0, snowK);`)
  }
  mat.customProgramCacheKey = () => 'snow'
  return mat
}

const cache = new Map()
export function M(color, o = {}) {
  const key = color + JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v))
  let m = cache.get(key)
  if (m) return m
  m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.8,
    metalness: o.metal ?? 0.02,
    flatShading: !!o.flat,
    side: o.side ?? THREE.FrontSide,
  })
  if (o.map) m.map = o.map
  if (o.emissive !== undefined) {
    m.emissive = new THREE.Color(o.emissive)
    m.emissiveIntensity = o.ei ?? 1
  }
  if (o.emissiveMap) m.emissiveMap = o.emissiveMap
  if (o.snow) snowify(m, o.snow === true ? 1 : o.snow, o.st ?? 0.45)
  cache.set(key, m)
  return m
}

/* ---------- примитивы ---------- */
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)
export const rbox = (w, h, d, r = 0.08, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, Math.min(w, h, d) / 2.01))
export const cyl = (rt, rb, h, seg = 12, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)
export const sph = (r, ws = 14, hs = 10, phiL = Math.PI * 2, th0 = 0, thL = Math.PI) => new THREE.SphereGeometry(r, ws, hs, 0, phiL, th0, thL)
export const cone = (r, h, seg = 10) => new THREE.ConeGeometry(r, h, seg)
export const torus = (r, t, rs = 8, ts = 24, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc)
export const lathe = (pts, seg = 18) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg)

// Профиль в плоскости XY, выдавленный вдоль Z и отцентрованный по Z
export function extrude(pts, depth, bevel = 0, steps = 1) {
  const s = new THREE.Shape()
  pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])))
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, {
    depth: depth - bevel * 2,
    steps,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
  })
  g.translate(0, 0, -(depth - bevel * 2) / 2)
  return g
}

const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
export function mtx(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  _e.set(r[0], r[1], r[2], 'YXZ')
  _q.setFromEuler(_e)
  const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)
  return new THREE.Matrix4().compose(new THREE.Vector3(...p), _q.clone(), sc)
}

export class Batch {
  constructor() {
    this.map = new Map()
    this.stack = [new THREE.Matrix4()]
  }
  top() { return this.stack[this.stack.length - 1] }
  push(p, r, s) {
    this.stack.push(this.top().clone().multiply(mtx(p, r, s)))
    return this
  }
  pop() {
    this.stack.pop()
    return this
  }
  put(geo, mat, p, r, s) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
    g.morphAttributes = {}
    g.applyMatrix4(this.top().clone().multiply(mtx(p, r, s)))
    let list = this.map.get(mat)
    if (!list) this.map.set(mat, (list = []))
    list.push(g)
    return this
  }
  // Стержень между двумя точками
  rod(a, b, radius, mat, seg = 6, radiusB = radius) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b)
    const d = vb.clone().sub(va)
    const len = d.length()
    if (len < 1e-4) return this
    const g = new THREE.CylinderGeometry(radiusB, radius, len, seg)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
    g.applyMatrix4(new THREE.Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)))
    return this.put(g, mat)
  }
  build(parent, { cast = true, receive = true } = {}) {
    for (const [mat, list] of this.map) {
      const g = mergeGeometries(list, false)
      list.forEach(x => x.dispose())
      const mesh = new THREE.Mesh(g, mat)
      mesh.castShadow = cast && !mat.transparent
      mesh.receiveShadow = receive
      parent.add(mesh)
    }
    this.map.clear()
    return parent
  }
}

/* ---------- свечения ---------- */
export function glow(color, size, opacity = 1, fog = true) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog }))
  s.scale.setScalar(size)
  return s
}

// Пятно света, лежащее на земле
export function pool(color, w, d, opacity = 0.5) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: glowTex(), color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
  )
  m.rotation.x = -Math.PI / 2
  m.renderOrder = 2
  return m
}

// Земля по функции высоты и функции цвета
export function terrain({ size, seg, height, color, mat, center = [0, 0] }) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg)
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position
  const col = new Float32Array(p.count * 3)
  const c = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + center[0], z = p.getZ(i) + center[1]
    const y = height(x, z)
    p.setXYZ(i, x, y, z)
    color(x, z, y, c)
    col[i * 3] = c.r
    col[i * 3 + 1] = c.g
    col[i * 3 + 2] = c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.computeVertexNormals()
  const mesh = new THREE.Mesh(g, mat)
  mesh.receiveShadow = true
  return mesh
}

// Расстановка копий одной геометрии
export function instances(geo, mat, list, parent, { cast = true } = {}) {
  const m = new THREE.InstancedMesh(geo, mat, list.length)
  list.forEach((it, i) => m.setMatrixAt(i, mtx(it.p, it.r || [0, 0, 0], it.s ?? 1)))
  m.castShadow = cast
  m.receiveShadow = true
  m.computeBoundingSphere()
  parent.add(m)
  return m
}
