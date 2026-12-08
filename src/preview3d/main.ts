// معاينة أسلوب CHANGES-4 §12 على هندسة Blender (public/models/rasin.glb) قبل دمجها في الموقع.
// عالم مرسوم كحلي: ألوان مسطحة متدرجة، ضباب، كشاف أصفر، وخطوط أرضية مضيئة بلون المنطقة.
// اللقطات: /preview3d.html?shot=gate | reception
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
function screen(file: string, k = 0.8): THREE.MeshBasicMaterial {
  const t = tex.load(`/models/tex/${file}.png`)
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = false // إحداثيات UV في glTF
  t.anisotropy = 8
  return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k) })
}

const EXT_GRAD: Look['grad'] = [0, 13, 1.0, 0.78]
const INT_GRAD: Look['grad'] = [F, F + 3.4, 0.72, 1.1]
const LOOKS: Record<string, () => THREE.Material> = {
  // الخارج
  stone: () => painted({ color: '#4A6A8F', grad: EXT_GRAD, wash: 1.3, rim: 0.6 }),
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
  win_warm: () => glow(C.yellow, 1.0),
  win_soft: () => glow(C.n3, 0.9),
  win_dark: () => glow(C.n2, 0.9),
  win_soc: () => glow(C.n4, 0.6),
  // الشاشات واللوحات (رسم HTML)
  phone_screen: () => screen('phone_lock', 1.0),
  reception_screen: () => screen('reception_screen'),
  xray_screen: () => screen('xray_screen'),
  control_wall: () => screen('control_wall', 0.9),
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
renderer.toneMappingExposure = 1.25
document.body.appendChild(renderer.domElement)

const scene = new THREE.Scene()
scene.background = new THREE.Color(C.ink)

function sky() {
  // قبة سماء كحلية متدرجة، ونجوم، وقمر بهالة
  const g = new THREE.SphereGeometry(600, 32, 16)
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#0B1226') }, mid: { value: new THREE.Color(C.n3) }, bot: { value: new THREE.Color(C.n1) } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 p;
      void main(){ float h = p.y; vec3 c = h > 0.0 ? mix(mid, top, pow(smoothstep(0.0, 0.7, h), 0.6)) : bot; gl_FragColor = vec4(c, 1.0); }`,
  })
  scene.add(new THREE.Mesh(g, m))
  const n = 1400
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const u = Math.random() * Math.PI * 2, h = 0.08 + Math.random() * 0.92
    const r = Math.sqrt(1 - h * h)
    pos.set([Math.cos(u) * r * 550, h * 550, Math.sin(u) * r * 550], i * 3)
  }
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#E6EEFF', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })))
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')!
  const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128)
  gr.addColorStop(0, 'rgba(255,246,220,1)'); gr.addColorStop(0.22, 'rgba(255,246,220,1)')
  gr.addColorStop(0.26, 'rgba(242,201,76,.35)'); gr.addColorStop(1, 'rgba(242,201,76,0)')
  x.fillStyle = gr
  x.fillRect(0, 0, 256, 256)
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), fog: false, toneMapped: false, depthWrite: false }))
  moon.scale.setScalar(110)
  moon.position.copy(v(150, 420, 300))
  scene.add(moon)
}
sky()

scene.add(new THREE.HemisphereLight('#6F86A6', '#1D2C3D', 2.6))
scene.add(new THREE.AmbientLight('#3B4A5E', 1.3))
const moonLight = new THREE.DirectionalLight('#9FB8D6', 0.9)
moonLight.position.copy(v(150, 420, 300))
scene.add(moonLight)

// خطوط أرضية مضيئة بلون المنطقة (§12)
function strip(x0: number, y0: number, x1: number, y1: number, z: number, hex: string, h = 0.025) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), h, Math.abs(y1 - y0))
  const m = new THREE.Mesh(g, glow(hex, 1.5))
  m.position.copy(v((x0 + x1) / 2, (y0 + y1) / 2, z + h / 2))
  scene.add(m)
}
function strips() {
  for (const [x0, y0, x1, y1] of [[-7.88, -5.88, 8.88, 0.88], [-2.88, -9.88, 8.88, -6.12], [0.12, -13.88, 5.88, -10.12]]) {
    strip(x0, y0, x1, y0 + 0.03, F, C.z1); strip(x0, y1 - 0.03, x1, y1, F, C.z1)
    strip(x0, y0, x0 + 0.03, y1, F, C.z1); strip(x1 - 0.03, y0, x1, y1, F, C.z1)
  }
  strip(-7.9, 3.85, 11.9, 3.88, F, C.z3)   // الممر الداخلي خلف البوابات (Z3)
  strip(-1.0, 1.12, 5.0, 1.15, F, C.z3)
  strip(-8.1, -4.9, -7.92, -3.1, F, C.z2, 0.008) // عتبة باب ممر الزوار (Z2)
  strip(9.15, -13.9, 9.18, 0.9, F, C.z4)   // غرفة التحكم (Z4)
  for (const x of [1.55, 4.45]) strip(x - 0.03, -29.8, x + 0.03, -16.9, 0, C.z1, 0.01) // من البوابة إلى المدخل
}
strips()

// إنارة موضعية قليلة (حية، بلا ظلال)
function point(x: number, y: number, z: number, hex: string, k: number, d: number) {
  const l = new THREE.PointLight(hex, k, d, 1.6)
  l.position.copy(v(x, y, z))
  scene.add(l)
}
point(3, -15.2, 4.0, '#FFD98A', 14, 9)     // سقف البوابة الحجرية
point(3, -12, 3.2, '#FFE6B0', 6, 7)        // البهو العازل
point(3, -29.6, 3.0, '#FFD98A', 6, 8)      // عارضة البوابة (1)
point(0, -2.5, 3.2, '#CFE0FF', 8, 14)      // الردهة
point(-14, -20, 1.0, '#FFD98A', 30, 26)    // غسل الواجهة من الساحة (غربًا)
point(18, -20, 1.0, '#FFD98A', 30, 26)     // وشرقًا
point(5.4, -2.0, 2.9, '#FFD98A', 2.5, 4)   // فوق أم ورق

// الكشاف: مخروط أصفر ناعم يتبع النظر
const camera = new THREE.PerspectiveCamera(78, innerWidth / innerHeight, 0.05, 900)
const torch = new THREE.SpotLight(C.yellow, 45, 24, 0.38, 0.85, 1.2)
camera.add(torch)
torch.position.set(0, -0.15, 0)
torch.target.position.set(0, -0.35, -1)
camera.add(torch.target)
scene.add(camera)

const SHOTS: Record<string, { pos: THREE.Vector3; at: THREE.Vector3; fog: number }> = {
  gate: { pos: v(3, -34.2, 1.65), at: v(3, -14, 6.4), fog: 0.010 },
  reception: { pos: v(3.4, -4.3, F + 1.65), at: v(6.3, -1.6, F + 1.25), fog: 0.025 },
}
const shot = SHOTS[new URLSearchParams(location.search).get('shot') ?? 'gate'] ?? SHOTS.gate
camera.position.copy(shot.pos)
camera.lookAt(shot.at)
scene.fog = new THREE.FogExp2(C.n2, shot.fog)

const composer = new EffectComposer(renderer)
composer.addPass(new RenderPass(scene, camera))
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.4, 0.4, 0.92)
composer.addPass(bloom)
composer.addPass(new OutputPass())

const draco = new DRACOLoader().setDecoderPath('/draco/')
new GLTFLoader().setDRACOLoader(draco).load('/models/rasin.glb', gltf => {
  const root = gltf.scene
  let crown: THREE.Object3D | null = null
  root.traverse(o => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const src = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material
    const name = src?.name ?? ''
    mesh.material = lookFor(name, o.name)
    if (o.name.startsWith('اسم_رصين') || o.name.startsWith('فتحة_رصين')) {
      mesh.material = glow(C.yellow, 1.6)
      if (o.name.startsWith('اسم_رصين')) crown = o
    }
  })
  scene.add(root)
  // «رَصين» كبير مضيء على التاج الحجري فوق المدخل، يُرى من البوابة
  if (crown) {
    const big = (crown as THREE.Object3D).clone()
    const fatha = root.getObjectByName('فتحة_رصين')?.clone()
    const s = 1.3
    for (const [o, x, z] of [[big, 3.0, 11.75], [fatha, 4.6, 12.45]] as const) {
      if (!o) continue
      o.scale.multiplyScalar(s)
      o.position.copy(v(x, -14.06, z))
      scene.add(o)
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
renderer.setAnimationLoop(() => composer.render())
