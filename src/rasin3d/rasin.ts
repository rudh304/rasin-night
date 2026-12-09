// بيئة رَصين: نموذج Blender (public/models/rasin.glb) بأسلوب §12، والسماء والأضواء والخطوط المضيئة.
// كل ما هنا داخل مجموعة مزاحة (+40، +30) فتصير الإحداثيات إحداثيات مخطط الموقع A-100:
// x من الغرب للشرق (0–80)، z من الشمال للجنوب (0–60)، كما في building.json وحالة القصة المحفوظة.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { C, F, glow, lookFor, painted, radial, screen, v } from './look'
import { WANTED } from './wanted'
import { buildGate, buildPoster, buildTray, type Gate, type Tray } from './props'

/** نقطة Blender → إحداثيات الموقع في three */
export const site = (x: number, y: number, z: number) => v(x, y, z).add(new THREE.Vector3(40, 0, 30))

export interface Rasin {
  /** كل محتوى المبنى (مزاح إلى إحداثيات الموقع) */
  world: THREE.Group
  /** ضلفتا كل باب زجاجي في البهو العازل، وموضعهما المغلق */
  doors: Record<'main' | 'inner', { leaves: THREE.Object3D[]; x0: number[]; dir: number[] }>
  /** أجزاء الجوال في الصينية، وضوء شاشته */
  phone: { parts: THREE.Object3D[]; light: THREE.PointLight; screen: THREE.MeshBasicMaterial | null }
  /** مِزلاج: مجموعة تتحرك عن القارئ، وعينان تنفتحان */
  mizlaj: { group: THREE.Group; eyes: THREE.Group }
  /** أم ورق (للهزة حين تطبع) */
  om: THREE.Group
  /** أجزاء كل شيء يُلمس (للمعة حوافه) */
  objects: Record<string, THREE.Object3D[]>
  /** CHANGES-6 §6: باب البوابة، وصينية التفتيش بأغراضها (إحداثيات الموقع) */
  gate: Gate
  tray: Tray
  /** CHANGES-6 §4: ملصق «ما يسرقه منك النسيان» بجانب لوحة المطلوبين */
  poster: ReturnType<typeof buildPoster>
}

function sky(scene: THREE.Scene, renderer: THREE.WebGLRenderer, moonAt: THREE.Vector3) {
  // قبة سماء كحلية متدرجة
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#0B1226') }, mid: { value: new THREE.Color(C.n3) }, bot: { value: new THREE.Color(C.n1) } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 p;
      void main(){ float h = p.y; vec3 c = h > 0.0 ? mix(mid, top, pow(smoothstep(0.0, 0.7, h), 0.6)) : bot; gl_FragColor = vec4(c, 1.0); }`,
  })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), m)
  dome.renderOrder = -2
  scene.add(dome)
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
  // قمر صغير بهالة تتلاشى إلى الصفر (منحنى أُسّي، بلا حافة)
  const stops: [number, string][] = []
  for (let i = 0; i <= 12; i++) {
    const r = i / 12
    stops.push([r, `rgba(255,236,190,${(0.38 * Math.exp(-5.5 * r) * (1 - r * r)).toFixed(4)})`])
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(stops), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }))
  halo.scale.setScalar(60)
  const disc = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radial([[0, '#FFF8E6'], [0.85, '#FBEFCF'], [0.97, 'rgba(251,239,207,.6)'], [1, 'rgba(251,239,207,0)']]),
    fog: false, depthWrite: false, transparent: true,
  }))
  disc.scale.setScalar(22)
  for (const o of [halo, disc]) {
    o.position.copy(moonAt)
    scene.add(o)
  }
  const moonLight = new THREE.DirectionalLight('#9FB8D6', 0.7)
  moonLight.position.copy(moonAt)
  scene.add(moonLight)
}

/** لوحة المطلوبين (دليل 1.10): ثلاثة عشر ملصقًا، على كل منها اسم الهجوم حرفيًا من ch1.md ورقمه */
async function wantedTexture(): Promise<THREE.CanvasTexture> {
  try { await document.fonts?.load('700 34px Alexandria') } catch { /* الخط الاحتياطي */ }
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1024
  const g = c.getContext('2d')!
  g.fillStyle = '#5B4334'
  g.fillRect(0, 0, 2048, 1024)
  g.fillStyle = '#4A3628'
  g.fillRect(16, 16, 2016, 992)
  const W = 250, H = 440
  // يلتف النص داخل عرض الملصق دون تغيير كلماته
  const wrap = (text: string, max: number) => {
    const out: string[] = []
    for (const w of text.split(' ')) {
      const last = out[out.length - 1]
      if (last && g.measureText(last + ' ' + w).width <= max) out[out.length - 1] = last + ' ' + w
      else out.push(w)
    }
    return out
  }
  WANTED.forEach((name, i) => {
    const row = i < 7 ? 0 : 1, col = row ? i - 7 : i
    const x = 59 + col * 280 + (row ? 140 : 0), y = 40 + row * 500
    g.save()
    g.translate(x + W / 2, y + H / 2)
    g.rotate(((i * 37) % 9 - 4) * 0.01)
    g.fillStyle = '#EFE6D2'
    g.fillRect(-W / 2, -H / 2, W, H)
    g.fillStyle = '#AE3F2A'
    g.fillRect(-W / 2, -H / 2, W, 62)
    g.fillStyle = '#FAFAF7'
    g.font = '700 40px Alexandria, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(String(i + 1), 0, -H / 2 + 33)
    // صورة المطلوب: ظل بلا ملامح
    g.fillStyle = '#22395A'
    g.beginPath()
    g.arc(0, -H / 2 + 120, 36, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.ellipse(0, -H / 2 + 196, 62, 34, 0, Math.PI, 0)
    g.fill()
    // الاسم: العربي ثم الإنجليزي كما في الملف
    const m = name.match(/^([^A-Za-z]*?)\s*([A-Za-z].*)$/)
    const ar = m ? m[1].trim() : name, en = m ? m[2] : ''
    let ty = -H / 2 + 248
    g.fillStyle = '#1B2226'
    if (ar) {
      g.direction = 'rtl'
      g.font = '700 32px Alexandria, sans-serif'
      for (const l of wrap(ar, W - 26)) { g.fillText(l, 0, ty); ty += 40 }
    }
    g.direction = 'ltr'
    g.font = `${ar ? 500 : 700} ${ar ? 24 : 30}px Alexandria, sans-serif`
    g.fillStyle = ar ? '#3A5577' : '#1B2226'
    for (const l of wrap(en, W - 26)) { g.fillText(l, 0, ty); ty += ar ? 30 : 38 }
    g.fillStyle = '#F2C94C'
    g.beginPath()
    g.arc(0, -H / 2, 8, 0, Math.PI * 2)
    g.fill()
    g.restore()
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** intro: لقطة شاشة البدء (بلا لوحة الاسم، والقمر أسفل بعيدًا عن العنوان) */
export async function buildRasin(scene: THREE.Scene, renderer: THREE.WebGLRenderer, opts: { url?: string; intro?: boolean } = {}): Promise<Rasin> {
  const url = opts.url ?? '/models/rasin.glb'
  scene.background = new THREE.Color(C.ink)
  sky(scene, renderer, opts.intro ? v(53.6, 283.6, 236.7) : v(70, 258, 268))
  scene.add(new THREE.HemisphereLight('#4E6A92', C.n1, 2.3))
  scene.add(new THREE.AmbientLight(C.n3, 1.2))

  const world = new THREE.Group()
  world.position.set(40, 0, 30)
  scene.add(world)
  const add = (o: THREE.Object3D) => { world.add(o); return o }

  // خطوط أرضية مضيئة بلون المنطقة (§12)
  const strip = (x0: number, y0: number, x1: number, y1: number, z: number, hex: string, h = 0.025) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), h, Math.abs(y1 - y0)), glow(hex, 1.5))
    m.position.copy(v((x0 + x1) / 2, (y0 + y1) / 2, z + h / 2))
    add(m)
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
  const point = (x: number, y: number, z: number, hex: string, k: number, d: number) => {
    const l = new THREE.PointLight(hex, k, d, 1.6)
    l.position.copy(v(x, y, z))
    add(l)
    return l
  }
  point(3, -15.4, 3.9, '#FFD98A', 22, 12)    // سقف البوابة الحجرية
  point(3, -12, 3.2, '#FFE6B0', 8, 7)        // البهو العازل
  point(-1.5, -12, 3.0, '#FFD98A', 5, 5)     // خزائن الأمانات (تُرى من الساحة)
  point(7.5, -12, 3.0, '#FFD98A', 5, 5)      // نقطة الحراسة
  point(2.5, -8, 3.1, '#E8EEFF', 5, 9)       // الفحص الأمني
  point(0, -2.5, 3.2, '#FFDDB0', 14, 16)     // الردهة: إنارة دافئة
  point(-5.6, -0.2, F + 3.0, '#FFD08A', 10, 7) // فوق لوحة المطلوبين والمقعد
  point(-1.3, -4.9, F + 3.0, '#FFD08A', 10, 7) // فوق الجلسة ولوحة الإرشاد
  point(7.0, -2.0, F + 3.1, '#FFD08A', 7, 8)  // اللوحتان الفنيتان
  point(-14, -20, 1.0, '#FFD98A', 18, 24)    // غسل الواجهة من الساحة (غربًا)
  point(18, -20, 1.0, '#FFD98A', 18, 24)     // وشرقًا
  point(8.2, -2.75, F + 2.9, '#FFD08A', 6, 5) // غسل دافئ للجدار خلف الاستقبال
  const deskLight = new THREE.SpotLight('#FFD9A0', 6, 9, 0.8, 0.9, 1.4)
  deskLight.position.copy(v(4.4, -2.75, F + 3.3))
  deskLight.target.position.copy(v(6.6, -2.75, F + 0.6))
  add(deskLight)
  add(deskLight.target)
  // ضوء شاشة الجوال: ينبض حين يرن
  const phoneLight = point(5.79, -9.415, F + 0.95, '#9FB8FF', 0, 2.2) as THREE.PointLight

  // بقعة ضوء دافئ من المدخل على أرض الساحة
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshBasicMaterial({
    map: radial([[0, 'rgba(255,214,130,.55)'], [0.45, 'rgba(255,200,110,.18)'], [1, 'rgba(255,200,110,0)']]),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  pool.rotation.x = -Math.PI / 2
  pool.position.copy(v(3, -17.6, 0.02))
  add(pool)

  // نوافذ مضاءة بدفء في الطابق الثاني (خلف الزجاج)، والبقية كحلية
  const bay = 36.8 / 14
  for (const k of [6, 7, 9]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(bay - 0.75, 2.9), new THREE.MeshBasicMaterial({
      map: radial([[0, '#FFE2A0'], [0.6, '#F2C94C'], [1, '#C9922F']]), toneMapped: false,
    }))
    w.position.copy(v(-18.4 + (k + 0.5) * bay, -12.7, 10.0))
    add(w)
  }

  // خلفية الاستقبال على الجدار الشرقي خلف أم ورق مباشرة: لوح، شاشات مضيئة، ولوحة «رَصين»
  const backdrop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.1, 2.8), painted({ color: '#2C4566', grad: [F, F + 3.2, 0.75, 1.1], rim: 0.4 }))
  backdrop.position.copy(v(8.82, -2.75, F + 1.55))
  add(backdrop)
  const wallScreens = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.65), screen('control_wall', 1.15, false))
  wallScreens.rotation.y = -Math.PI / 2
  wallScreens.position.copy(v(8.755, -2.75, F + 1.95))
  add(wallScreens)
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.73, 2.03), painted({ color: C.ink, rim: 0.5 }))
  bezel.position.copy(v(8.79, -2.75, F + 1.95))
  add(bezel)

  // لوحة المطلوبين على الجدار الخشبي الشمالي فوق المقعد (دليل 1.10)
  // سطوع ثابت تحت عتبة التوهج: إنارة المقعد والكشاف لا تحرق الأسماء
  const wanted = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: await wantedTexture(), color: new THREE.Color(0.74, 0.74, 0.74) }))
  wanted.position.copy(v(-5.8, 0.72, F + 1.95))
  add(wanted)

  // ───────── النموذج ─────────
  const draco = new DRACOLoader().setDecoderPath('/draco/')
  const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync(url)
  draco.dispose()
  const root = gltf.scene
  let phoneScreen: THREE.MeshBasicMaterial | null = null
  root.traverse(o => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    // صينية السير في النموذج تُحذف: صينية التفتيش الجديدة تتحرك مكانها (CHANGES-6 §6)؛ صواني الطاولة تبقى
    // three يحذف النقاط من أسماء العقد: int.tray ← inttray
    if (o.name === 'inttray') dropTriangles(mesh.geometry, p => p.x > 4.5)
    // وحافتها وما عليها من خامات أخرى: كل مثلث فوق سطح السير عند مدخله
    else if (o.name.startsWith('int')) dropTriangles(mesh.geometry, p => p.x > 5.35 && p.x < 6.2 && p.y > 0.93 && p.y < 1.15 && p.z > 9.0 && p.z < 9.9, true)
    const src = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material
    mesh.material = lookFor(src?.name ?? '', o.name)
    if (o.name.startsWith('اسم_رصين') || o.name.startsWith('فتحة_رصين')) mesh.material = glow(C.yellow, 1.6)
    if (o.name.startsWith('شاشة_الجوال')) {
      phoneScreen = (mesh.material as THREE.MeshBasicMaterial).clone()
      mesh.material = phoneScreen
    }
  })
  world.add(root)

  const place = (o: THREE.Object3D | undefined, s: number, p: THREE.Vector3, rotY = 0) => {
    if (!o) return
    const c = o.clone()
    c.scale.multiplyScalar(s)
    c.position.set(0, 0, 0)
    const g = new THREE.Group()
    g.add(c)
    g.position.copy(p)
    g.rotation.y = rotY
    add(g)
  }
  const word = root.getObjectByName('اسم_رصين')
  const fatha = root.getObjectByName('فتحة_رصين')
  // «رَصين» كبير مضيء على التاج الحجري فوق المدخل، يُرى من البوابة
  if (!opts.intro) {
    place(word, 1.3, v(3.0, -14.06, 11.75))
    place(fatha, 1.3, v(4.6, -14.06, 12.45))
  }
  // لوحة «رَصين» مضيئة فوق الشاشات خلف أم ورق
  place(word, 0.3, v(8.76, -2.75, F + 2.5), -Math.PI / 2)
  place(fatha, 0.3, v(8.76, -2.75 - 1.25 * 0.3, F + 2.5 + 0.42 * 0.3), -Math.PI / 2)
  // نبتتان على طرفي الجدار خلفها: النبتة ثلاث عقد منفصلة (أصيص، تربة، أوراق) بنفس الموضع
  const parts = ['potted_plant_02_pot', 'potted_plant_02_dirt', 'potted_plant_02_leaves']
    .map(n => root.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o)
  for (const y of [-1.35, -4.15]) {
    for (const part of parts) {
      const p = part.clone()
      p.position.copy(v(8.35, y, F))
      p.scale.multiplyScalar(1.3)
      add(p)
    }
  }

  // ───────── ما يتحرك ─────────
  const byPrefix = (pre: string) => {
    const out: THREE.Object3D[] = []
    root.traverse(o => { if (o.name.startsWith(pre) && (o as THREE.Mesh).isMesh) out.push(o) })
    return out
  }
  // ضلفتا كل باب: اليسرى تنزلق غربًا واليمنى شرقًا
  const doorOf = (pre: string) => {
    const leaves = [...byPrefix(pre + '0'), ...byPrefix(pre + '1')]
    return { leaves, x0: leaves.map(l => l.position.x), dir: leaves.map(l => (l.name.startsWith(pre + '0') ? -1 : 1)) }
  }
  const doors = { main: doorOf('door_main_'), inner: doorOf('door_inner_') }

  // الجوال: الشاشة والزجاج والإطار (كل ما صغر حجمه حول موضعه)
  const phoneAt = site(5.79, -9.415, F + 0.77)
  const phoneParts: THREE.Object3D[] = []
  scene.updateMatrixWorld(true)
  const box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3()
  root.traverse(o => {
    if (!(o as THREE.Mesh).isMesh) return
    box.setFromObject(o)
    box.getSize(size)
    box.getCenter(mid)
    if (size.length() < 0.25 && mid.distanceTo(phoneAt) < 0.12) phoneParts.push(o)
  })

  // مِزلاج: كل أجزائه في مجموعة تتحرك معًا؛ وعينان مفتوحتان تظهران حين يصحو
  const miz = new THREE.Group()
  root.add(miz)
  for (const o of byPrefix('مزلاج')) miz.attach(o)
  const eyes = new THREE.Group()
  const white = new THREE.MeshBasicMaterial({ color: '#FAFAF7' }), dark = new THREE.MeshBasicMaterial({ color: '#2B190D' })
  for (const sy of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.058, 24), white)
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.028, 18), dark)
    for (const [m, dx] of [[w, 0], [p, 0.004]] as const) {
      m.rotation.y = -Math.PI / 2
      m.position.copy(v(-7.693 + dx, -1.9 + sy * 0.17, F + 1.654))
      eyes.add(m)
    }
  }
  eyes.visible = false
  miz.add(eyes)

  const om = new THREE.Group()
  root.add(om)
  for (const o of [...byPrefix('أم_ورق'), ...byPrefix('عينا_أم_ورق')]) om.attach(o)

  // ما يلمع حافته لكل شيء يُلمس (الأدلة أغراض منفصلة في النموذج: ev_*)
  const one = (n: string) => [root.getObjectByName(n)].filter((o): o is THREE.Object3D => !!o)
  const objects: Record<string, THREE.Object3D[]> = {
    phone: phoneParts, om: [om], mizlaj: [miz], reader: byPrefix('ev_reader'), door: byPrefix('ev_door'),
    's-1.1': one('لوحة_الإرشاد'), 's-1.2': [wallScreens, bezel], 's-1.3': byPrefix('ev_ctrl_l'), 's-1.4': byPrefix('ev_turn'),
    's-1.5': byPrefix('ev_file'), 's-1.6': byPrefix('ev_xray'), 's-1.7': byPrefix('ev_cam'), 's-1.8': byPrefix('ev_md'),
    's-1.9': byPrefix('ev_ctrl_s'), 's-1.10': [wanted],
  }
  // باب البوابة (1) في فتحة السور، مغلق حتى تُقرأ رسالة التحقيق
  const gate = buildGate(41.35, 44.65, 60.0)
  scene.add(gate.group)
  // صينية التفتيش على مدخل سير جهاز الأشعة
  const tray = buildTray()
  scene.add(tray.group)
  // الملصق الفارغ على الجدار الخشبي يمين لوحة المطلوبين
  const poster = buildPoster()
  poster.mesh.position.set(35.95, 2.02, 29.29)
  scene.add(poster.mesh)
  objects.tray = [tray.group]
  objects.poster = [poster.mesh]

  return { world, doors, phone: { parts: phoneParts, light: phoneLight, screen: phoneScreen }, mizlaj: { group: miz, eyes }, om, objects, gate, tray, poster }
}

/**
 * يحذف من الشكل المدموج المثلثات التي تقع إحدى رؤوسها في المنطقة (all: كل رؤوسها)، بإحداثيات النموذج.
 * الصينية القديمة على مدخل السير مدموجة مع صواني الطاولة، فتُقص وحدها.
 */
function dropTriangles(geo: THREE.BufferGeometry, inside: (p: THREE.Vector3) => boolean, all = false) {
  const pos = geo.getAttribute('position')
  const idx = geo.getIndex()
  if (!idx) return
  const v = new THREE.Vector3()
  const hit = (i: number) => inside(v.fromBufferAttribute(pos, i))
  const keep: number[] = []
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2)
    const drop = all ? hit(a) && hit(b) && hit(c) : hit(a) || hit(b) || hit(c)
    if (!drop) keep.push(a, b, c)
  }
  if (keep.length !== idx.count) geo.setIndex(keep)
}
