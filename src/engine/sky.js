// Небо, свет и «настроения» глав: всё плавно перетекает из одного пресета в другой
import * as THREE from 'three'
import { SNOW } from './kit.js'

const BASE = {
  top: 0x0a1226, hor: 0x2a3b5e, bot: 0x1a2336,
  sunDir: [-0.4, 0.5, 0.3], sunCol: 0xaec2ff, sun: 0.9, disc: 1, discSize: 1,
  hemiSky: 0x6b80b0, hemiGnd: 0x1d2230, hemi: 0.8,
  fog: 0x17233e, near: 40, far: 300,
  glow: 0x000000, glowDir: [0, 0, -1],
  stars: 0, cloud: 0.4, exposure: 1, bloom: 0.6, snow: 0.5, wind: [1.2, 0.4], env: 0.16, snowCol: 0xdce6f2, ao: 1,
}

const raw = {
  almaty: { top: 0x2c477c, hor: 0xf4ae6a, bot: 0x6d4a3c, sunDir: [-0.85, 0.22, -0.15], sunCol: 0xffbd74, sun: 3.2, disc: 1.4, discSize: 2.4,
    hemiSky: 0xa2b6e0, hemiGnd: 0x5f4a32, hemi: 1.0, fog: 0xc29a82, near: 80, far: 1100, glow: 0xff7a35, glowDir: [-1, 0, -0.2], cloud: 0.34, exposure: 0.95, bloom: 0.34, snow: 0, env: 0.25, ao: 1.6 },
  square: { top: 0x66738a, hor: 0xbcc2cc, bot: 0xa4abb5, sunDir: [-0.45, 0.55, 0.65], sunCol: 0xf2f0ea, sun: 1.15, disc: 0.18, discSize: 3,
    hemiSky: 0xd2dcec, hemiGnd: 0x77767a, hemi: 1.15, fog: 0xaab1bd, near: 34, far: 250, cloud: 0.95, exposure: 0.86, bloom: 0.22, snow: 1, wind: [1.9, 0.5], env: 0.24, ao: 1.7 },
  defense: { top: 0x55657f, hor: 0xc3cad3, bot: 0x8a929e, sunDir: [0.5, 0.45, 0.35], sunCol: 0xf0f0f2, sun: 1.8, disc: 0.3, discSize: 3,
    hemiSky: 0xc6d4ea, hemiGnd: 0x6a6e78, hemi: 1.1, fog: 0x9ca6b5, near: 28, far: 210, cloud: 0.85, exposure: 0.82, bloom: 0.26, snow: 0.6, wind: [2.2, 0.6], env: 0.22, ao: 1.4 },
  dubosekovo: { top: 0x3b4658, hor: 0xb4a499, bot: 0x56525a, sunDir: [-0.6, 0.3, 0.5], sunCol: 0xffd6b0, sun: 1.8, disc: 0.4, discSize: 3,
    hemiSky: 0xaebbd2, hemiGnd: 0x5a5254, hemi: 1.05, fog: 0x837e81, near: 26, far: 190, glow: 0xff5a20, glowDir: [-1, 0, -0.1], cloud: 0.95, exposure: 0.86, bloom: 0.4, snow: 0.8, wind: [4.2, 1.2], ao: 1.2 },
  forest: { top: 0x40557f, hor: 0xe6c2a4, bot: 0x575468, sunDir: [0.75, 0.24, 0.45], sunCol: 0xffc690, sun: 2.3, disc: 0.9, discSize: 2,
    hemiSky: 0x9db0dc, hemiGnd: 0x4c4450, hemi: 0.95, fog: 0x837c90, near: 22, far: 150, stars: 0, cloud: 0.4, exposure: 0.78, bloom: 0.28, snow: 0.3, wind: [0.5, 0.2], ao: 1.1 },
  village: { top: 0x58667f, hor: 0xd7b6a0, bot: 0x5a5258, sunDir: [-0.5, 0.3, 0.6], sunCol: 0xffd0a4, sun: 1.7, disc: 0.4,
    hemiSky: 0xaab8d6, hemiGnd: 0x52484a, hemi: 1.0, fog: 0x827880, near: 28, far: 190, glow: 0xff6a2a, glowDir: [-1, 0, -0.35], cloud: 0.7, exposure: 0.8, bloom: 0.3, snow: 0.5, wind: [1.5, 0.3], ao: 1.2 },
  counter: { top: 0x3d5890, hor: 0xf1b184, bot: 0x6a5a66, sunDir: [0.9, 0.22, 0.3], sunCol: 0xffc592, sun: 2.8, disc: 1.1, discSize: 2,
    hemiSky: 0xa6bbe8, hemiGnd: 0x66525a, hemi: 0.95, fog: 0x93808c, near: 45, far: 290, glow: 0xff8c4a, glowDir: [-0.8, 0, -0.2], cloud: 0.5, exposure: 0.8, bloom: 0.34, snow: 0.3, wind: [1, 0.3], ao: 1.4 },
  map: { top: 0x0b0806, hor: 0x1a1310, bot: 0x080605, sunDir: [-0.45, 0.75, 0.35], sunCol: 0xffe9c9, sun: 2.3, disc: 0,
    hemiSky: 0xcfc3ae, hemiGnd: 0x2a2018, hemi: 0.75, fog: 0x0e0a08, near: 130, far: 340, cloud: 0, exposure: 0.95, bloom: 0.28, snow: 0, wind: [0.4, 0.1], env: 0.18, ao: 2.2 },
  memory: { top: 0x162750, hor: 0xb4766a, bot: 0x241e30, sunDir: [-0.8, 0.2, 0.3], sunCol: 0xf0b496, sun: 1.1, disc: 0.6, discSize: 2,
    hemiSky: 0x8296cc, hemiGnd: 0x2a2228, hemi: 0.9, fog: 0x584760, near: 70, far: 900, glow: 0x9a4430, glowDir: [-1, 0, -0.3], stars: 0.45, cloud: 0.25, exposure: 1.02, bloom: 0.65, snow: 0, env: 0.14, ao: 1.3 },
}

const COLORS = ['top', 'hor', 'bot', 'sunCol', 'hemiSky', 'hemiGnd', 'fog', 'glow', 'snowCol']
const VECS = ['sunDir', 'glowDir', 'wind']
const NUMS = ['sun', 'disc', 'discSize', 'hemi', 'near', 'far', 'stars', 'cloud', 'exposure', 'bloom', 'snow', 'env', 'ao']

function parse(o) {
  const p = { ...BASE, ...o }
  for (const k of COLORS) p[k] = new THREE.Color(p[k])
  p.sunDir = new THREE.Vector3(...p.sunDir).normalize()
  p.glowDir = new THREE.Vector3(...p.glowDir).normalize()
  p.wind = new THREE.Vector3(p.wind[0], 0, p.wind[1])
  return p
}

export const PRESETS = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, parse(v)]))

export function clonePreset(p) {
  const o = { ...p }
  for (const k of [...COLORS, ...VECS]) o[k] = p[k].clone()
  return o
}

export function mixPreset(out, a, b, t) {
  for (const k of COLORS) out[k].copy(a[k]).lerp(b[k], t)
  for (const k of VECS) out[k].copy(a[k]).lerp(b[k], t)
  for (const k of NUMS) out[k] = a[k] + (b[k] - a[k]) * t
  out.sunDir.normalize()
  out.glowDir.normalize()
}

export function createAtmosphere(R) {
  const u = {
    uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBot: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
    uDisc: { value: 1 }, uDiscSize: { value: 1 },
    uGlow: { value: new THREE.Color() }, uGlowDir: { value: new THREE.Vector3(0, 0, -1) },
    uStars: { value: 0 }, uCloud: { value: 0 }, uTime: { value: 0 },
  }
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2000, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform vec3 uTop, uHor, uBot, uSunDir, uSunCol, uGlow, uGlowDir;
        uniform float uDisc, uDiscSize, uStars, uCloud, uTime;
        float h21(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
        float fb(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<5;i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
        float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        void main(){
          vec3 d = normalize(vDir);
          float y = d.y;
          vec3 col = mix(uHor, uTop, pow(clamp(y, 0.0, 1.0), 0.5));
          col = mix(col, uBot, clamp(-y * 5.0, 0.0, 1.0));
          // зарево у горизонта
          vec2 gd = normalize(uGlowDir.xz);
          float az = max(dot(normalize(d.xz + 1e-5), gd), 0.0);
          col += uGlow * pow(az, 5.0) * exp(-abs(y) * 9.0) * (0.85 + 0.15 * sin(uTime * 1.7 + d.x * 20.0));
          // звёзды
          if (uStars > 0.01 && y > 0.0) {
            vec3 q = d * 260.0; vec3 id = floor(q); float r = h31(id);
            if (r > 0.992) { float tw = 0.65 + 0.35 * sin(uTime * (1.0 + r * 3.0) + r * 90.0);
              float dd = length(fract(q) - 0.5);
              col += vec3(0.85, 0.9, 1.0) * smoothstep(0.42, 0.05, dd) * tw * uStars * smoothstep(0.02, 0.25, y) * (0.35 + (r - 0.992) * 160.0); }
          }
          // солнце или луна
          float s = max(dot(d, uSunDir), 0.0);
          col += uSunCol * (smoothstep(1.0 - 0.00022 * uDiscSize, 1.0 - 0.00012 * uDiscSize, s) * 2.2 + pow(s, 60.0) * 0.22 + pow(s, 6.0) * 0.08) * uDisc;
          // облака
          if (y > -0.02) {
            vec2 uv = d.xz / (y + 0.22);
            float c = smoothstep(0.42, 0.85, fb(uv * 1.15 + vec2(uTime * 0.006, 0.0)));
            vec3 cc = mix(uHor * 1.12 + uGlow * pow(az, 3.0) * 0.5, uTop * 0.75, clamp(y * 2.2, 0.0, 1.0));
            cc += uSunCol * pow(s, 8.0) * 0.18;
            col = mix(col, cc, c * uCloud * smoothstep(-0.02, 0.16, y));
          }
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  R.scene.add(sky)

  const sun = new THREE.DirectionalLight(0xffffff, 1)
  sun.castShadow = true
  const res = R.mobile ? 1024 : 2048
  sun.shadow.mapSize.set(res, res)
  const c = sun.shadow.camera
  c.left = c.bottom = -48
  c.right = c.top = 48
  c.near = 1
  c.far = 260
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.05
  R.scene.add(sun, sun.target)

  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1)
  R.scene.add(hemi)

  const focus = new THREE.Vector3()
  const dir = new THREE.Vector3()
  return {
    sky, sun, hemi, focus,
    setShadowSize(s) {
      c.left = c.bottom = -s
      c.right = c.top = s
      c.updateProjectionMatrix()
    },
    update(p, t) {
      u.uTop.value.copy(p.top)
      u.uHor.value.copy(p.hor)
      u.uBot.value.copy(p.bot)
      u.uSunDir.value.copy(p.sunDir)
      u.uSunCol.value.copy(p.sunCol)
      u.uDisc.value = p.disc
      u.uDiscSize.value = p.discSize
      u.uGlow.value.copy(p.glow)
      u.uGlowDir.value.copy(p.glowDir)
      u.uStars.value = p.stars
      u.uCloud.value = p.cloud
      u.uTime.value = t
      sky.position.copy(R.camera.position)
      sun.color.copy(p.sunCol)
      sun.intensity = p.sun
      dir.copy(p.sunDir)
      if (dir.y < 0.28) { dir.y = 0.28; dir.normalize() }
      sun.target.position.copy(focus)
      sun.position.copy(focus).addScaledVector(dir, 120)
      hemi.color.copy(p.hemiSky)
      hemi.groundColor.copy(p.hemiGnd)
      hemi.intensity = p.hemi
      R.scene.fog.color.copy(p.fog)
      R.scene.fog.near = p.near
      R.scene.fog.far = p.far
      R.scene.environmentIntensity = p.env
      R.renderer.toneMappingExposure = p.exposure
      R.bloom.strength = p.bloom
      R.aoRadius(p.ao)
      SNOW.value.copy(p.snowCol)
    },
  }
}
