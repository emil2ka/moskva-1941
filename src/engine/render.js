import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// Цветная кинохроника: приглушённые краски, но красный остаётся живым; тёплые света, холодные тени,
// крупное зерно, лёгкое мерцание проектора и редкие царапины на плёнке
const GRADE = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.5 }, uGrain: { value: 0.075 }, uAspect: { value: 1.7 } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uAspect; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main(){
      float frame = floor(uTime * 18.0);
      // дрожание кадра в окне проектора
      vec2 uv = vUv + (vec2(hash(vec2(frame, 1.3)), hash(vec2(frame, 7.7))) - 0.5) * vec2(0.0006, 0.0011);
      vec2 p = uv - 0.5;
      float ca = dot(p, p) * 0.006;
      vec3 col = vec3(texture2D(tDiffuse, uv - p * ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv + p * ca).b);
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      float red = smoothstep(0.1, 0.32, col.r - max(col.g, col.b)) ;
      col = mix(vec3(l), col, mix(0.56, 1.12, red));
      col = mix(col, col * vec3(0.9, 0.99, 1.05) + vec3(0.012, 0.016, 0.018), (1.0 - smoothstep(0.0, 0.5, l)) * 0.75);
      col = mix(col, col * vec3(1.07, 1.015, 0.91), smoothstep(0.4, 1.0, l) * 0.85);
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.34);
      col = col * 0.965 + 0.018;
      float v = smoothstep(1.0, 0.26, length(p * vec2(1.0, 1.1)));
      col *= mix(1.0 - uVig, 1.0, v);
      col *= 0.985 + hash(vec2(frame, 3.1)) * 0.03;
      // зерно покрупнее пикселя, заметнее в полутонах
      float g = vn(vUv * vec2(uAspect, 1.0) * 620.0 + hash(vec2(frame, 5.0)) * 190.0) - 0.5;
      col += g * uGrain * (0.55 + 0.9 * (1.0 - abs(l - 0.45) * 1.6));
      // царапина и пылинки
      float sx = hash(vec2(floor(uTime * 3.0), 2.0));
      float on = step(0.72, hash(vec2(floor(uTime * 3.0), 9.0)));
      col += on * (1.0 - smoothstep(0.0, 0.0011, abs(vUv.x - sx - sin(vUv.y * 5.0 + frame) * 0.0015))) * 0.11 * vn(vec2(vUv.y * 22.0, frame));
      vec2 cell = floor(vUv * vec2(uAspect, 1.0) * 26.0);
      float speck = step(0.9995, hash(cell + frame * 1.7));
      vec2 c = fract(vUv * vec2(uAspect, 1.0) * 26.0) - 0.5;
      col = mix(col, vec3(0.06), speck * (1.0 - smoothstep(0.05, 0.16, length(c * vec2(1.0, 1.8)))));
      gl_FragColor = vec4(col, 1.0);
    }`,
}

// Затенение в углах и под ногами. Всё прозрачное (свечения, лучи, лужи света) в расчёт не берётся,
// а сам расчёт идёт в уменьшенном размере.
class ContactAO extends GTAOPass {
  setSize(w, h) {
    super.setSize(Math.max(1, Math.round(w * 0.7)), Math.max(1, Math.round(h * 0.7)))
  }
  _overrideVisibility() {
    super._overrideVisibility()
    this.scene.traverse(o => {
      if (!o.visible) return
      if (o.isSprite || o.userData.noAO || (o.isMesh && (o.material.transparent || !o.material.depthWrite))) {
        o.visible = false
        this._visibilityCache.push(o)
      }
    })
  }
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(0x000000, 40, 300)
  const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 4000)

  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.2

  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })
  const composer = new EffectComposer(renderer, rt)
  composer.addPass(new RenderPass(scene, camera))
  const mobile = matchMedia('(pointer: coarse)').matches
  const ao = mobile ? null : new ContactAO(scene, camera, 512, 512)
  if (ao) {
    ao.blendIntensity = 0.92
    composer.addPass(ao)
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.6, 0.6, 0.86)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  const grade = new ShaderPass(GRADE)
  composer.addPass(grade)

  let aoR = 0
  const api = {
    renderer, scene, camera, composer, bloom,
    mobile,
    budget: mobile ? 1.4e6 : 2.8e6,
    view: { x: 0, y: 0 },
    pixelRatio: 1,
    // радиус затенения в метрах
    aoRadius(r) {
      if (!ao || Math.abs(r - aoR) < 0.01) return
      aoR = r
      ao.updateGtaoMaterial({ radius: r, thickness: r * 1.4, distanceFallOff: 0.9, distanceExponent: 1.4, scale: 1.25, samples: 12 })
    },
    resize() {
      const w = window.innerWidth, h = window.innerHeight
      const dpr = Math.max(0.55, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(api.budget / (w * h))))
      api.pixelRatio = dpr
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      composer.setPixelRatio(dpr)
      composer.setSize(w, h)
      if (ao) ao.enabled = api.budget > 1.3e6
      grade.uniforms.uAspect.value = w / h
      camera.aspect = w / h
      api.applyView()
    },
    applyView() {
      const w = window.innerWidth, h = window.innerHeight
      if (api.view.x || api.view.y) camera.setViewOffset(w, h, -w * api.view.x, h * api.view.y, w, h)
      else camera.clearViewOffset()
      camera.updateProjectionMatrix()
    },
    render(t) {
      grade.uniforms.uTime.value = t % 600
      composer.render()
    },
  }
  window.addEventListener('resize', api.resize)
  api.resize()
  return api
}
