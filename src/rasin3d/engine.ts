// محرك رَصين ثلاثي الأبعاد: three.js مباشرة، بلا React في كل إطار.
// يرسم فقط حين يتغير شيء، ويتوقف عند فتح ورقة، ويخفض دقة الرسم وحده إذا ثقل.
import * as THREE from 'three'
import { areaAt, buildWorld, C, VISIBLE, type Area, type Hot, type World } from './world'
import type { PosterItem } from './posters'

export interface EngineEvents {
  /** نقرة (أو Enter) على شيء يُفتح */
  onPick: (id: string) => void
  /** أقرب ما يُفتح ضمن المسافة (أو لا شيء) */
  onNear: (id: string | null) => void
  onArea: (a: Area) => void
  /** دخلت البهو العازل أول مرة: يُغلق الباب خلفها وينطفئ النور */
  onVestibule: () => void
  /** الأداء ضعيف رغم خفض الدقة */
  onWeak: () => void
  /** موضع للحفظ حين تتوقف الحركة */
  onRest: (pos: [number, number, number]) => void
}

export interface EngineState {
  /** الباب الغربي (باب الفصل 1) مفتوح */
  doorOpen: boolean
  /** مِزلاج يغطي القارئ */
  covering: boolean
  /** الإنارة (مفتاح الإنارة) */
  lit: boolean
  /** مرّت بالبهو العازل: الباب الخارجي مغلق والداخلي مفتوح والنور منطفئ */
  inside: boolean
  /** الجوال على السير يهتز (لم يُلتقط) */
  phoneBuzz: boolean
  /** الأدلة المفحوصة */
  seen: ReadonlySet<string>
  /** الهدف التالي للسهم الأرضي */
  target: [number, number] | null
  /** ما يجري الحديث معه: الكاميرا تقترب منه */
  focus: 'om' | 'mizlaj' | 'phone' | null
  /** أم ورق تهتز (تطبع) */
  omBusy: boolean
  /** حركة مِزلاج (طقة أو تمايل) */
  mizlajBusy: boolean
  /** الشخصيات ظاهرة (زر «تركيز» يخفيها) */
  characters: boolean
  /** الكشاف البنفسجي: كلمات وبصمات على الجدران */
  uv: boolean
  /** ضباب النسيان: كثافته لكل دليل (0 بلا ضباب، 1 كثيف) */
  fog: Record<string, number>
  /** فُتح باب الغرفة: عادت أنوارها بلون منطقتها */
  restored: boolean
  /** من 1:47 إلى الفجر: 0 ليل، 1 شروق */
  dawn: number
  /** لون نافذة كل فصل على الواجهة ('' مطفأة) */
  windows: string[]
}

const EYE = 1.6
const SPEED = 1.5
const TURN = 1.9
const R = 0.28
const MIN_DPR = 0.75
const SLOW_MS = 42

/** لون السماء: ليل ← أزرق ← شروق */
const NIGHT_C = new THREE.Color(C.night)
const BLUE_C = new THREE.Color('#1f3a55')
const SUN_C = new THREE.Color('#c98a62')
function dawnColor(t: number) {
  const c = new THREE.Color()
  return t < 0.6 ? c.lerpColors(NIGHT_C, BLUE_C, t / 0.6) : c.lerpColors(BLUE_C, SUN_C, (t - 0.6) / 0.4)
}

export class Engine {
  readonly renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private world!: World
  private torch: THREE.SpotLight
  private ambient: THREE.AmbientLight
  private hemi: THREE.HemisphereLight
  private ray = new THREE.Raycaster()
  private hitGroup = new THREE.Group()
  private glows!: THREE.InstancedMesh
  private circleMesh!: THREE.InstancedMesh
  private arrow!: THREE.Mesh
  private pos = new THREE.Vector3(0, EYE, 0)
  private yaw = 0
  private pitch = -0.04
  private moveIn = { x: 0, y: 0 }
  private keys = new Set<string>()
  private area: Area = 'outside'
  private near: string | null = null
  private st: EngineState
  private reduced: boolean
  private running = false
  private dirty = true
  private paused = false
  private last = 0
  private dpr: number
  private slow = 0
  private frames = 0
  private tween: { from: THREE.Vector3; to: THREE.Vector3; yaw0: number; yaw1: number; p0: number; p1: number; t: number; dur: number } | null = null
  /** ما يحدث عند الوصول (مثل فتح الأسئلة بعد المشي إلى القارئ)؛ يُلغى إذا قاطعت الحركة */
  private arrive: (() => void) | null = null
  /** أقراص لمس مخفية تحت دوائر الأرض: الحلقة وحدها لا تُحسب نقرةً في وسطها */
  private circlePads!: THREE.InstancedMesh
  private doorT: Record<string, number> = { main: 0, inner: 0, west: 0 }
  private doorGoal: Record<string, number> = { main: 1, inner: 0, west: 0 }
  private buzzUntil = 0
  private wobble: Record<string, number> = {}
  private restTimer = 0
  private ready = false
  private force = false

  constructor(private canvas: HTMLCanvasElement, private ev: EngineEvents, initial: EngineState, opts: { reduced: boolean }) {
    this.st = initial
    this.reduced = opts.reduced
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false })
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setClearColor(C.night)
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.08, 60)
    this.camera.rotation.order = 'YXZ'
    this.scene.fog = new THREE.Fog(C.night, 6, 34)
    this.ambient = new THREE.AmbientLight('#9fb4c8', 0.55)
    this.hemi = new THREE.HemisphereLight('#41566a', '#0b1114', 0.6)
    // ضوء كشاف واحد بلا ظلال، مربوط بالكاميرا
    this.torch = new THREE.SpotLight('#ffe9a8', 0, 15, 0.5, 0.55, 1.3)
    this.torch.position.set(0, -0.15, 0)
    this.torch.target.position.set(0, -0.35, -4)
    this.camera.add(this.torch, this.torch.target)
    this.scene.add(this.camera, this.ambient, this.hemi, this.hitGroup)
    ;(window as unknown as { __rasin?: object }).__rasin = {
      frames: () => this.frames,
      calls: () => this.renderer.info.render.calls,
      force: (on: boolean) => { this.force = on; this.kick() },
      place: (x: number, z: number, yaw: number, pitch = -0.04) => { this.pitch = pitch; this.place(x, z, yaw) },
      area: () => this.area,
      ids: () => this.world.hot.map(h => h.id),
      /** موضع شيء على الشاشة (لاختبار النقر الحقيقي) */
      screenOf: (id: string) => {
        const h = this.world.hot.find(x => x.id === id)
        if (!h) return null
        const v = new THREE.Vector3(...h.at).project(this.camera)
        if (v.z > 1) return null
        const r = this.canvas.getBoundingClientRect()
        return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]
      },
      debug: () => ({
        cam: this.camera.position.toArray().map(n => +n.toFixed(2)), yaw: this.yaw, size: [this.canvas.width, this.canvas.height],
        tris: this.renderer.info.render.triangles, calls: this.renderer.info.render.calls,
        groups: Object.fromEntries(Object.entries(this.world.groups).map(([k, g]) => [k, [g.visible, g.children.length]])),
        amb: this.ambient.intensity, torch: this.torch.intensity, ctx: this.renderer.getContext().isContextLost(),
      }),
      dpr: () => this.dpr,
    }
  }

  async load(tentIds: PosterItem[], uvWords: { id: string; word: string }[], start: [number, number, number]) {
    this.world = await buildWorld(tentIds, uvWords)
    for (const g of Object.values(this.world.groups)) this.scene.add(g)

    // مناطق اللمس: كرات غير مرسومة
    const hitGeo = new THREE.SphereGeometry(1, 8, 6)
    for (const h of this.world.hot) {
      const m = new THREE.Mesh(hitGeo, new THREE.MeshBasicMaterial())
      m.visible = false
      m.position.set(...h.at)
      m.scale.setScalar(h.hit)
      m.userData.id = h.id
      this.hitGroup.add(m)
    }
    // النقاط المضيئة: رسمة واحدة، تظهر عند الاقتراب فقط
    this.glows = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), this.world.hot.length)
    this.glows.frustumCulled = false
    this.scene.add(this.glows)
    // دوائر الأرض: رسمة واحدة
    this.circleMesh = new THREE.InstancedMesh(new THREE.RingGeometry(0.3, 0.4, 28), new THREE.MeshBasicMaterial({ color: '#7FA9DE', transparent: true, opacity: 0.75, depthWrite: false }), this.world.circles.length)
    this.circleMesh.frustumCulled = false
    this.scene.add(this.circleMesh)
    this.circlePads = new THREE.InstancedMesh(new THREE.CircleGeometry(0.6, 20), new THREE.MeshBasicMaterial(), this.world.circles.length)
    this.circlePads.visible = false
    this.scene.add(this.circlePads)
    // السهم الأرضي الخافت
    const sh = new THREE.Shape()
    // سهم مفرّغ (شيفرون) خافت
    sh.moveTo(0, -0.32); sh.lineTo(0.26, -0.06); sh.lineTo(0.18, 0.02); sh.lineTo(0, -0.16); sh.lineTo(-0.18, 0.02); sh.lineTo(-0.26, -0.06); sh.closePath()
    this.arrow = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: C.torch, transparent: true, opacity: 0.45, depthWrite: false }))
    this.arrow.rotation.order = 'YXZ'
    this.scene.add(this.arrow)

    this.doorGoal.main = this.st.inside ? 0 : 1
    this.doorT.main = this.doorGoal.main
    this.doorGoal.inner = this.st.inside ? 1 : 0
    this.doorT.inner = this.doorGoal.inner
    this.doorGoal.west = this.st.doorOpen ? 1 : 0
    this.doorT.west = this.doorGoal.west
    this.applyDoors()
    this.pos.set(start[0], EYE, start[1])
    this.yaw = start[2]
    this.ready = true
    this.afterMove(true)
    this.setArea(areaAt(this.pos.x, this.pos.z))
    this.update(this.st)
    this.resize()
    this.kick()
  }

  // ───────── الحالة من الواجهة ─────────

  update(next: EngineState) {
    const prev = this.st
    this.st = next
    if (!this.ready) return
    if (next.inside && !prev.inside) { this.doorGoal.main = 0; setTimeout(() => { this.doorGoal.inner = 1; this.kick() }, this.reduced ? 0 : 1200) }
    if (next.inside) { this.doorGoal.main = 0; if (prev.inside) this.doorGoal.inner = 1 }
    this.doorGoal.west = next.doorOpen ? 1 : 0
    if (next.phoneBuzz !== prev.phoneBuzz) this.applyDoors()
    this.applyLights()
    this.placeCharacters()
    this.refreshGlows()
    this.refreshTents()
    this.applyStudy()
    if (next.focus && next.focus !== prev.focus) this.approach(next.focus)
    if (next.phoneBuzz && !prev.phoneBuzz) this.scheduleBuzz()
    this.dirty = true
    this.kick()
  }

  /** صورة الشخصية من رسمها (SVG) */
  setSprite(id: 'om' | 'mizlaj', svg: string, w: number, h: number) {
    if (!this.ready) return
    const img = new Image()
    const markup = svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `)
    img.onload = () => {
      const s = this.world.sprites[id]
      const old = s.material.map
      const tex = new THREE.Texture(img)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.needsUpdate = true
      s.material.map = tex
      s.material.needsUpdate = true
      old?.dispose()
      this.placeCharacters()
      this.dirty = true
      this.kick()
    }
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
  }

  /** ما يعكس مذاكرتها: الضباب، الكشاف البنفسجي، نوافذ الفصول */
  private applyStudy() {
    const st = this.st
    for (const [id, s] of Object.entries(this.world.fog)) {
      const level = st.fog[id] ?? 0
      s.visible = level > 0
      s.material.opacity = 0.25 + 0.6 * level
    }
    this.world.uvMesh.visible = st.uv
    const c = new THREE.Color()
    st.windows.forEach((col, k) => this.world.windows.setColorAt(k, c.set(col || '#1c2a31')))
    if (this.world.windows.instanceColor) this.world.windows.instanceColor.needsUpdate = true
    this.dirty = true
  }

  setPaused(p: boolean) {
    this.paused = p
    if (p) this.keys.clear()
    else { this.dirty = true; this.kick() }
  }

  /** عصا التحريك: x يمين/يسار، y أمام/خلف (−1..1) */
  setMove(x: number, y: number) {
    this.moveIn.x = x
    this.moveIn.y = y
    this.kick()
  }

  look(dx: number, dy: number) {
    if (this.paused) return
    this.tween = null
    this.yaw -= dx * 0.0055
    this.pitch = Math.max(-0.7, Math.min(0.55, this.pitch - dy * 0.0045))
    this.dirty = true
    this.kick()
  }

  key(code: string, down: boolean) {
    if (down) this.keys.add(code)
    else this.keys.delete(code)
    if (down && (code === 'Enter' || code === 'KeyE' || code === 'Space') && this.near) this.ev.onPick(this.near)
    this.kick()
  }

  /** نقرة: اختبار اللمس عند النقر فقط */
  tap(clientX: number, clientY: number): string | null {
    if (!this.ready || this.paused) return null
    const r = this.canvas.getBoundingClientRect()
    const v = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
    this.ray.setFromCamera(v, this.camera)
    // الرسم مخفي لكن اختبار اللمس يشملها
    const active = this.hitGroup.children.filter(c => this.isActive(c.userData.id as string))
    const hits = this.ray.intersectObjects([...active, this.circlePads], false)
    for (const h of hits) {
      if (h.object === this.circlePads && h.instanceId !== undefined) {
        const c = this.world.circles[h.instanceId]
        if (!VISIBLE[this.area].includes(c.area)) continue
        this.arrive = null
        this.goTo(c.x, c.z)
        return null
      }
      const id = h.object.userData.id as string
      if (h.distance < 9) {
        this.ev.onPick(id)
        return id
      }
    }
    return null
  }

  /** انتقال إلى نقطة: مشي هادئ، أو فوري مع تقليل الحركة */
  goTo(x: number, z: number, yaw?: number) {
    const to = new THREE.Vector3(x, EYE, z)
    const y1 = yaw ?? Math.atan2(-(x - this.pos.x), -(z - this.pos.z))
    if (this.reduced) {
      this.pos.copy(to)
      this.yaw = yaw ?? this.yaw
      this.afterMove(true)
      const a = this.arrive
      this.arrive = null
      a?.()
      return
    }
    const dist = to.distanceTo(this.pos)
    this.tween = { from: this.pos.clone(), to, yaw0: this.yaw, yaw1: this.nearestAngle(y1), p0: this.pitch, p1: -0.04, t: 0, dur: Math.max(0.5, dist / (SPEED * 1.6)) }
    this.kick()
  }

  /** «أقرب دليل» وما شابهه: يقف أمام الهدف ويواجهه */
  teleportNear(id: string, onArrive?: () => void) {
    const h = this.world.hot.find(x => x.id === id)
    if (!h) return
    this.arrive = onArrive ?? null
    const [x, , z] = h.at
    const dir = new THREE.Vector2(this.pos.x - x, this.pos.z - z)
    if (dir.lengthSq() < 0.01) dir.set(0, 1)
    dir.normalize().multiplyScalar(1.7)
    let tx = x + dir.x
    let tz = z + dir.y
    ;[tx, tz] = this.freeSpot(tx, tz, x, z)
    const yaw = Math.atan2(-(x - tx), -(z - tz))
    this.goTo(tx, tz, yaw)
  }

  place(x: number, z: number, yaw: number) {
    this.pos.set(x, EYE, z)
    this.yaw = yaw
    this.tween = null
    this.afterMove(true)
  }

  hotspots(): Hot[] {
    return this.world?.hot ?? []
  }

  where(): [number, number, number] {
    return [this.pos.x, this.pos.z, this.yaw]
  }

  resize() {
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    // الوضع العمودي على الجوال: مجال رؤية أوسع
    this.camera.fov = w < h ? 88 : 64
    this.camera.updateProjectionMatrix()
    this.dirty = true
    this.kick()
  }

  dispose() {
    this.running = false
    this.world?.dispose()
    this.renderer.dispose()
  }

  // ───────── الحلقة: تعمل فقط حين يتغير شيء ─────────

  private kick() {
    if (this.running || !this.ready) return
    this.running = true
    this.last = performance.now()
    requestAnimationFrame(this.frame)
  }

  private frame = (t: number) => {
    if (!this.running) return
    const dt = Math.min(0.05, (t - this.last) / 1000)
    this.last = t
    let active = this.force
    if (!this.paused) {
      active = this.step(dt) || active
    }
    if (this.dirty || active) {
      // الضباب يتمايل في الإطارات المرسومة أصلًا فقط (لا يطلب إطارات)، ويقف مع تقليل الحركة
      if (!this.reduced && this.area === 'lobby') {
        const w = t / 9000
        for (const s of Object.values(this.world.fog)) if (s.visible) s.material.rotation = Math.sin(w + s.position.x) * 0.25
      }
      const t0 = performance.now()
      this.renderer.render(this.scene, this.camera)
      this.frames++
      this.dirty = false
      if (active) this.adapt(performance.now() - t0, dt)
    }
    if (active || this.dirty) requestAnimationFrame(this.frame)
    else this.running = false
  }

  /** حركة هذا الإطار؛ true إن كان شيء ما زال يتحرك */
  private step(dt: number): boolean {
    let moving = false
    // المشي: مفاتيح وعصا
    let f = this.moveIn.y
    let s = this.moveIn.x
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) f += 1
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) f -= 1
    if (this.keys.has('KeyD')) s += 1
    if (this.keys.has('KeyA')) s -= 1
    let turn = 0
    if (this.keys.has('ArrowLeft')) turn += 1
    if (this.keys.has('ArrowRight')) turn -= 1
    if (turn) { this.yaw += turn * TURN * dt; this.tween = null; this.arrive = null; moving = true }
    if (f || s) {
      this.tween = null
      this.arrive = null
      const len = Math.min(1, Math.hypot(f, s))
      const k = (SPEED * dt * len) / (Math.hypot(f, s) || 1)
      const sin = Math.sin(this.yaw)
      const cos = Math.cos(this.yaw)
      const dx = (-sin * f + cos * s) * k
      const dz = (-cos * f - sin * s) * k
      this.collideMove(dx, dz)
      moving = true
    }
    if (this.tween) {
      const tw = this.tween
      tw.t = Math.min(1, tw.t + dt / tw.dur)
      const e = tw.t < 0.5 ? 2 * tw.t * tw.t : 1 - Math.pow(-2 * tw.t + 2, 2) / 2
      this.pos.lerpVectors(tw.from, tw.to, e)
      this.yaw = tw.yaw0 + (tw.yaw1 - tw.yaw0) * e
      this.pitch = tw.p0 + (tw.p1 - tw.p0) * e
      if (tw.t >= 1) {
        this.tween = null
        const a = this.arrive
        this.arrive = null
        a?.()
      }
      moving = true
    }
    if (moving) this.afterMove(false)
    // الأبواب
    let anim = false
    for (const k of Object.keys(this.doorT)) {
      const g = this.doorGoal[k]
      if (this.doorT[k] !== g) {
        this.doorT[k] = this.reduced ? g : this.doorT[k] + Math.sign(g - this.doorT[k]) * Math.min(Math.abs(g - this.doorT[k]), dt * 1.2)
        anim = true
      }
    }
    if (anim) this.applyDoors()
    // اهتزاز الجوال ورجفة الشخصيات وبخار القهوة
    const now = performance.now()
    const phone = this.world.props.phone
    if (this.st.phoneBuzz && now < this.buzzUntil) {
      phone.position.x = 44.28 + Math.sin(now / 18) * 0.006
      ;(this.world.phoneScreen.material as THREE.MeshBasicMaterial).color.set(Math.sin(now / 90) > 0 ? '#cfe3ff' : '#7fa9de')
      anim = true
    } else if (phone.position.x !== 44.28) {
      phone.position.x = 44.28
      this.dirty = true
    }
    if (this.area === 'security' && !this.reduced) {
      const st = this.world.props.steam
      st.position.y = 1.04 + ((now / 1600) % 1) * 0.08
      ;(st as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.opacity = 0.35 * (1 - ((now / 1600) % 1))
      st.lookAt(this.camera.position.x, st.position.y, this.camera.position.z)
      anim = true
    }
    for (const id of ['om', 'mizlaj'] as const) {
      const busy = id === 'om' ? this.st.omBusy : this.st.mizlajBusy
      const s = this.world.sprites[id]
      const base = this.baseOf(id)
      if (busy && !this.reduced && s.visible) {
        s.position.x = base[0] + Math.sin(now / 40) * 0.012
        anim = true
        this.wobble[id] = 1
      } else if (this.wobble[id]) {
        s.position.set(...base)
        this.wobble[id] = 0
        this.dirty = true
      }
    }
    for (const [id, t] of Object.entries(this.wobbleProps)) {
      const p = this.world.props[id]
      const left = t - now
      if (left > 0) { p.rotation.z = Math.sin(now / 25) * 0.15 * (left / 400); anim = true }
      else if (p.rotation.z !== 0 && id !== 'keys' && id !== 'glasses') { p.rotation.z = 0; this.dirty = true }
      else if (left <= 0) delete this.wobbleProps[id]
    }
    return moving || anim
  }

  private wobbleProps: Record<string, number> = {}

  /** لمسة على غرض في الصينية: يهتز قليلًا دون نص */
  nudge(id: string) {
    if (!this.world.props[id]) return
    this.wobbleProps[id] = performance.now() + 400
    this.kick()
  }

  private scheduleBuzz() {
    const tick = () => {
      if (!this.st.phoneBuzz) return
      this.buzzUntil = performance.now() + 700
      this.kick()
      setTimeout(tick, 2400)
    }
    tick()
  }

  // ───────── التصادم بمستطيلات بسيطة ─────────

  private blocked(x: number, z: number) {
    for (const c of this.world.colliders) {
      if (c.off) continue
      if (x + R > c.x0 && x - R < c.x1 && z + R > c.z0 && z - R < c.z1) return true
    }
    return false
  }

  private collideMove(dx: number, dz: number) {
    if (!this.blocked(this.pos.x + dx, this.pos.z)) this.pos.x += dx
    if (!this.blocked(this.pos.x, this.pos.z + dz)) this.pos.z += dz
  }

  private freeSpot(x: number, z: number, tx: number, tz: number): [number, number] {
    for (let k = 0; k < 12 && this.blocked(x, z); k++) {
      x += (tx - x) * 0.15 + (Math.random() - 0.5) * 0.3
      z += (tz - z) * 0.15 + (Math.random() - 0.5) * 0.3
    }
    return [x, z]
  }

  private afterMove(snap: boolean) {
    this.camera.position.copy(this.pos)
    this.camera.rotation.set(this.pitch, this.yaw, 0)
    const a = areaAt(this.pos.x, this.pos.z)
    if (a !== this.area) this.setArea(a)
    this.updateNear()
    this.updateArrow()
    this.dirty = true
    this.kick()
    clearTimeout(this.restTimer)
    this.restTimer = window.setTimeout(() => this.ev.onRest(this.where()), snap ? 0 : 900)
  }

  private setArea(a: Area) {
    this.area = a
    const vis = VISIBLE[a]
    for (const [k, g] of Object.entries(this.world.groups)) g.visible = vis.includes(k as Area)
    this.refreshCircles()
    this.applyLights()
    if (a === 'vestibule' && !this.st.inside) this.ev.onVestibule()
    this.ev.onArea(a)
  }

  private updateNear() {
    let best: string | null = null
    let bd = Infinity
    for (const h of this.world.hot) {
      if (!this.isActive(h.id) || h.area !== this.area) continue
      const d = Math.hypot(h.at[0] - this.pos.x, h.at[2] - this.pos.z)
      if (d < h.near && d < bd) { bd = d; best = h.id }
    }
    if (best !== this.near) {
      this.near = best
      this.ev.onNear(best)
      this.refreshGlows()
    }
  }

  private isActive(id: string) {
    if (id.startsWith('uv:')) return this.st.uv
    if (id === 'phone') return this.st.phoneBuzz
    if (['keys', 'cup', 'glasses', 'notebook'].includes(id)) return true
    if (id === 'om' || id === 'mizlaj') return this.st.characters
    if (id === 'reader') return !this.st.covering || !this.st.characters
    return true
  }

  private refreshGlows() {
    if (!this.glows) return
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    this.world.hot.forEach((h, i) => {
      const d = Math.hypot(h.at[0] - this.pos.x, h.at[2] - this.pos.z)
      const show = this.isActive(h.id) && h.area === this.area && d < h.near && !['keys', 'cup', 'glasses', 'notebook'].includes(h.id) && !h.id.startsWith('uv:')
      const at = h.id === 'mizlaj' ? this.baseOf('mizlaj') : h.at
      m.makeScale(show ? 1 : 0, show ? 1 : 0, show ? 1 : 0).setPosition(at[0], at[1] + (h.id === 'mizlaj' ? 0.25 : 0.12), at[2])
      this.glows.setMatrixAt(i, m)
      this.glows.setColorAt(i, c.set(this.st.seen.has(h.id) ? C.ok : C.torch))
    })
    this.glows.instanceMatrix.needsUpdate = true
    if (this.glows.instanceColor) this.glows.instanceColor.needsUpdate = true
    this.dirty = true
  }

  /** الملصقات تُختم «تم» حين يُفتح دليلها (تُرسم فقط إذا تغيّر ما فُتح)، وضوء القارئ يتبع الباب */
  private seenKey = ''
  private refreshTents() {
    const key = [...this.st.seen].sort().join(',')
    if (key !== this.seenKey) {
      this.seenKey = key
      this.world.posters.draw(this.st.seen)
    }
    const { red, green } = this.world.readerLeds
    ;(red.material as THREE.MeshBasicMaterial).color.set(this.st.doorOpen ? '#3a1a17' : '#ff3b2f')
    ;(green.material as THREE.MeshBasicMaterial).color.set(this.st.doorOpen ? '#3dff8c' : '#1b3a2a')
  }

  /** أيقونات الملصقات من رسمها في الواجهة */
  setPosterIcons(svgs: Record<string, string>) {
    if (!this.ready) return
    this.world.posters.setIcons(svgs, this.st.seen, () => { this.dirty = true; this.kick() })
  }

  private refreshCircles() {
    const m = new THREE.Matrix4()
    const flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2)
    this.world.circles.forEach((c, i) => {
      const show = VISIBLE[this.area].includes(c.area)
      m.copy(flat).setPosition(c.x, 0.03, c.z)
      if (!show) m.makeScale(0, 0, 0)
      this.circleMesh.setMatrixAt(i, m)
      this.circlePads.setMatrixAt(i, m)
    })
    this.circleMesh.instanceMatrix.needsUpdate = true
    this.circlePads.instanceMatrix.needsUpdate = true
    // اختبار اللمس يعتمد على الكرة المحيطة؛ تُحسب من جديد كلما تغيرت المصفوفات
    this.circleMesh.computeBoundingSphere()
    this.circlePads.computeBoundingSphere()
  }

  private updateArrow() {
    const t = this.st.target
    if (!t) { this.arrow.visible = false; return }
    const dx = t[0] - this.pos.x
    const dz = t[1] - this.pos.z
    const d = Math.hypot(dx, dz)
    this.arrow.visible = d > 2.2
    if (!this.arrow.visible) return
    const ux = dx / d
    const uz = dz / d
    this.arrow.position.set(this.pos.x + ux * 2.4, 0.04, this.pos.z + uz * 2.4)
    this.arrow.rotation.set(-Math.PI / 2, Math.atan2(-ux, -uz), 0)
  }

  private applyDoors() {
    const { main, inner, west } = this.world.doors
    main.leaves.forEach((l, i) => (l.position.x = 43 + (i ? 0.5 : -0.5) + main.slide[i] * this.doorT.main))
    inner.leaves.forEach((l, i) => (l.position.x = 43 + (i ? 0.5 : -0.5) + inner.slide[i] * this.doorT.inner))
    west.leaves[0].position.z = 34 + west.slide[0] * this.doorT.west
    // لا دخول إلى الردهة قبل التقاط الجوال
    const gate = this.world.colliders.find(c => c.id === 'secGate')
    if (gate) gate.off = !this.st.phoneBuzz
    main.collider.off = this.doorT.main > 0.9
    inner.collider.off = this.doorT.inner > 0.9
    west.collider.off = this.doorT.west > 0.9
    this.dirty = true
  }

  private applyLights() {
    // الخارج: ليل بإنارة السور، وسماؤه تتقدم نحو الفجر. الداخل بعد البهو العازل: إنارة طوارئ والكشاف.
    // الغرفة التي فُتح بابها تستعيد أنوارها بلون منطقتها. الكشاف البنفسجي يخفت ما حوله لتبرز الكلمات.
    const st = this.st
    const out = this.area === 'outside' || (this.area === 'vestibule' && !st.inside)
    const restored = this.area === 'lobby' && st.restored
    const lit = st.lit || restored
    const dark = !out && !lit
    this.ambient.color.set(restored ? '#c4ecd4' : '#9fb4c8')
    this.ambient.intensity = st.uv ? 0.2 : out ? 0.7 + 0.5 * st.dawn : lit ? (restored ? 0.85 : 1) : 0.26
    this.hemi.intensity = st.uv ? 0.12 : out ? 0.75 : lit ? 0.6 : 0.2
    this.torch.color.set(st.uv ? '#8f6bff' : '#ffe9a8')
    this.torch.intensity = st.uv ? 34 : dark ? 30 : 0
    const sky = dawnColor(st.dawn)
    const fog = this.scene.fog as THREE.Fog
    fog.color.set(out ? sky : C.night)
    this.renderer.setClearColor(out ? sky : C.night)
    fog.near = out ? 8 : 3
    fog.far = out ? 40 + 30 * st.dawn : 18
    this.dirty = true
  }

  private baseOf(id: 'om' | 'mizlaj'): [number, number, number] {
    if (id === 'om') return this.world.spots.om
    return this.st.covering ? this.world.spots.mizCover : this.world.spots.mizBeside
  }

  private placeCharacters() {
    const { om, mizlaj } = this.world.sprites
    om.visible = this.st.characters && !!om.material.map
    mizlaj.visible = this.st.characters && !!mizlaj.material.map
    om.position.set(...this.baseOf('om'))
    mizlaj.position.set(...this.baseOf('mizlaj'))
    const h = this.world.hot.find(x => x.id === 'mizlaj')
    if (h) {
      const b = this.baseOf('mizlaj')
      h.at = [b[0], 1.1, b[2]]
      const hit = this.hitGroup.children.find(c => c.userData.id === 'mizlaj')
      hit?.position.set(...h.at)
    }
    this.dirty = true
  }

  /** الكاميرا تقترب ممن يتكلم */
  private approach(who: 'om' | 'mizlaj' | 'phone') {
    if (who === 'om') this.goTo(44.6, 31.4, -Math.PI / 2)
    else if (who === 'mizlaj') {
      const b = this.baseOf('mizlaj')
      this.goTo(b[0] + 2.1, b[2], Math.PI / 2)
    } else this.goTo(43.0, 38.12 + 0.05, -Math.PI / 2)
  }

  private nearestAngle(a: number) {
    let d = a - this.yaw
    while (d > Math.PI) d -= Math.PI * 2
    while (d < -Math.PI) d += Math.PI * 2
    return this.yaw + d
  }

  /** دقة الرسم تنخفض وحدها إذا ثقل الرسم؛ وإن بقي ثقيلًا: النسخة الخفيفة */
  private adapt(ms: number, dt: number) {
    const slowFrame = ms > SLOW_MS || dt > 0.045
    this.slow = slowFrame ? this.slow + 1 : Math.max(0, this.slow - 1)
    if (this.slow < 45) return
    this.slow = 0
    if (this.dpr > MIN_DPR) {
      this.dpr = Math.max(MIN_DPR, this.dpr - 0.25)
      this.renderer.setPixelRatio(this.dpr)
      this.resize()
    } else this.ev.onWeak()
  }

  /** للقياس */
  get dprNow() {
    return this.dpr
  }

  get areaNow() {
    return this.area
  }
}
