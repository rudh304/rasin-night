// مدخل الغرفة: ممر ليلي قصير بأسلوب الاستقبال (CHANGES-4 §12)، في آخره باب.
// مشهد واحد يُعاد لكل غرفة؛ يتغير اسمها ورقم الفصل ولون المنطقة فقط. لا مشي ولا أدلة.
// نقرة على الباب: ينفتح ويخرج ضوء المنطقة، وتتقدم الكاميرا، ثم onDone. نقرة ثانية تتخطى.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { C, glow, painted, radial } from './look'

export interface EntranceOpts {
  name: string
  /** «الفصل ٢»، أو سطر الغرفة حين لا فصل لها */
  sub: string
  zone: string
  reduced: boolean
}

const EYE = 1.6
const START = 4.4 // بعد العين عن الباب
const W = 2.6, H = 3.2, L = 9
const DOOR_W = 1.1, DOOR_H = 2.3
const LIM_YAW = THREE.MathUtils.degToRad(70), LIM_PITCH = THREE.MathUtils.degToRad(40)
/** مدة الانفتاح كاملة (ث): الباب ثم التقدم ثم الضوء */
const OPEN = 2.4

const box = (w: number, h: number, d: number, m: THREE.Material, r = 0.02) =>
  new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m)

/** لوحة الاسم فوق الباب: اسم الغرفة، وتحته رقم الفصل بلون المنطقة */
async function signTexture(name: string, sub: string, zone: string) {
  try { await document.fonts?.load('700 60px Alexandria') } catch { /* الخط الاحتياطي */ }
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = C.n1
  g.fillRect(0, 0, 1024, 256)
  g.fillStyle = zone
  g.fillRect(0, 236, 1024, 20)
  g.direction = 'rtl'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#EEF3F8'
  let size = 74
  do g.font = `700 ${size}px Alexandria, sans-serif`; while (g.measureText(name).width > 940 && (size -= 4) > 30)
  g.fillText(name, 512, 100)
  g.fillStyle = zone
  g.font = '600 46px Alexandria, sans-serif'
  g.fillText(sub, 512, 190)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export class EntranceEngine {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(66, 1, 0.05, 80)
  private composer: EffectComposer
  private bloom: UnrealBloomPass
  private hinge = new THREE.Group()
  private door = new THREE.Group()
  private beyond: THREE.Mesh
  private spill: THREE.PointLight
  private pool: THREE.Mesh
  private led: THREE.MeshBasicMaterial
  private yaw = 0
  private pitch = 0
  private gyro = { q: new THREE.Quaternion(), on: false, base: null as number | null, yaw: 0, pitch: 0, p0: 0 }
  private onOrientRef = (e: DeviceOrientationEvent) => this.onOrient(e)
  private opening = -1
  private finished = false
  private last = 0
  private disposers: (() => void)[] = []

  constructor(private canvas: HTMLCanvasElement, private opts: EntranceOpts, private ev: { onDoor: () => void; onDone: () => void }) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    this.camera.rotation.order = 'YXZ'
    this.camera.position.set(0, EYE, START)
    this.scene.background = new THREE.Color(C.ink)
    this.scene.fog = new THREE.FogExp2(C.n1, 0.05)
    this.scene.add(new THREE.HemisphereLight('#4E6A92', C.n1, 2.0), new THREE.AmbientLight(C.n3, 1.1))
    // الكشاف الأصفر نفسه، مربوط بالعين
    const torch = new THREE.SpotLight('#FFE3A0', 8, 14, 0.42, 0.9, 1.2)
    torch.position.set(0, -0.15, 0)
    torch.target.position.set(0, -0.3, -1)
    this.camera.add(torch, torch.target)
    this.scene.add(this.camera)

    const zone = new THREE.Color(opts.zone)
    this.led = glow(C.z4, 1.4)
    this.spill = new THREE.PointLight(zone, 0, 9, 1.4)
    this.spill.position.set(0, 1.3, -0.4)
    this.scene.add(this.spill)
    this.beyond = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), new THREE.MeshBasicMaterial({ color: zone.clone().multiplyScalar(0.05), toneMapped: false }))
    this.beyond.position.set(0, DOOR_H / 2, -0.12)
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), new THREE.MeshBasicMaterial({
      map: radial([[0, `rgba(255,255,255,.7)`], [0.5, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]),
      color: zone, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    }))
    this.pool.rotation.x = -Math.PI / 2
    this.pool.position.set(0, 0.012, 1.0)
    this.scene.add(this.beyond, this.pool)

    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.5, 0.85)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
    this.bindInput()
  }

  async load() {
    this.build(await signTexture(this.opts.name, this.opts.sub, this.opts.zone))
    this.resize()
    this.last = performance.now()
    this.renderer.setAnimationLoop(t => this.frame(t))
  }

  /** الممر: الباب في z=0، والعين تنظر شمالًا (-z) */
  private build(sign: THREE.Texture) {
    const s = this.scene
    const zone = this.opts.zone
    const wall = painted({ color: C.n4, grad: [0, H, 0.72, 1.1], rim: 0.5 })
    const floor = painted({ color: C.n3, grid: 1.0, grad: [0, 1, 1, 1], rim: 0 })
    const ceil = painted({ color: C.n3, grad: [0, 1, 1, 1], rim: 0.2 })
    const walnut = painted({ color: '#7A5A44', grad: [0, H, 0.72, 1.1], rim: 0.5 })
    const bronze = painted({ color: '#2A3442', rim: 0.5 })
    const steel = painted({ color: '#8FA3B8', rim: 0.6 })
    const black = painted({ color: C.ink, rim: 0.4 })

    const f = box(W, 0.1, L, floor, 0)
    f.position.set(0, -0.05, L / 2 - 0.2)
    const c = box(W, 0.1, L, ceil, 0)
    c.position.set(0, H + 0.05, L / 2 - 0.2)
    s.add(f, c)
    for (const sx of [-1, 1]) {
      const w = box(0.2, H, L, wall, 0)
      w.position.set(sx * (W / 2 + 0.1), H / 2, L / 2 - 0.2)
      // إزار خشبي وحافة سوداء تلتقط الضوء، وخط المنطقة المضيء على الأرض
      const wain = box(0.04, 1.0, L, walnut)
      wain.position.set(sx * (W / 2 - 0.02), 0.6, L / 2 - 0.2)
      const base = box(0.05, 0.1, L, black)
      base.position.set(sx * (W / 2 - 0.03), 0.05, L / 2 - 0.2)
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, L - 0.4), glow(zone, 1.5))
      strip.position.set(sx * (W / 2 - 0.22), 0.01, L / 2)
      s.add(w, wain, base, strip)
      // أعمدة رفيعة تقسم الجدار، كل مترين
      for (let z = 1.6; z < L - 1; z += 2.2) {
        const p = box(0.08, H, 0.22, bronze)
        p.position.set(sx * (W / 2 - 0.04), H / 2, z)
        s.add(p)
      }
    }
    // جدار الباب
    const side = (W - DOOR_W - 0.3) / 2
    for (const sx of [-1, 1]) {
      const p = box(side, H, 0.2, wall, 0)
      p.position.set(sx * (DOOR_W / 2 + 0.15 + side / 2), H / 2, -0.1)
      s.add(p)
    }
    const lintel = box(DOOR_W + 0.3, H - DOOR_H - 0.1, 0.2, wall, 0)
    lintel.position.set(0, (H + DOOR_H + 0.1) / 2, -0.1)
    s.add(lintel)
    // الإطار
    for (const sx of [-1, 1]) {
      const j = box(0.12, DOOR_H + 0.1, 0.26, bronze)
      j.position.set(sx * (DOOR_W / 2 + 0.06), (DOOR_H + 0.1) / 2, -0.06)
      s.add(j)
    }
    const head = box(DOOR_W + 0.24, 0.12, 0.26, bronze)
    head.position.set(0, DOOR_H + 0.06, -0.06)
    s.add(head)

    // الضلفة: تدور حول مفصلها الأيسر نحو الداخل
    this.hinge.position.set(-DOOR_W / 2, 0, -0.06)
    s.add(this.hinge)
    this.door.position.set(DOOR_W / 2, DOOR_H / 2, 0)
    this.hinge.add(this.door)
    this.door.add(box(DOOR_W - 0.02, DOOR_H - 0.02, 0.06, walnut, 0.015))
    for (const y of [0.45, -0.35]) {
      const panel = box(DOOR_W - 0.34, y > 0 ? 0.7 : 0.9, 0.02, painted({ color: '#6A4C38', rim: 0.6 }), 0.008)
      panel.position.set(0, y, 0.035)
      this.door.add(panel)
    }
    const handle = box(0.04, 0.32, 0.05, steel, 0.015)
    handle.position.set(DOOR_W / 2 - 0.16, 0, 0.07)
    this.door.add(handle)

    // القارئ بجانب الباب: ضوؤه أحمر ثم أخضر
    const reader = box(0.14, 0.22, 0.05, black, 0.012)
    reader.position.set(DOOR_W / 2 + 0.32, 1.2, 0.03)
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.01), this.led)
    led.position.set(DOOR_W / 2 + 0.32, 1.27, 0.06)
    s.add(reader, led)

    // لوحة الاسم مضيئة فوق الباب
    const plate = box(1.7, 0.45, 0.05, black, 0.015)
    plate.position.set(0, DOOR_H + 0.42, 0.03)
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: sign, toneMapped: false, color: new THREE.Color(0.95, 0.95, 0.95) }))
    face.position.set(0, DOOR_H + 0.42, 0.06)
    s.add(plate, face)

    // إنارة السقف: ألواح دافئة وضوء خافت تحت كل منها
    for (const z of [0.9, 3.4, 6.2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.3), glow('#FFF1C9', 0.9))
      p.position.set(0, H - 0.01, z)
      const l = new THREE.PointLight('#FFD9A0', z < 1 ? 5 : 4, 5, 1.6)
      l.position.set(0, H - 0.3, z)
      s.add(p, l)
    }
    // بقعة دافئة أمام الباب
    const warm = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({
      map: radial([[0, 'rgba(255,214,130,.35)'], [1, 'rgba(255,200,110,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }))
    warm.rotation.x = -Math.PI / 2
    warm.position.set(0, 0.006, 1.0)
    s.add(warm)
  }

  /** الانفتاح؛ والنقرة الثانية تتخطاه */
  open() {
    if (this.finished) return
    if (this.opening >= 0 || this.opts.reduced) return this.finish()
    this.opening = 0
    this.led.color.set(C.z1).multiplyScalar(1.4)
  }

  private finish() {
    if (this.finished) return
    this.finished = true
    this.ev.onDone()
  }

  private bindInput() {
    const c = this.canvas
    let drag: { x: number; y: number; moved: number } | null = null
    const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; c.setPointerCapture?.(e.pointerId) }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      drag.moved += Math.abs(dx) + Math.abs(dy)
      drag.x = e.clientX
      drag.y = e.clientY
      const k = 2.4 / Math.max(c.clientHeight, 1)
      this.yaw = THREE.MathUtils.clamp(this.yaw + dx * k, -LIM_YAW, LIM_YAW)
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * k, -LIM_PITCH, LIM_PITCH)
    }
    const up = (e: PointerEvent) => {
      const d = drag
      drag = null
      if (!d || d.moved > 10) return
      this.enableGyro()
      if (this.hitDoor(e.clientX, e.clientY)) this.ev.onDoor()
    }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', () => { drag = null })
    this.disposers.push(() => {
      c.removeEventListener('pointerdown', down)
      c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerup', up)
    })
  }

  private ray = new THREE.Raycaster()
  private hitDoor(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect()
    this.ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera)
    // الباب وإطاره ولوحته: هدف لمس سخي
    const hit = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Vector3())
    return !!hit && Math.abs(hit.x) < DOOR_W / 2 + 0.45 && hit.y > 0 && hit.y < DOOR_H + 0.8
  }

  /** داخل click أو pointerup (Safari يطلب الإذن داخل لمسة) */
  enableGyro() {
    if (this.gyro.on) return
    const D = (globalThis as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent
    if (!D || !matchMedia('(pointer: coarse)').matches) return
    const start = () => {
      if (this.gyro.on) return
      this.gyro.on = true
      window.addEventListener('deviceorientation', this.onOrientRef)
      this.disposers.push(() => window.removeEventListener('deviceorientation', this.onOrientRef))
    }
    if (!D.requestPermission) return start()
    D.requestPermission().then(r => { if (r === 'granted') start() }).catch(() => {})
  }

  private onOrient(e: DeviceOrientationEvent) {
    if (e.alpha == null || e.beta == null || e.gamma == null) return
    const d = THREE.MathUtils.degToRad
    const orient = d((screen.orientation?.angle ?? 0) as number)
    const q = this.gyro.q
    q.setFromEuler(new THREE.Euler(d(e.beta), d(e.alpha), -d(e.gamma), 'YXZ'))
    q.multiply(new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2))
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -orient))
    const ex = new THREE.Euler().setFromQuaternion(q, 'YXZ')
    // أول قراءة: يبقى الاتجاه الحالي، وكيفما أمسكت جوالها يبدأ النظر أفقيًا
    if (this.gyro.base === null) { this.gyro.base = -ex.y; this.gyro.p0 = -ex.x }
    this.gyro.yaw = ex.y + this.gyro.base
    this.gyro.pitch = ex.x + this.gyro.p0
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    this.renderer.setSize(w, h, false)
    this.composer.setPixelRatio(this.renderer.getPixelRatio())
    this.composer.setSize(w, h)
    this.bloom.resolution.set(w / 2, h / 2)
    this.camera.aspect = w / h
    this.camera.fov = w < h ? 70 : 58
    this.camera.updateProjectionMatrix()
  }

  private frame(t: number) {
    const dt = Math.min(0.1, (t - this.last) / 1000)
    this.last = t
    const cam = this.camera
    let yaw = this.yaw + (this.gyro.on ? this.gyro.yaw : 0)
    let pitch = this.pitch - (this.gyro.on ? this.gyro.pitch : 0)
    if (this.opening >= 0) {
      this.opening += dt
      const o = this.opening
      const e = (a: number, b: number) => THREE.MathUtils.smootherstep(o, a, b)
      // الباب (0–1ث)، الضوء معه، ثم تتقدم العين وتستقيم نحو الباب (0.5–2.2ث)
      this.hinge.rotation.y = e(0, 1.0) * 1.75
      const k = e(0.1, 1.2)
      ;(this.beyond.material as THREE.MeshBasicMaterial).color.set(this.opts.zone).multiplyScalar(0.05 + 1.1 * k)
      this.spill.intensity = 18 * k
      ;(this.pool.material as THREE.MeshBasicMaterial).opacity = k
      this.bloom.strength = 0.45 + 0.9 * e(0.8, OPEN)
      const m = e(0.5, 2.2)
      cam.position.z = START - (START - 0.15) * m
      yaw *= 1 - m
      pitch *= 1 - m
      if (o >= OPEN) this.finish()
    } else {
      // تنفّس خفيف للعين
      cam.position.y = EYE + Math.sin(t / 1400) * 0.012
    }
    cam.rotation.set(THREE.MathUtils.clamp(pitch, -LIM_PITCH, LIM_PITCH), THREE.MathUtils.clamp(yaw, -LIM_YAW * 1.5, LIM_YAW * 1.5), 0)
    this.composer.render()
  }

  dispose() {
    this.finished = true
    this.renderer.setAnimationLoop(null)
    for (const d of this.disposers) d()
    this.scene.traverse(o => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.geometry.dispose()
    })
    this.composer.dispose()
    this.renderer.dispose()
  }
}
