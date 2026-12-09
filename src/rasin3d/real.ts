// محرك رَصين (CHANGES-4 §3): أنظر بعيني وأمشي، ولا يقطع ذلك زر.
// الجوال: الإصبع الأيسر يمشي (عصا تظهر تحت الإبهام)، والأيمن يلتفت، معًا؛ والجيروسكوب يدير المشهد.
// اللابتوب: نقرة تقفل المؤشر، والفأرة تلتفت، وWASD أو الأسهم للمشي، وEsc يحرره.
// الإحداثيات إحداثيات مخطط الموقع (x شرقًا، z جنوبًا) كما في rasin.ts وحالة القصة المحفوظة.
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { OutlinePass } from 'three/examples/jsm/postprocessing/OutlinePass.js'
import { C, F } from './look'
import { POSTER } from '../story/script'
import { drawPoster } from './props'
import { buildRasin, type Rasin } from './rasin'

export type Area = 'outside' | 'vestibule' | 'security' | 'lobby'

/** حدود المناطق الداخلية على مخطط الموقع؛ ما سواها «outside» */
const AREA_BOX: Record<Exclude<Area, 'outside'>, [number, number, number, number]> = {
  vestibule: [40, 40, 46, 44],
  security: [37, 36, 49, 40],
  lobby: [32, 29, 49, 36],
}
export function areaAt(x: number, z: number): Area {
  for (const [a, [x0, z0, x1, z1]] of Object.entries(AREA_BOX)) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return a as Area
  return 'outside'
}

export interface Hot {
  id: string
  /** موضعه في المشهد */
  at: [number, number, number]
  /** أين تقف لتراه: [x، z، الالتفات] */
  stand: [number, number, number]
  /** مسافة ظهور اسمه */
  near: number
}

const E = Math.PI / 2 // الالتفات نحو الشرق (yaw في three)
/** ما يُلمس في الطابق الأرضي (الأدلة العشرة جزء من المكان) */
export const HOTS: Hot[] = [
  // صينية التفتيش: على مدخل السير، ثم على مخرجه بعد أن تعبر الجهاز (CHANGES-6 §6)
  { id: 'tray', at: [45.79, 0.97, 39.42], stand: [44.3, 39.2, -E], near: 3.5 },
  // ملصق «ما يسرقه منك النسيان» يمين لوحة المطلوبين (CHANGES-6 §4)
  { id: 'poster', at: [35.95, 2.02, 29.3], stand: [35.95, 32.6, 0], near: 5.0 },
  { id: 'om', at: [46.17, 1.4, 32.75], stand: [44.3, 32.75, -E], near: 3.6 },
  { id: 'mizlaj', at: [32.45, 1.3, 31.9], stand: [34.6, 32.4, E], near: 3.4 },
  { id: 'reader', at: [32.12, 1.43, 32.7], stand: [33.9, 32.7, E], near: 2.8 },
  { id: 'door', at: [32.0, 1.45, 34.0], stand: [34.2, 34.0, E], near: 3.4 },
  { id: 's-1.1', at: [38.85, 2.31, 35.88], stand: [38.85, 31.2, Math.PI], near: 5.6 },
  { id: 's-1.2', at: [48.75, 2.1, 32.75], stand: [44.3, 32.9, -E], near: 5.0 },
  { id: 's-1.3', at: [49.0, 1.8, 30.4], stand: [46.0, 30.0, -E], near: 4.5 },
  { id: 's-1.4', at: [42.0, 1.15, 29.1], stand: [42.0, 31.2, 0], near: 4.0 },
  { id: 's-1.5', at: [46.8, 0.95, 33.2], stand: [44.6, 33.8, -E], near: 3.2 },
  { id: 's-1.6', at: [45.8, 1.2, 38.0], stand: [43.9, 37.4, -E], near: 3.6 },
  { id: 's-1.7', at: [32.4, 3.3, 35.6], stand: [35.6, 33.6, E], near: 5.0 },
  { id: 's-1.8', at: [42.2, 1.6, 38.0], stand: [40.2, 37.4, -E], near: 3.6 },
  { id: 's-1.9', at: [49.0, 1.8, 38.0], stand: [46.8, 36.9, -E], near: 4.0 },
  { id: 's-1.10', at: [34.2, 2.05, 29.28], stand: [34.2, 33.8, 0], near: 5.6 },
]

/** أين يمكن أن يقف مركزها (من المخطط، والجدران بهامش نصف القطر) */
const WALK: [number, number, number, number][] = [
  [30, 60.3, 56, 65.5],        // خارج السور أمام البوابة
  [41.3, 59.5, 44.7, 60.6],    // البوابة (1)
  [20.8, 44.3, 59.2, 59.7],    // ساحة المدخل
  [40.3, 43.9, 45.7, 46.3],    // داخل البوابة الحجرية
  [40.3, 40.3, 45.7, 43.7],    // البهو العازل
  [37.3, 36.3, 48.7, 39.7],    // الفحص الأمني
  [41.8, 35.5, 44.2, 36.5],    // فتحة الردهة
  [32.3, 29.3, 48.7, 35.7],    // الردهة
]
const DOOR_GAP = { main: [42.3, 43.5, 43.7, 44.5], inner: [42.3, 39.5, 43.7, 40.5] } as const
/** عوائق (صناديق وأعمدة) تُكبَّر بنصف القطر */
const BLOCK: [number, number, number, number][] = [
  [39.2, 44, 40.0, 46.3], [46.0, 44, 46.8, 46.3],   // جدارا البوابة الحجرية
  [47, 56, 50, 59],                                  // كشك البوابة
  [41.67, 37.68, 41.83, 38.32], [42.57, 37.68, 42.73, 38.32], // قائما بوابة المعادن
  [45.15, 36.2, 46.45, 39.9],                        // جهاز الأشعة وبكراته
  [47.2, 37.35, 48.6, 38.65],                        // محطة الحارس
  [39.4, 39.35, 40.1, 39.85],                        // طاولة الصواني
  [45.8, 30.4, 48.8, 34.8],                          // مكتب الاستقبال ومن خلفه
  [32.5, 29.45, 35.8, 29.95],                        // المقعد
]
const POSTS: [number, number, number][] = [
  [43.9, 39.6, 0.16], [43.9, 38.7, 0.16], [41.3, 39.4, 0.16], [37.4, 39.5, 0.3], // أعمدة التوجيه ونبتة
  [32.65, 29.65, 0.35], [48.35, 35.4, 0.35],
  [37.6, 35.25, 0.45], [39.8, 35.25, 0.45], [38.7, 35.2, 0.4], [32.65, 35.4, 0.35], [38.4, 29.6, 0.35], // جلسة الردهة ونباتاتها
  ...Array.from({ length: 25 }, (_, k) => [22 + k * 1.5, 52, 0.13] as [number, number, number]), // الحواجز الثابتة
]

const MIZ = HOTS.find(h => h.id === 'mizlaj')!
const TRAY = HOTS.find(h => h.id === 'tray')!
/** الصينية على السير: مدخله قبل الجهاز ومخرجه بعده (z)، وارتفاع سطحه */
const BELT = { x: 45.79, in: 39.42, out: 36.55, y: 0.92 }
/** خط البوابة، وخط التفتيش الذي لا يُعبر قبل وضع الأغراض */
const GATE_Z = 60.0
const CHECK_Z = 37.9
const RAD = 0.26
const EYE = 1.65
const SPEED = 2.4
const LIM = THREE.MathUtils.degToRad(75)

export interface RealState {
  /** مِزلاج يغطي القارئ (قبل الطقتين) */
  covering: boolean
  mizlajAwake: boolean
  /** طقة أو تمايل */
  mizlajBusy: boolean
  /** أم ورق تطبع أو تتكلم */
  omBusy: boolean
  /** البوابة مغلقة حتى تُقرأ رسالة التحقيق */
  gateShut: boolean
  /** صينية التفتيش: 0 فارغة على المدخل، 1 فيها الأغراض (تعبر الجهاز)، 2 استُلم الجوال */
  tray: 0 | 1 | 2
  /** لا عبور من التفتيش قبل وضع الأغراض */
  checkpoint: boolean
  /** ما كُتب على ملصق النسيان */
  poster: string
  /** الدليل الذي يلمع الآن */
  glow: string | null
  /** ما لا يُعرض اسمه ولا يُلمس الآن */
  hidden: ReadonlySet<string>
}

export interface RealEvents {
  onPick: (id: string) => void
  onFocus: (id: string | null) => void
  onArea: (a: Area) => void
  onRest: (pos: [number, number, number]) => void
  /** دخلت البهو العازل وانغلق الباب الخارجي خلفها */
  onDoor: () => void
  onStep: () => void
  /** التفتت أول مرة (للتعليمة التالية) */
  onLooked: () => void
  /** مشت مسافة (للتعليمة التالية) */
  onWalked: (m: number) => void
  /** سقط غرض في الصينية */
  onDrop: () => void
  /** خرجت الصينية من الجهاز وتُستلم */
  onTrayReady: () => void
}

export class RealEngine {
  readonly renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private composer: EffectComposer
  private bloom: UnrealBloomPass
  private torch: THREE.SpotLight
  private r!: Rasin
  private pos = new THREE.Vector3(43, EYE, 63)
  private vel = new THREE.Vector2()
  private yaw = 0
  private pitch = 0
  private lookYaw = 0
  private lookPitch = 0
  private move = { x: 0, y: 0 }
  private keys = new Set<string>()
  private st: RealState
  private area: Area = 'outside'
  private focus: string | null = null
  private paused = false
  private running = false
  private disposed = false
  private last = 0
  private dpr: number
  private slowFrames = 0
  private frames = 0
  private stepAcc = 0
  private walked = 0
  private looked = 0
  private startYaw = 0
  private restTimer = 0
  private doorT = { main: 0, inner: 0 }
  private tween: { from: THREE.Vector3; to: THREE.Vector3; y0: number; y1: number; t: number; done?: () => void } | null = null
  private outline: OutlinePass
  private selKey = ''
  private miz = { off: 0 }
  private gateT = 0
  /** حركة الصينية: الزمن منذ وضع الأغراض؛ null ساكنة */
  private trayT: number | null = null
  private trayShown: 0 | 1 | 2 | null = null
  private posterText: string | null = null
  private reduced: boolean
  private disposers: (() => void)[] = []

  constructor(
    private canvas: HTMLCanvasElement,
    private ev: RealEvents,
    initial: RealState,
    private ui: { label: HTMLElement; stick: HTMLElement },
    opts: { reduced: boolean },
  ) {
    this.st = initial
    this.reduced = opts.reduced
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false })
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    this.camera = new THREE.PerspectiveCamera(68, 1, 0.05, 900)
    this.camera.rotation.order = 'YXZ'
    this.scene.fog = new THREE.FogExp2(C.n2, 0.009)
    // الكشاف: مخروط أصفر ناعم مربوط بالعين، بلا ظلال
    this.torch = new THREE.SpotLight('#FFE3A0', 30, 24, 0.4, 0.9, 1.2)
    this.torch.position.set(0, -0.15, 0)
    this.torch.target.position.set(0, -0.3, -1)
    this.camera.add(this.torch, this.torch.target)
    this.scene.add(this.camera)
    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    // لمعة على حواف الغرض نفسه (الدليل التالي، وما تنظر إليه)؛ ما يخفيه جدار لا يظهر
    this.outline = new OutlinePass(new THREE.Vector2(256, 256), this.scene, this.camera)
    this.outline.visibleEdgeColor.set(C.yellow)
    this.outline.hiddenEdgeColor.set('#000000')
    this.outline.edgeStrength = 4
    this.outline.edgeGlow = 0.7
    this.outline.edgeThickness = 1.6
    this.outline.pulsePeriod = this.reduced ? 0 : 2.4
    this.outline.enabled = false
    this.composer.addPass(this.outline)
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.38, 0.45, 0.9)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
    this.bindInput()
    ;(window as unknown as { __rasin?: object }).__rasin = {
      place: (x: number, z: number, yaw: number, pitch = 0) => { this.place(x, z, yaw); this.lookPitch = this.pitch = pitch },
      where: () => this.where(),
      area: () => this.area,
      focus: () => this.focus,
      ids: () => HOTS.map(h => h.id),
      screenOf: (id: string) => this.screenOf(id),
      calls: () => this.renderer.info.render.calls,
      dpr: () => this.dpr,
    }
  }

  async load(start: [number, number, number]) {
    const r = await buildRasin(this.scene, this.renderer)
    // أُغلق أثناء التحميل (مثل التركيب المزدوج في وضع التطوير): لا يعود للرسم على اللوحة نفسها
    if (this.disposed) return
    this.r = r
    this.place(...start)
    this.resize()
    this.apply()
    this.running = true
    this.last = performance.now()
    this.renderer.setAnimationLoop(t => this.frame(t))
  }

  update(next: RealState) {
    this.st = next
    if (this.r) this.apply()
  }

  private apply() {
    const s = this.st
    // جوال النموذج القديم في الصينية لا يظهر: الجوال في جيبها منذ البوابة
    for (const p of this.r.phone.parts) p.visible = false
    this.r.phone.light.intensity = 0
    this.r.mizlaj.eyes.visible = s.mizlajAwake
    // البوابة مفتوحة من قبل: بلا حركة
    if (!s.gateShut && this.trayShown === null) this.setGate(1)
    // الصينية: أول مرة تُوضع ساكنة في مكانها؛ ووضع الأغراض الآن يبدأ السقوط ثم السير
    if (this.trayShown === null) {
      this.placeTray(s.tray === 0 ? BELT.in : BELT.out, s.tray >= 1 ? this.r.tray.items.length : 0, s.tray === 2)
      if (s.tray >= 1) this.ev.onTrayReady()
    } else if (this.trayShown === 0 && s.tray >= 1) this.trayT = 0
    if (s.tray === 2 && this.trayT === null) this.r.tray.items[0].visible = false
    this.trayShown = s.tray
    if (s.poster !== this.posterText) {
      this.posterText = s.poster
      const { canvas, texture } = this.r.poster
      drawPoster(canvas, POSTER.title, POSTER.stamp, s.poster).then(() => { texture.needsUpdate = true })
    }
  }

  /** الصينية على السير عند z، وفيها أول n من الأغراض في أماكنها */
  private placeTray(z: number, n: number, phoneOut = false) {
    const t = this.r.tray
    t.group.position.set(BELT.x, BELT.y, z)
    t.items.forEach((it, i) => { it.visible = i < n && !(i === 0 && phoneOut); it.position.copy(t.rest[i]) })
    TRAY.at[2] = z
    TRAY.stand[1] = z === BELT.in ? 39.2 : 36.85
  }

  private setGate(e: number) {
    this.gateT = e
    const k = e * e * (3 - 2 * e)
    this.r.gate.group.position.x = this.r.gate.x0 + 3.2 * k
  }

  /** الصينية تتحرك: لا تُلمس */
  trayBusy() { return this.trayT !== null }

  setPaused(p: boolean) {
    this.paused = p
    if (p) { this.keys.clear(); this.move = { x: 0, y: 0 }; this.hideStick() }
  }

  where(): [number, number, number] {
    const yaw = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ').y
    return [+this.pos.x.toFixed(2), +this.pos.z.toFixed(2), +yaw.toFixed(3)]
  }

  place(x: number, z: number, yaw: number) {
    this.pos.set(x, EYE + this.floorAt(z), z)
    this.yaw = this.lookYaw = this.startYaw = yaw
    this.camera.rotation.set(this.pitch, yaw, 0, 'YXZ')
    this.vel.set(0, 0)
    this.tween = null
    this.checkArea()
  }

  /** تمشي إلى موقف شيء وتلتفت إليه (أقرب دليل، البطاقة) */
  walkTo(id: string, done?: () => void) {
    const h = HOTS.find(x => x.id === id)
    if (!h) return
    const [x, z, yaw] = h.stand
    const to = new THREE.Vector3(x, EYE + this.floorAt(z), z)
    if (this.reduced || to.distanceTo(this.pos) > 30) {
      this.place(x, z, yaw)
      done?.()
      return
    }
    this.tween = { from: this.pos.clone(), to, y0: this.lookYaw, y1: yaw, t: 0, done }
  }

  /** توجّه النظر إلى شيء دون مشي (أقرب دليل) */
  lookAt(id: string) {
    const h = HOTS.find(x => x.id === id)
    if (!h) return
    const dx = h.at[0] - this.pos.x, dy = h.at[1] - this.pos.y, dz = h.at[2] - this.pos.z
    const yaw = Math.atan2(-dx, -dz)
    // أقصر التفاتة من الاتجاه الحالي
    let d = yaw - this.lookYaw
    d = Math.atan2(Math.sin(d), Math.cos(d))
    this.lookYaw += d
    this.lookPitch = THREE.MathUtils.clamp(Math.atan2(dy, Math.hypot(dx, dz)), -LIM, LIM)
    this.tween = null
    if (this.reduced) { this.yaw = this.lookYaw; this.pitch = this.lookPitch }
  }

  hotspots() { return HOTS }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setSize(w, h, false)
    this.composer.setPixelRatio(this.dpr)
    this.composer.setSize(w, h)
    this.bloom.resolution.set(w / 2, h / 2)
    this.camera.aspect = w / h
    // الجوال العمودي: مجال أوسع قليلًا كي يُرى المكان
    this.camera.fov = w < h ? 70 : 58
    this.camera.updateProjectionMatrix()
  }

  dispose() {
    this.disposed = true
    this.running = false
    this.renderer.setAnimationLoop(null)
    for (const d of this.disposers) d()
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
    this.renderer.dispose()
  }

  // ───────── الإدخال ─────────
  private bindInput() {
    const c = this.canvas
    const ptr = new Map<number, { kind: 'move' | 'look'; x: number; y: number; ox: number; oy: number; t: number; moved: number }>()
    const STICK = 52
    const down = (e: PointerEvent) => {
      if (this.paused) return
      // الفأرة: نقرة تقفل المؤشر (وتلمس ما في الوسط إن كان مقفلًا)
      if (e.pointerType === 'mouse') {
        if (document.pointerLockElement !== c) {
          const hit = this.pickAt(e.clientX, e.clientY)
          if (hit) { this.ev.onPick(hit); return }
          c.requestPointerLock?.()
          return
        }
        if (this.focus) this.ev.onPick(this.focus)
        return
      }
      const r = c.getBoundingClientRect()
      // الإصبع الأيسر يمشي، والأيمن يلتفت
      const kind = e.clientX - r.left < r.width * 0.45 && ![...ptr.values()].some(p => p.kind === 'move') ? 'move' : 'look'
      ptr.set(e.pointerId, { kind, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, t: performance.now(), moved: 0 })
      c.setPointerCapture(e.pointerId)
      if (kind === 'move') this.showStick(e.clientX, e.clientY, 0, 0)
    }
    const moveEv = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        if (document.pointerLockElement === c && !this.paused) this.turn(e.movementX, e.movementY, 0.0025)
        return
      }
      const p = ptr.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x, dy = e.clientY - p.y
      p.moved += Math.abs(dx) + Math.abs(dy)
      p.x = e.clientX
      p.y = e.clientY
      if (p.kind === 'look') this.turn(dx, dy, 0.0055)
      else {
        let mx = e.clientX - p.ox, my = e.clientY - p.oy
        const l = Math.hypot(mx, my)
        if (l > STICK) { mx *= STICK / l; my *= STICK / l }
        this.move = { x: mx / STICK, y: -my / STICK }
        this.showStick(p.ox, p.oy, mx, my)
      }
    }
    const up = (e: PointerEvent) => {
      const p = ptr.get(e.pointerId)
      ptr.delete(e.pointerId)
      if (!p) return
      if (p.kind === 'move') {
        this.move = { x: 0, y: 0 }
        this.hideStick()
      }
      // نقرة قصيرة بلا سحب: تفتح ما تحتها (أو ما تنظر إليه)
      if (p.moved < 10 && performance.now() - p.t < 450) {
        const hit = this.pickAt(e.clientX, e.clientY)
        if (hit) this.ev.onPick(hit)
      }
    }
    const cancel = (e: PointerEvent) => {
      const p = ptr.get(e.pointerId)
      ptr.delete(e.pointerId)
      if (p?.kind === 'move') { this.move = { x: 0, y: 0 }; this.hideStick() }
    }
    const kd = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (this.paused || t?.closest('input, textarea, button, a, dialog, [role=dialog]')) return
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) e.preventDefault()
      if ((e.code === 'Enter' || e.code === 'KeyE') && this.focus) this.ev.onPick(this.focus)
      this.keys.add(e.code)
    }
    const ku = (e: KeyboardEvent) => this.keys.delete(e.code)
    const blur = () => this.keys.clear()
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', moveEv)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    window.addEventListener('blur', blur)
    this.disposers.push(() => {
      c.removeEventListener('pointerdown', down)
      c.removeEventListener('pointermove', moveEv)
      c.removeEventListener('pointerup', up)
      c.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', kd)
      window.removeEventListener('keyup', ku)
      window.removeEventListener('blur', blur)
    })
  }

  private turn(dx: number, dy: number, k: number) {
    this.lookYaw -= dx * k
    this.lookPitch = THREE.MathUtils.clamp(this.lookPitch - dy * k, -LIM, LIM)
    this.tween = null
  }

  private showStick(x: number, y: number, dx: number, dy: number) {
    const s = this.ui.stick
    s.style.opacity = '1'
    s.style.transform = `translate(${x}px, ${y}px)`
    const knob = s.firstElementChild as HTMLElement | null
    if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`
  }
  private hideStick() { this.ui.stick.style.opacity = '0' }

  // ───────── الإطار ─────────
  private frame(t: number) {
    if (!this.running) return
    const dt = Math.min(0.1, (t - this.last) / 1000)
    this.last = t
    if (this.paused) return
    this.step(dt, t)
    this.composer.render()
    this.watch(dt)
  }

  private floorAt(z: number) { return THREE.MathUtils.smoothstep(46.3 - z, 0, 0.3) * F }

  private step(dt: number, t: number) {
    // الالتفات: قصور ذاتي خفيف
    const k = this.reduced ? 1 : Math.min(1, dt * 14)
    this.yaw += (this.lookYaw - this.yaw) * k
    this.pitch += (this.lookPitch - this.pitch) * k
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    const heading = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ').y
    if (!this.looked && Math.abs(Math.atan2(Math.sin(heading - this.startYaw), Math.cos(heading - this.startYaw))) > 0.45) {
      this.looked = 1
      this.ev.onLooked()
    }

    // المشي إلى موقف شيء
    if (this.tween) {
      const tw = this.tween
      tw.t = Math.min(1, tw.t + dt / Math.max(0.6, tw.from.distanceTo(tw.to) / 2.4))
      const e = tw.t * tw.t * (3 - 2 * tw.t)
      this.pos.lerpVectors(tw.from, tw.to, e)
      let dy = tw.y1 - tw.y0
      dy = Math.atan2(Math.sin(dy), Math.cos(dy))
      this.lookYaw = this.yaw = tw.y0 + dy * e
      if (tw.t >= 1) { this.tween = null; tw.done?.() }
    } else {
      // العصا أو المفاتيح
      let fx = this.move.x, fy = this.move.y
      const K = this.keys
      if (K.has('KeyW') || K.has('ArrowUp')) fy += 1
      if (K.has('KeyS') || K.has('ArrowDown')) fy -= 1
      if (K.has('KeyA')) fx -= 1
      if (K.has('KeyD')) fx += 1
      if (K.has('ArrowLeft')) this.lookYaw += dt * 1.9
      if (K.has('ArrowRight')) this.lookYaw -= dt * 1.9
      const l = Math.hypot(fx, fy)
      if (l > 1) { fx /= l; fy /= l }
      const sin = Math.sin(heading), cos = Math.cos(heading)
      const tx = (-sin * fy + cos * fx) * SPEED, tz = (-cos * fy - sin * fx) * SPEED
      const a = Math.min(1, dt * 7)
      this.vel.x += (tx - this.vel.x) * a
      this.vel.y += (tz - this.vel.y) * a
      if (this.vel.lengthSq() > 1e-4) this.slide(this.vel.x * dt, this.vel.y * dt, dt)
    }
    this.pos.y = EYE + this.floorAt(this.pos.z)
    this.camera.position.copy(this.pos)

    // الداخل والخارج: الكشاف والضباب
    const inside = 1 - THREE.MathUtils.smoothstep(this.pos.z, 43.5, 46.5)
    this.torch.intensity = THREE.MathUtils.lerp(30, 8, inside)
    ;(this.scene.fog as THREE.FogExp2).density = THREE.MathUtils.lerp(0.009, 0.02, inside)

    this.animateDoors(dt)
    this.animateProps(dt, t)
    this.updateFocus(t)
  }

  private free(x: number, z: number): boolean {
    const open = (d: 'main' | 'inner') => this.doorT[d] > 0.75
    const inRect = (r: readonly number[]) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]
    if (!WALK.some(inRect) && !(open('main') && inRect(DOOR_GAP.main)) && !(open('inner') && inRect(DOOR_GAP.inner))) return false
    // الحد بين البهو العازل وما حوله: لا عبور إلا من فتحة الباب المفتوح
    if (z > 43.7 && z < 43.9 && !(open('main') && inRect(DOOR_GAP.main))) return false
    if (z > 39.7 && z < 40.3 && !(open('inner') && inRect(DOOR_GAP.inner))) return false
    for (const b of BLOCK) if (x > b[0] - RAD && x < b[2] + RAD && z > b[1] - RAD && z < b[3] + RAD) return false
    for (const [px, pz, pr] of POSTS) if (Math.hypot(x - px, z - pz) < pr + RAD) return false
    if (Math.hypot(x - 32.5, z - (31.9 + this.miz.off)) < 0.55 + RAD) return false // مِزلاج
    return true
  }

  /** خطان لا يُعبران شمالًا قبل وقتهما: البوابة المغلقة، والتفتيش قبل وضع الأغراض (CHANGES-6 §6) */
  private crossing(z0: number, z1: number) {
    if (this.st.gateShut && z0 >= GATE_Z && z1 < GATE_Z) return true
    return this.st.checkpoint && z0 >= CHECK_Z && z1 < CHECK_Z && z1 > 35
  }

  /** حركة مع انزلاق على الجدران */
  private slide(dx: number, dz: number, dt: number) {
    const x = this.pos.x, z = this.pos.z
    let moved = 0
    const ok = (nx: number, nz: number) => this.free(nx, nz) && !this.crossing(z, nz)
    if (ok(x + dx, z + dz)) { this.pos.x += dx; this.pos.z += dz; moved = Math.hypot(dx, dz) }
    else if (ok(x + dx, z)) { this.pos.x += dx; moved = Math.abs(dx); this.vel.y *= 0.5 }
    else if (ok(x, z + dz)) { this.pos.z += dz; moved = Math.abs(dz); this.vel.x *= 0.5 }
    else this.vel.set(0, 0)
    if (moved > 0) {
      this.walked += moved
      this.stepAcc += moved
      if (this.stepAcc > 0.72) { this.stepAcc = 0; this.ev.onStep() }
      this.ev.onWalked(this.walked)
      this.checkArea()
      clearTimeout(this.restTimer)
      this.restTimer = window.setTimeout(() => this.ev.onRest(this.where()), 900)
    }
    void dt
  }

  private checkArea() {
    const a = areaAt(this.pos.x, this.pos.z)
    if (a !== this.area) {
      const was = this.area
      this.area = a
      this.ev.onArea(a)
      if (was === 'outside' && a === 'vestibule') this.ev.onDoor()
    }
  }

  /** البهو العازل: باب لا يُفتح إلا والآخر مغلق، ويُغلق خلفها */
  private animateDoors(dt: number) {
    const p = this.pos
    const near = (z: number) => Math.abs(p.x - 43) < 2.2 && Math.abs(p.z - z) < 2.0
    const goal = {
      main: near(44) && this.doorT.inner < 0.02 ? 1 : 0,
      inner: near(40) && this.doorT.main < 0.02 ? 1 : 0,
    }
    for (const d of ['main', 'inner'] as const) {
      const v = this.doorT[d]
      const nv = v + Math.sign(goal[d] - v) * Math.min(Math.abs(goal[d] - v), dt / (this.reduced ? 0.15 : 0.9))
      if (nv === v) continue
      this.doorT[d] = nv
      const e = nv * nv * (3 - 2 * nv)
      const dr = this.r.doors[d]
      dr.leaves.forEach((l, i) => { l.position.x = dr.x0[i] + dr.dir[i] * 0.95 * e })
    }
  }

  private animateProps(dt: number, t: number) {
    const s = this.st
    // باب البوابة ينزلق شرقًا بعد قراءة الرسالة
    if (!s.gateShut && this.gateT < 1) this.setGate(Math.min(1, this.gateT + dt / (this.reduced ? 0.01 : 1.8)))
    this.animateTray(dt)
    // مِزلاج: يغطي القارئ ثم يزحف جانبًا
    const goal = s.covering ? 0.8 : 0
    this.miz.off += (goal - this.miz.off) * Math.min(1, dt * 1.6)
    this.r.mizlaj.group.position.z = this.miz.off
    MIZ.at[2] = 31.9 + this.miz.off // اسمه ولمعته يتبعانه
    this.r.mizlaj.group.rotation.x = s.mizlajBusy && !this.reduced ? Math.sin(t / 60) * 0.01 : 0
    this.r.om.position.y = s.omBusy && !this.reduced ? Math.abs(Math.sin(t / 70)) * 0.006 : 0

  }

  /**
   * الأغراض تسقط في الصينية واحدًا بعد الآخر (لكل غرض صوت خفيف)، ثم تتحرك الصينية على السير
   * داخل الجهاز وتخرج من الجهة الأخرى. مع تقليل الحركة: الصينية على المخرج فورًا.
   */
  private animateTray(dt: number) {
    if (this.trayT === null) return
    const tr = this.r.tray
    const DROP = 0.42, FALL = 0.28, n = tr.items.length
    const dropEnd = n * DROP + 0.5, ride = 5.5
    const t0 = this.trayT
    this.trayT = this.reduced ? dropEnd + ride : t0 + dt
    const t = this.trayT
    tr.items.forEach((it, i) => {
      const start = i * DROP
      if (t < start) { it.visible = false; return }
      it.visible = !(i === 0 && this.st.tray === 2)
      const k = Math.min(1, (t - start) / FALL)
      it.position.copy(tr.rest[i])
      it.position.y += 0.4 * (1 - k * k)
      if (t0 < start + FALL && t >= start + FALL) this.ev.onDrop()
    })
    const m = THREE.MathUtils.clamp((t - dropEnd) / ride, 0, 1)
    const z = THREE.MathUtils.lerp(BELT.in, BELT.out, m * m * (3 - 2 * m))
    tr.group.position.z = z
    TRAY.at[2] = z
    if (m >= 1) {
      this.trayT = null
      TRAY.stand[1] = 36.85
      this.ev.onTrayReady()
    }
  }

  /** ما تنظر إليه وهي قريبة منه: لمعة خفيفة واسمه تحته */
  private updateFocus(t: number) {
    const fwd = new THREE.Vector3()
    this.camera.getWorldDirection(fwd)
    let best: Hot | null = null
    let bestA = 0.32
    const to = new THREE.Vector3()
    for (const h of HOTS) {
      if (this.st.hidden.has(h.id) || (h.id === 'tray' && this.trayBusy())) continue
      to.set(...h.at).sub(this.pos)
      const d = to.length()
      if (d > h.near) continue
      const a = fwd.angleTo(to.normalize())
      if (a < bestA) { bestA = a; best = h }
    }
    const id = best?.id ?? null
    if (id !== this.focus) {
      this.focus = id
      this.ev.onFocus(id)
    }
    // الحواف التي تلمع: الدليل التالي وما تنظر إليه
    const ids = [this.st.glow, best?.id].filter((x): x is string => !!x)
    const key = ids.join('|')
    if (key !== this.selKey) {
      this.selKey = key
      this.outline.selectedObjects = [...new Set(ids)].flatMap(i => this.r.objects[i] ?? [])
      this.outline.enabled = this.outline.selectedObjects.length > 0
    }
    void t
    const label = this.ui.label
    if (best) {
      const s = this.screenOf(best.id)
      if (s) {
        label.style.opacity = '1'
        label.style.transform = `translate(${s[0]}px, ${s[1] + 34}px) translate(-50%, 0)`
      }
    } else label.style.opacity = '0'
  }

  screenOf(id: string): [number, number] | null {
    const h = HOTS.find(x => x.id === id)
    if (!h) return null
    const v = new THREE.Vector3(...h.at).project(this.camera)
    if (v.z > 1) return null
    const r = this.canvas.getBoundingClientRect()
    return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]
  }

  /** أقرب شيء قريب تحت الإصبع؛ وإلا ما تنظر إليه */
  private pickAt(x: number, y: number): string | null {
    let best: string | null = null
    let bestD = 70
    for (const h of HOTS) {
      if (this.st.hidden.has(h.id) || (h.id === 'tray' && this.trayBusy())) continue
      if (new THREE.Vector3(...h.at).distanceTo(this.pos) > h.near + 1.5) continue
      const s = this.screenOf(h.id)
      if (!s) continue
      const d = Math.hypot(s[0] - x, s[1] - y)
      if (d < bestD) { bestD = d; best = h.id }
    }
    return best ?? this.focus
  }

  /** مراقبة الأداء: يخفض الجودة فقط، الدقة ثم التوهج ثم اللمعة */
  private watch(dt: number) {
    this.frames++
    if (this.frames < 30) return
    this.slowFrames = dt > 0.036 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1)
    if (this.slowFrames < 45) return
    this.slowFrames = 0
    if (this.dpr > 0.76) { this.dpr = Math.max(0.75, this.dpr - 0.35); this.resize() }
    else if (this.bloom.enabled) this.bloom.enabled = false
    else this.outline.edgeGlow = 0
  }
}
