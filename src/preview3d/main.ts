// معاينة أسلوب CHANGES-4 §12 على هندسة Blender (public/models/rasin.glb) قبل دمجها في الموقع.
// عالم مرسوم كحلي: ألوان مسطحة متدرجة، ضباب، كشاف أصفر، وخطوط أرضية مضيئة بلون المنطقة.
// بلا shot: مشي من البوابة إلى الاستقبال. اللقطات الثابتة: /preview3d.html?shot=gate | reception
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

// Blender (X شرقًا، Y شمالًا، Z لأعلى) → three (x، y لأعلى، z جنوبًا)
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y)
const F = 0.15 // منسوب أرضية الدور الأرضي

const C = {
  ink: '#0F1416', n1: '#16202B', n2: '#1D2C3D', n3: '#22395A', n4: '#3A5577',
  yellow: '#F2C94C', z1: '#6CC296', z2: '#7FA9DE', z3: '#E1B04F', z4: '#F08A72',
}

// ───────── الخامات ─────────
type Look = {
  color: string
  grad?: [number, number, number, number] // [y0, y1, عامل الأسفل، عامل الأعلى]
  wash?: number // دفء مغسول من الأرض (الواجهة)
  rim?: number // لمعة الحافة نحو العين
  grid?: number // بلاط بالمتر
}

function gridTexture(): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 128, 128)
  g.fillStyle = '#9aa3ad'
  g.fillRect(0, 0, 128, 2)
  g.fillRect(0, 0, 2, 128)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}
const GRID = gridTexture()

function painted(look: Look): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ color: look.color })
  if (look.grid) {
    m.map = GRID.clone()
    m.map.repeat.set(1 / look.grid, 1 / look.grid)
    m.map.needsUpdate = true
  }
  const [y0, y1, lo, hi] = look.grad ?? [0, 4, 0.82, 1.08]
  m.onBeforeCompile = sh => {
    sh.uniforms.uGrad = { value: new THREE.Vector4(y0, y1, lo, hi) }
    sh.uniforms.uWash = { value: look.wash ?? 0 }
    sh.uniforms.uRim = { value: look.rim ?? 0.35 }
    sh.uniforms.uRimCol = { value: new THREE.Color(look.color).lerp(new THREE.Color('#9FB8D6'), 0.5) }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nuniform vec4 uGrad;\nuniform float uWash;\nuniform float uRim;\nuniform vec3 uRimCol;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix(uGrad.z, uGrad.w, smoothstep(uGrad.x, uGrad.y, vWPos.y));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
        totalEmissiveRadiance += uRimCol * rim * uRim * 0.35;
        totalEmissiveRadiance += vec3(0.95, 0.72, 0.30) * uWash * (1.0 - smoothstep(0.0, 9.0, vWPos.y)) * diffuseColor.rgb;`)
  }
  return m
}

const glow = (hex: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false })

function patternTexture(kind: 'flowers' | 'diamonds'): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  if (kind === 'flowers') {
    g.fillStyle = '#8A3040'
    g.fillRect(0, 0, 256, 256)
    for (const [x, y] of [[40, 40], [168, 72], [104, 150], [220, 200], [30, 210], [150, 236]]) {
      g.fillStyle = '#E9B7A8'
      for (let a = 0; a < 5; a++) {
        g.beginPath()
        g.arc(x + 11 * Math.cos(a * 1.2566), y + 11 * Math.sin(a * 1.2566), 8, 0, 7)
        g.fill()
      }
      g.fillStyle = '#F2C94C'
      g.beginPath()
      g.arc(x, y, 6, 0, 7)
      g.fill()
    }
  } else {
    g.fillStyle = '#FAFAF7'
    g.fillRect(0, 0, 256, 256)
    g.fillStyle = '#AE3F2A'
    for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 272; x += 32) {
      g.beginPath()
      g.moveTo(x, y - 7); g.lineTo(x + 7, y); g.lineTo(x, y + 7); g.lineTo(x - 7, y)
      g.fill()
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.repeat.set(kind === 'flowers' ? 4 : 5, kind === 'flowers' ? 4 : 5)
  return t
}

const tex = new THREE.TextureLoader()
function screen(file: string, k = 0.8, gltf = true): THREE.MeshBasicMaterial {
  const t = tex.load(`/models/tex/${file}.png`)
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = !gltf // إحداثيات UV في glTF مقلوبة عن مستويات three
  t.anisotropy = 8
  return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k) })
}

const EXT_GRAD: Look['grad'] = [0, 13, 1.0, 0.78]
const INT_GRAD: Look['grad'] = [F, F + 3.4, 0.72, 1.1]
const LOOKS: Record<string, () => THREE.Material> = {
  // الخارج
  stone: () => painted({ color: C.n4, grad: EXT_GRAD, wash: 0.7, rim: 0.45 }),
  stone_dark: () => painted({ color: C.n2, grad: EXT_GRAD, rim: 0.3 }),
  paver: () => painted({ color: C.n3, grid: 1.2, grad: [0, 1, 1, 1], rim: 0 }),
  sidewalk: () => painted({ color: C.n3, grid: 0.8, grad: [0, 1, 1, 1], rim: 0 }),
  asphalt: () => painted({ color: C.ink, rim: 0 }),
  sand: () => painted({ color: C.n1, rim: 0 }),
  earth: () => painted({ color: C.ink, rim: 0 }),
  fence: () => new THREE.MeshBasicMaterial({ color: '#2B3F55', transparent: true, opacity: 0.35, depthWrite: false }),
  // الداخل
  stone_int: () => painted({ color: C.n4, grad: INT_GRAD, rim: 0.5 }),
  terrazzo: () => painted({ color: C.n3, grid: 1.0, grad: [0, 1, 1, 1], rim: 0 }),
  walnut: () => painted({ color: '#7A5A44', grad: INT_GRAD, rim: 0.5 }),
  plaster: () => painted({ color: C.n3, grad: [0, 1, 1, 1], rim: 0.2 }),
  steel: () => painted({ color: '#8FA3B8', rim: 0.6 }),
  bronze: () => painted({ color: '#2A3442', rim: 0.5 }),
  black: () => painted({ color: C.ink, rim: 0.4 }),
  rubber: () => painted({ color: '#0B0F11', rim: 0.2 }),
  paint: () => painted({ color: '#B9C6D3', rim: 0.4 }),
  paint_dk: () => painted({ color: C.n1, rim: 0.4 }),
  tray: () => painted({ color: C.n3, rim: 0.5 }),
  line: () => painted({ color: '#8FA3B8', rim: 0 }),
  line_red: () => painted({ color: '#AE3F2A', rim: 0 }),
  leather: () => painted({ color: C.n3, rim: 0.4 }),
  mat: () => painted({ color: C.ink, rim: 0 }),
  smoke: () => painted({ color: '#B9C6D3' }),
  phone_frame: () => painted({ color: '#C9D3DE', rim: 0.8 }),
  glass: () => new THREE.MeshLambertMaterial({ color: C.n4, transparent: true, opacity: 0.45, depthWrite: false }),
  glass_int: () => new THREE.MeshLambertMaterial({ color: '#9FB8D6', transparent: true, opacity: 0.14, depthWrite: false }),
  glass_film: () => new THREE.MeshLambertMaterial({ color: C.n1, transparent: true, opacity: 0.9 }),
  phone_glass: () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.06, depthWrite: false }),
  // المضيء
  led: () => glow('#FFF1C9', 0.9),
  led_soft: () => glow(C.yellow, 1.1),
  led_cool: () => glow('#DCE8FF', 1.3),
  name_glow: () => glow(C.yellow, 1.6),
  red_led: () => glow(C.z4, 1.4),
  green_led: () => glow(C.z1, 1.3),
  blue_led: () => glow(C.z2, 1.3),
  booth_screen: () => glow('#7FA9DE', 0.8),
  // النوافذ: ثلثها أصفر دافئ، والبقية كحلي معتم
  win_warm: () => glow(C.n2, 0.9), // النوافذ المضاءة تُرسم في المشهد (4–5 فقط)
  win_soft: () => glow(C.n3, 0.9),
  win_dark: () => glow(C.n2, 0.9),
  win_soc: () => glow(C.n4, 0.6),
  // الشاشات واللوحات (رسم HTML)
  phone_screen: () => screen('phone_lock', 1.0),
  reception_screen: () => screen('reception_screen'),
  xray_screen: () => screen('xray_screen'),
  control_wall: () => screen('control_wall', 1.1),
  sign_lobby: () => screen('sign_lobby', 0.85),
  sign_door: () => screen('sign_door', 0.85),
  sign_reception: () => screen('sign_reception', 0.9),
  ch_eyes: () => screen('printer_eyes', 1.0),
  // الشخصيتان بألوان reference/characters.html
  ch_beige: () => painted({ color: '#D8CDB4', grad: [0, 1, 1, 1], rim: 0.35 }),
  ch_beige_dk: () => painted({ color: '#BBAE90', grad: [0, 1, 1, 1] }),
  ch_gold: () => painted({ color: C.yellow, grad: [0, 1, 1, 1], rim: 0.6 }),
  ch_brass: () => painted({ color: '#C59A4A', grad: [0, 1, 1, 1], rim: 0.6 }),
  ch_cheek: () => painted({ color: C.z4, grad: [0, 1, 1, 1], rim: 0 }),
  ch_paper: () => painted({ color: '#FAFAF7', grad: [0, 1, 1, 1], rim: 0 }),
  ch_slot: () => painted({ color: '#1B2226', grad: [0, 1, 1, 1] }),
  ch_cream: () => painted({ color: '#E8D9B0', grad: [0, 1, 1, 1], rim: 0.3 }),
  ch_black: () => painted({ color: '#14181A', grad: [0, 1, 1, 1], rim: 0.4 }),
  ch_wood: () => painted({ color: '#7A4B2A', grad: [F, F + 2.2, 0.85, 1.08], rim: 0.45 }),
  ch_wood_dk: () => painted({ color: '#54301A', grad: [0, 1, 1, 1] }),
  ch_porcelain: () => painted({ color: '#FAFAF7', grad: [0, 1, 1, 1] }),
  ch_shayla: () => { const m = painted({ color: '#ffffff', grad: [0, 1, 1, 1], rim: 0.3 }); m.map = patternTexture('flowers'); m.side = THREE.DoubleSide; return m },
  ch_shmagh: () => { const m = painted({ color: '#ffffff', grad: [0, 1, 1, 1], rim: 0.3 }); m.map = patternTexture('diamonds'); m.side = THREE.DoubleSide; return m },
}
const cache = new Map<string, THREE.Material>()
function lookFor(name: string, fallback: string): THREE.Material {
  const key = name.replace(/\.\d+$/, '')
  if (!cache.has(key)) {
    const f = LOOKS[key]
    // النماذج المستوردة (أشجار، نباتات، كاميرات، مقاعد): ألوان مرسومة حسب نوعها
    cache.set(key, f ? f() : painted({ color: /leaf|leaves|tree|shrub|plant|bark|branch/i.test(fallback + key) ? '#2F5D57' : C.n4, rim: 0.3 }))
  }
  return cache.get(key)!
}


// ───────── المشهد ─────────
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.setSize(innerWidth, innerHeight)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.15
document.body.appendChild(renderer.domElement)

const scene = new THREE.Scene()
scene.background = new THREE.Color(C.ink)

function radial(stops: [number, string][]): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')!
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (const [o, col] of stops) g.addColorStop(o, col)
  x.fillStyle = g
  x.fillRect(0, 0, 256, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function sky() {
  // قبة سماء كحلية متدرجة
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#0B1226') }, mid: { value: new THREE.Color(C.n3) }, bot: { value: new THREE.Color(C.n1) } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 p;
      void main(){ float h = p.y; vec3 c = h > 0.0 ? mix(mid, top, pow(smoothstep(0.0, 0.7, h), 0.6)) : bot; gl_FragColor = vec4(c, 1.0); }`,
  })
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), m))
  // نجوم دائرية ناعمة متفاوتة الحجم واللمعان
  const n = 900
  const pos = new Float32Array(n * 3), size = new Float32Array(n), lum = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const u = Math.random() * Math.PI * 2, h = 0.1 + Math.random() * 0.9
    const r = Math.sqrt(1 - h * h)
    pos.set([Math.cos(u) * r * 550, h * 550, Math.sin(u) * r * 550], i * 3)
    size[i] = 1.5 + Math.random() ** 3 * 5.5
    lum[i] = 0.35 + 0.65 * Math.random()
  }
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  sg.setAttribute('size', new THREE.BufferAttribute(size, 1))
  sg.setAttribute('lum', new THREE.BufferAttribute(lum, 1))
  const sm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: { dpr: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float size; attribute float lum; varying float vL; uniform float dpr;
      void main(){ vL = lum; gl_PointSize = size * dpr; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying float vL;
      void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); a *= a;
        gl_FragColor = vec4(vec3(0.92, 0.95, 1.0) * vL, a * vL); }`,
  })
  scene.add(new THREE.Points(sg, sm))
  // قمر أصغر بهالة تتلاشى تدريجيًا
  // هالة صغيرة تتلاشى إلى الصفر تدريجيًا (منحنى أُسّي، بلا حافة)
  const stops: [number, string][] = []
  for (let i = 0; i <= 12; i++) {
    const r = i / 12
    stops.push([r, `rgba(255,236,190,${(0.38 * Math.exp(-5.5 * r) * (1 - r * r)).toFixed(4)})`])
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radial(stops), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
  }))
  halo.scale.setScalar(60)
  const disc = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radial([[0, '#FFF8E6'], [0.85, '#FBEFCF'], [0.97, 'rgba(251,239,207,.6)'], [1, 'rgba(251,239,207,0)']]),
    fog: false, depthWrite: false, transparent: true,
  }))
  disc.scale.setScalar(22)
  for (const o of [halo, disc]) {
    o.position.copy(v(70, 258, 268))
    scene.add(o)
  }
}
sky()

scene.add(new THREE.HemisphereLight('#4E6A92', C.n1, 2.3))
scene.add(new THREE.AmbientLight(C.n3, 1.2))
const moonLight = new THREE.DirectionalLight('#9FB8D6', 0.7)
moonLight.position.copy(v(70, 258, 268))
scene.add(moonLight)

// خطوط أرضية مضيئة بلون المنطقة (§12)
function strip(x0: number, y0: number, x1: number, y1: number, z: number, hex: string, h = 0.025) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), h, Math.abs(y1 - y0)), glow(hex, 1.5))
  m.position.copy(v((x0 + x1) / 2, (y0 + y1) / 2, z + h / 2))
  scene.add(m)
}
for (const [x0, y0, x1, y1] of [[-7.88, -5.88, 8.88, 0.88], [-2.88, -9.88, 8.88, -6.12], [0.12, -13.88, 5.88, -10.12]]) {
  strip(x0, y0, x1, y0 + 0.03, F, C.z1)
  strip(x0, y1 - 0.03, x1, y1, F, C.z1)
  strip(x0, y0, x0 + 0.03, y1, F, C.z1)
  strip(x1 - 0.03, y0, x1, y1, F, C.z1)
}
strip(-7.9, 3.85, 11.9, 3.88, F, C.z3)              // الممر الداخلي خلف البوابات (Z3)
strip(-1.0, 1.12, 5.0, 1.15, F, C.z3)
strip(-8.1, -4.9, -7.92, -3.1, F, C.z2, 0.008)      // عتبة باب ممر الزوار (Z2)
strip(9.15, -13.9, 9.18, 0.9, F, C.z4)              // غرفة التحكم (Z4)
// خطوط تقود: الأخضر من الفحص إلى المكتب، والأصفر إلى البوابات الدوارة، والأزرق إلى باب ممر الزوار
strip(2.97, -5.9, 3.03, -2.72, F, C.z1, 0.006)
strip(2.97, -2.78, 5.6, -2.72, F, C.z1, 0.006)
strip(5.27, -5.6, 5.33, 0.7, F, C.z3, 0.006)
strip(2.0, 0.64, 5.33, 0.7, F, C.z3, 0.006)
strip(-7.7, -4.03, 5.3, -3.97, F, C.z2, 0.006)
for (const x of [1.55, 4.45]) strip(x - 0.03, -29.8, x + 0.03, -16.9, 0, C.z1, 0.01) // من البوابة إلى المدخل

// إنارة موضعية قليلة (حية، بلا ظلال)
function point(x: number, y: number, z: number, hex: string, k: number, d: number) {
  const l = new THREE.PointLight(hex, k, d, 1.6)
  l.position.copy(v(x, y, z))
  scene.add(l)
}
point(3, -15.4, 3.9, '#FFD98A', 22, 12)    // سقف البوابة الحجرية
point(3, -12, 3.2, '#FFE6B0', 8, 7)        // البهو العازل
point(-1.5, -12, 3.0, '#FFD98A', 5, 5)     // خزائن الأمانات (تُرى من الساحة)
point(7.5, -12, 3.0, '#FFD98A', 5, 5)      // نقطة الحراسة
point(0, -2.5, 3.2, '#CFE0FF', 6, 14)      // الردهة
point(-14, -20, 1.0, '#FFD98A', 18, 24)    // غسل الواجهة من الساحة (غربًا)
point(18, -20, 1.0, '#FFD98A', 18, 24)     // وشرقًا
point(8.2, -2.75, F + 2.9, '#FFD08A', 6, 5) // غسل دافئ للجدار خلف الاستقبال
// إضاءة دافئة على المكتب وأم ورق من السقف
const deskLight = new THREE.SpotLight('#FFD9A0', 9, 9, 0.8, 0.9, 1.4)
deskLight.position.copy(v(4.4, -2.75, F + 3.3))
deskLight.target.position.copy(v(6.6, -2.75, F + 0.6))
scene.add(deskLight, deskLight.target)

// بقعة ضوء دافئ من المدخل على أرض الساحة
const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshBasicMaterial({
  map: radial([[0, 'rgba(255,214,130,.55)'], [0.45, 'rgba(255,200,110,.18)'], [1, 'rgba(255,200,110,0)']]),
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
}))
pool.rotation.x = -Math.PI / 2
pool.position.copy(v(3, -17.6, 0.02))
scene.add(pool)

// نوافذ مضاءة بدفء في الطابق الثاني (خلف الزجاج)، والبقية كحلية
const bay = 36.8 / 14
for (const k of [6, 7, 9]) {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(bay - 0.75, 2.9), new THREE.MeshBasicMaterial({
    map: radial([[0, '#FFE2A0'], [0.6, '#F2C94C'], [1, '#C9922F']]), toneMapped: false,
  }))
  w.position.copy(v(-18.4 + (k + 0.5) * bay, -12.7, 10.0))
  scene.add(w)
}

// خلفية الاستقبال على الجدار الشرقي خلف أم ورق مباشرة: لوح، شاشات مضيئة، ولوحة «رَصين»
const backdrop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.1, 2.8), painted({ color: '#2C4566', grad: [F, F + 3.2, 0.75, 1.1], rim: 0.4 }))
backdrop.position.copy(v(8.82, -2.75, F + 1.55))
scene.add(backdrop)
const wall = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.65), screen('control_wall', 1.15, false))
wall.rotation.y = -Math.PI / 2
wall.position.copy(v(8.755, -2.75, F + 1.95))
scene.add(wall)
const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.73, 2.03), painted({ color: C.ink, rim: 0.5 }))
bezel.position.copy(v(8.79, -2.75, F + 1.95))
scene.add(bezel)

// الكشاف: مخروط أصفر ناعم يتبع النظر
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.05, 900)
const torch = new THREE.SpotLight('#FFE3A0', 30, 24, 0.4, 0.9, 1.2)
camera.add(torch)
torch.position.set(0, -0.15, 0)
torch.target.position.set(0, -0.3, -1)
camera.add(torch.target)
scene.add(camera)

type Shot = { pos: THREE.Vector3; at: THREE.Vector3; fov: number }
const SHOTS: Record<string, Shot> = {
  gate: { pos: v(3, -31.4, 1.65), at: v(3, -14, 5.6), fov: 68 },
  reception: { pos: v(3.35, -2.75, F + 1.65), at: v(6.2, -2.75, F + 1.1), fov: 66 },
}
const shotName = new URLSearchParams(location.search).get('shot')
const shot = SHOTS[shotName ?? 'gate'] ?? SHOTS.gate
camera.position.copy(shot.pos)
camera.fov = shot.fov
camera.updateProjectionMatrix()
scene.fog = new THREE.FogExp2(C.n2, 0.009)

// الداخل والخارج: الكشاف والضباب يتبدلان بلطف حسب الموضع (المبنى يبدأ عند Y=-14 والبوابة الحجرية -16.2)
function ambience() {
  const y = -camera.position.z
  const inside = THREE.MathUtils.smoothstep(y, -16.5, -13.5)
  torch.intensity = THREE.MathUtils.lerp(30, 8, inside)
  ;(scene.fog as THREE.FogExp2).density = THREE.MathUtils.lerp(0.009, 0.02, inside)
}

// ───────── النظر: سحب الإصبع أو الفأرة، والجيروسكوب على الجوال ─────────
const dir = shot.at.clone().sub(shot.pos).normalize()
const look = { yaw: Math.atan2(-dir.x, -dir.z), pitch: Math.asin(dir.y), gYaw: 0, gPitch: 0, uYaw: 0 }
const LIM = THREE.MathUtils.degToRad(75)
let drag: { x: number; y: number; moved: number } | null = null
const el = renderer.domElement
el.addEventListener('pointerdown', e => {
  drag = { x: e.clientX, y: e.clientY, moved: 0 }
  el.setPointerCapture(e.pointerId)
  enableGyro()
})
el.addEventListener('pointermove', e => {
  if (!drag) return
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y
  look.uYaw += dx * 0.005
  look.pitch = THREE.MathUtils.clamp(look.pitch + dy * 0.005, -LIM, LIM)
  drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) }
})
el.addEventListener('pointerup', () => {
  if (drag && drag.moved < 8) tap()
  drag = null
})
let gyroBase: { a: number; b: number } | null = null
let gyroOn = false
function enableGyro() {
  if (gyroOn) return
  gyroOn = true
  const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
  const start = () => addEventListener('deviceorientation', e => {
    if (e.alpha == null || e.beta == null) return
    gyroBase ??= { a: e.alpha, b: e.beta }
    look.gYaw = THREE.MathUtils.degToRad(e.alpha - gyroBase.a)
    look.gPitch = THREE.MathUtils.degToRad(e.beta - gyroBase.b)
  })
  // iOS يطلب الإذن داخل نقرة؛ من ترفض يبقى لها السحب
  if (D.requestPermission) D.requestPermission().then(r => { if (r === 'granted') start() }).catch(() => {})
  else start()
}

// ───────── المشي: من البوابة إلى الاستقبال على مسار الزائر ─────────
// المسار من building.json: البوابة (1) ← الساحة ← البهو العازل ← بوابة المعادن ← فتحة الردهة ← المكتب
const PATH = [[3, -31.4], [3, -16.8], [3, -12.0], [3, -10.3], [2.2, -8.7], [2.2, -7.3], [3, -5.6], [3, -3.6], [3.35, -2.75]]
  .map(([x, y]) => new THREE.Vector2(x, y))
const lens = PATH.slice(1).map((p, i) => p.distanceTo(PATH[i]))
const total = lens.reduce((a, b) => a + b, 0)
const SPEED = 1.25 // م/ث، مشي هادئ
const walk = { on: false, s: 0, done: false }
const hint = document.createElement('div')
hint.style.cssText = 'position:fixed;top:max(14px,env(safe-area-inset-top));left:0;right:0;text-align:center;font:14px system-ui,sans-serif;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.9);pointer-events:none;transition:opacity .6s'
document.body.appendChild(hint)
function say(t: string) { hint.textContent = t; hint.style.opacity = t ? '1' : '0' }
if (!shotName) say('المسي الشاشة لتمشي، واسحبي أو حرّكي جوالك لتنظري حولك')
function tap() {
  if (shotName) return
  if (walk.done) { walk.s = 0; walk.done = false; look.uYaw = 0 }
  walk.on = !walk.on
  say(walk.on ? '' : 'متوقفة. المسي لتكملي')
}
function along(s: number): { p: THREE.Vector2; heading: number } {
  let i = 0
  while (i < lens.length - 1 && s > lens[i]) { s -= lens[i]; i++ }
  const a = PATH[i], b = PATH[i + 1]
  const p = a.clone().lerp(b, Math.min(1, s / lens[i]))
  return { p, heading: Math.atan2(-(b.x - a.x), b.y - a.y) } // yaw في three: النظر نحو b
}
let heading = look.yaw
function stepWalk(dt: number) {
  if (walk.on && !walk.done) {
    walk.s = Math.min(total, walk.s + SPEED * dt)
    if (walk.s >= total) { walk.done = true; walk.on = false; say('وصلتِ إلى الاستقبال. المسي للإعادة') }
  }
  const { p, heading: h } = along(walk.s)
  // في آخر المسار تلتفت نحو المكتب (شرقًا)
  const target = walk.done || walk.s > total - 0.05 ? -Math.PI / 2 : h
  let d = target - heading
  d = Math.atan2(Math.sin(d), Math.cos(d))
  heading += d * Math.min(1, dt * 2.5)
  const yB = p.y
  const floor = THREE.MathUtils.smoothstep(yB, -16.3, -16.0) * F // صعود عتبة المدخل
  camera.position.copy(v(p.x, yB, floor + 1.65 + Math.sin(walk.s * 5.2) * (walk.on ? 0.012 : 0)))
  look.yaw = heading
}

const composer = new EffectComposer(renderer)
composer.addPass(new RenderPass(scene, camera))
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.38, 0.45, 0.9))
composer.addPass(new OutputPass())

const draco = new DRACOLoader().setDecoderPath('/draco/')
new GLTFLoader().setDRACOLoader(draco).load('/models/rasin.glb', gltf => {
  const root = gltf.scene
  root.traverse(o => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const src = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material
    mesh.material = lookFor(src?.name ?? '', o.name)
    if (o.name.startsWith('اسم_رصين') || o.name.startsWith('فتحة_رصين')) mesh.material = glow(C.yellow, 1.6)
  })
  scene.add(root)
  const word = root.getObjectByName('اسم_رصين')
  const fatha = root.getObjectByName('فتحة_رصين')
  const place = (o: THREE.Object3D | undefined, s: number, p: THREE.Vector3, rotY = 0) => {
    if (!o) return
    const c = o.clone()
    c.scale.multiplyScalar(s)
    c.position.set(0, 0, 0)
    const g = new THREE.Group()
    g.add(c)
    g.position.copy(p)
    g.rotation.y = rotY
    scene.add(g)
  }
  // «رَصين» كبير مضيء على التاج الحجري فوق المدخل، يُرى من البوابة
  place(word, 1.3, v(3.0, -14.06, 11.75))
  place(fatha, 1.3, v(4.6, -14.06, 12.45))
  // لوحة «رَصين» مضيئة فوق الشاشات خلف أم ورق
  place(word, 0.3, v(8.76, -2.75, F + 2.5), -Math.PI / 2)
  place(fatha, 0.3, v(8.76, -2.75 - 1.25 * 0.3, F + 2.5 + 0.42 * 0.3), -Math.PI / 2)
  // نبتتان على طرفي الجدار خلفها (نسختان من نبات الردهة)
  // النبتة ثلاث عقد منفصلة (أصيص، تربة، أوراق) بنفس الموضع؛ تُنسخ معًا
  const parts = ['potted_plant_02_pot', 'potted_plant_02_dirt', 'potted_plant_02_leaves']
    .map(n => root.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o)
  for (const y of [-1.35, -4.15]) {
    for (const part of parts) {
      const p = part.clone()
      p.position.copy(v(8.35, y, F))
      p.scale.multiplyScalar(1.3)
      scene.add(p)
    }
  }
  ;(window as unknown as { __ready: boolean }).__ready = true
})

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  composer.setSize(innerWidth, innerHeight)
})
const clock = new THREE.Clock()
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1)
  if (!shotName) stepWalk(dt)
  ambience()
  camera.rotation.set(look.pitch + look.gPitch, look.yaw + look.uYaw + look.gYaw, 0, 'YXZ')
  composer.render()
})
