// عالم رَصين: البوابة، الساحة، البهو العازل، الفحص الأمني، الردهة.
// الإحداثيات إحداثيات الموقع في reference/rasin-building.json (x غربًا ← شرقًا، z = y شمالًا ← جنوبًا)،
// والمبنى يبدأ عند (20, 14) من الموقع: (x المبنى + 20، y المبنى + 14).
import * as THREE from 'three'
import { makePosters, type PosterItem } from './posters'
import { buildAtlas, type Sign, type Slot } from './atlas'
import { Batch, type AABB } from './geo'

export type Area = 'outside' | 'vestibule' | 'security' | 'lobby'

/** حدود المناطق الداخلية؛ ما سواها «outside» */
const AREA_BOX: Record<Exclude<Area, 'outside'>, [number, number, number, number]> = {
  vestibule: [40, 40, 46, 44],
  security: [37, 36, 49, 40],
  lobby: [32, 29, 49, 36],
}

export function areaAt(x: number, z: number): Area {
  for (const [a, [x0, z0, x1, z1]] of Object.entries(AREA_BOX)) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return a as Area
  return 'outside'
}

/** المنطقة الحالية والمجاورة فقط تُرسم */
export const VISIBLE: Record<Area, Area[]> = {
  outside: ['outside', 'vestibule'],
  vestibule: ['outside', 'vestibule', 'security'],
  security: ['vestibule', 'security', 'lobby'],
  lobby: ['security', 'lobby'],
}

export interface Hot {
  id: string
  area: Area
  at: [number, number, number]
  /** مسافة ظهور النقطة المضيئة */
  near: number
  /** نصف قطر منطقة اللمس */
  hit: number
}

export const C = {
  night: '#0b1114',
  ground: '#151b1d',
  asphalt: '#1b2023',
  walk: '#2a3134',
  plaza: '#434c50',
  concrete: '#5a6569',
  concreteOut: '#3e484c',
  floorIn: '#3b4447',
  ceiling: '#262d30',
  steel: '#8e9ca1',
  steelDark: '#4b575b',
  wood: '#6b4d36',
  woodTop: '#8a6a4e',
  cork: '#8a6a44',
  poster: '#efe6cf',
  green: '#1f2d22',
  leaf: '#2e4a33',
  z1: '#6CC296',
  lock: '#F07467',
  ok: '#6CC296',
  torch: '#F2C94C',
  screen: '#3a6ca3',
  glass: '#6f9fb8',
}

const H_IN = 3.4
const T = 0.2

export interface World {
  groups: Record<Area, THREE.Group>
  colliders: AABB[]
  hot: Hot[]
  circles: { x: number; z: number; area: Area }[]
  doors: Record<'main' | 'inner' | 'west', { leaves: THREE.Object3D[]; slide: number[]; collider: AABB }>
  props: Record<string, THREE.Object3D>
  phoneScreen: THREE.Mesh
  sprites: { om: THREE.Sprite; mizlaj: THREE.Sprite }
  tents: { id: string; x: number; z: number }[]
  /** ملصقات الأدلة (نسيج واحد يُعاد رسمه حين يُفتح دليل أو تصل الأيقونات) */
  posters: ReturnType<typeof makePosters>
  /** ضوءا القارئ: أحمر مقفل، أخضر مفتوح */
  readerLeds: { red: THREE.Mesh; green: THREE.Mesh }
  /** كلمات الكشاف البنفسجي وبصماته */
  uvMesh: THREE.Mesh
  /** ضباب النسيان حول كل دليل */
  fog: Record<string, THREE.Sprite>
  /** نوافذ الفصول السبعة على الواجهة */
  windows: THREE.InstancedMesh
  start: [number, number, number]
  lobbyStart: [number, number, number]
  /** مواضع ثابتة يحتاجها المحرك */
  spots: Record<'om' | 'mizCover' | 'mizBeside' | 'reader' | 'door' | 'board' | 'phone', [number, number, number]>
  dispose: () => void
}

/** أرقام الأدلة على أرض الردهة: 1.1 … 1.9 (ولوحة المطلوبين 1.10 على الجدار) */
const TENTS: [number, number][] = [
  [35.2, 31.2], [37.6, 33.6], [39.4, 30.8], [41.0, 34.8], [43.8, 31.9], [45.0, 34.7], [38.6, 35.3], [34.4, 34.0], [41.4, 32.4],
]

/** مواضع كلمات الكشاف البنفسجي على جدران الردهة: [x, y, z, الاتجاه] */
const UV_SPOTS: [number, number, number, 'n' | 's' | 'e' | 'w'][] = [
  [34.9, 2.85, 29.13, 's'], [37.8, 1.55, 29.13, 's'], [37.9, 2.55, 29.13, 's'], [45.7, 1.45, 29.13, 's'],
  [32.13, 1.7, 30.4, 'e'], [32.13, 2.5, 31.2, 'e'], [32.13, 1.4, 35.4, 'e'], [32.13, 2.85, 35.2, 'e'],
  [33.5, 2.5, 35.87, 'n'], [36.2, 1.75, 35.87, 'n'], [36.1, 2.75, 35.87, 'n'], [39.4, 2.75, 35.87, 'n'],
  [43, 2.9, 35.87, 'n'], [46.2, 1.65, 35.87, 'n'], [46.6, 2.75, 35.87, 'n'], [48.2, 1.3, 35.87, 'n'],
  [48.87, 2.75, 31.0, 'w'], [48.87, 2.75, 34.1, 'w'], [48.87, 0.6, 32.5, 'w'], [38.6, 2.2, 29.13, 's'],
  [44.4, 2.65, 29.13, 's'], [32.13, 0.75, 30.6, 'e'],
]
/** بصمات تظهر بالكشاف البنفسجي */
const FP_SPOTS: [number, number, number, 'n' | 's' | 'e' | 'w'][] = [
  [36.9, 1.0, 29.13, 's'], [32.13, 1.15, 32.9, 'e'], [41.0, 1.1, 35.87, 'n'], [45.2, 1.0, 35.87, 'n'], [48.87, 1.6, 35.4, 'w'], [32.13, 2.2, 29.8, 'e'],
]

/** نسيج ضباب ناعم (مرسوم مرة واحدة) */
function fogTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  for (const [x, y, r] of [[64, 72, 50], [36, 66, 32], [92, 62, 34], [56, 44, 30], [80, 88, 28], [28, 88, 22], [102, 90, 22]]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(214,222,228,0.8)')
    g.addColorStop(0.55, 'rgba(206,214,222,0.35)')
    g.addColorStop(1, 'rgba(200,208,216,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** بصمة إصبع بأقواس متداخلة */
function drawPrint(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save()
  ctx.strokeStyle = '#c9b8ff'
  ctx.lineWidth = 3
  const cx = x + w / 2
  const cy = y + h / 2 + 6
  for (let r = 6; r < Math.min(w, h) / 2 - 4; r += 7) {
    ctx.beginPath()
    ctx.ellipse(cx, cy, r * 0.8, r, 0, Math.PI * 1.1, Math.PI * 1.9 + (r % 14 ? 0.6 : 1))
    ctx.stroke()
  }
  ctx.restore()
}

export async function buildWorld(posterItems: PosterItem[], uvWords: { id: string; word: string }[] = []): Promise<World> {
  const tentIds = posterItems.map(p => p.id)
  const mat = {
    solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    glass: new THREE.MeshBasicMaterial({ color: C.glass, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
  }
  const signs: Record<string, Sign> = {
    rasinFacade: { text: 'رَصين', size: 120, weight: 700, fg: '#e2e7e5' },
    rasinLobby: { text: 'رَصين', size: 96, weight: 700, fg: '#e2e7e5', stripe: C.z1 },
    gate: { text: 'البوابة (1): الزوار والمشاة', size: 40, bg: '#1b2226', fg: '#e2e7e5', stripe: C.z1 },
    main: { text: 'المدخل الرئيسي', size: 40, bg: '#1b2226', stripe: C.z1 },
    security: { text: 'الفحص الأمني والتحقق من الهوية', size: 40, bg: '#1b2226', stripe: C.z1 },
    lobby: { text: 'الردهة والاستقبال', size: 40, bg: '#1b2226', stripe: C.z1 },
    reception: { text: 'الاستقبال', size: 44, bg: '#1b2226', stripe: C.z1 },
    west: { text: 'ممر الزوار ← قاعة التوعية والتدريب', size: 38, bg: '#1b2226', stripe: '#7FA9DE' },
    inner: { text: 'الممر الداخلي · المصاعد', size: 38, bg: '#1b2226', stripe: '#E1B04F' },
    wanted: { text: 'المطلوبون', size: 40, bg: '#ae3f2a', fg: '#f7ecd0' },
    control: { text: 'غرفة الحراسة والتحكم الأمني', size: 34, bg: '#1b2226', stripe: '#F08A72' },
    waiting: { text: 'غرفة الانتظار', size: 34, bg: '#1b2226', stripe: C.z1 },
    lockers: { text: 'خزائن أمانات الزوار', size: 32, bg: '#1b2226', stripe: C.z1 },
    guard: { text: 'نقطة الحراسة', size: 32, bg: '#1b2226', stripe: '#E1B04F' },
    booth: { text: 'الحارس', size: 36, bg: '#1b2226', stripe: '#E1B04F' },
    nums: { text: '1 2 3 4 5 6 7 8 9 10 11 12 13', size: 30, fg: '#ae3f2a' },
    fp: { text: '', draw: { w: 90, h: 110, fn: drawPrint } },
    ...Object.fromEntries(uvWords.map((u, i) => [`uv${i}`, { text: u.word, size: 40, weight: 700, fg: '#d8ccff' }])),
  }
  const { texture, slots } = await buildAtlas(signs)
  const signMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, vertexColors: true })

  const areas: Area[] = ['outside', 'vestibule', 'security', 'lobby']
  const B = Object.fromEntries(areas.map(a => [a, { solid: new Batch(), glow: new Batch(), sign: new Batch() }])) as Record<Area, { solid: Batch; glow: Batch; sign: Batch }>
  const glassB = Object.fromEntries(areas.map(a => [a, new Batch()])) as Record<Area, Batch>
  const colliders: AABB[] = []
  const col = (x0: number, z0: number, x1: number, z1: number, id?: string) => {
    const c: AABB = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), id }
    colliders.push(c)
    return c
  }
  /** لوحة نصية من النسيج، بعرض يتبع نسبة النص */
  const sign = (a: Area, id: string, cx: number, cy: number, cz: number, h: number, facing: 'n' | 's' | 'e' | 'w') => {
    const s: Slot = slots[id]
    B[a].sign.panel(cx, cy, cz, h * s.aspect, h, facing, '#ffffff', s.uv)
  }

  /** جدار أفقي (على خط z) من x0 إلى x1، بفتحات أبواب [a,b]، وعتبة فوق كل فتحة */
  const wallH = (a: Area, z: number, x0: number, x1: number, gaps: [number, number][] = [], hex = C.concrete, h = H_IN) => {
    let x = x0
    for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
      if (g0 > x) { B[a].solid.box(x, 0, z - T / 2, g0, h, z + T / 2, hex, { ao: true }); col(x, z - T / 2, g0, z + T / 2) }
      B[a].solid.box(g0, 2.4, z - T / 2, g1, h, z + T / 2, hex)
      x = g1
    }
    if (x < x1) { B[a].solid.box(x, 0, z - T / 2, x1, h, z + T / 2, hex, { ao: true }); col(x, z - T / 2, x1, z + T / 2) }
    // شريط ضوئي على حافة الأرض بلون المنطقة، من الجهتين
    B[a].glow.box(x0, 0.02, z - T / 2 - 0.03, x1, 0.07, z - T / 2, C.z1)
    B[a].glow.box(x0, 0.02, z + T / 2, x1, 0.07, z + T / 2 + 0.03, C.z1)
  }
  const wallV = (a: Area, x: number, z0: number, z1: number, gaps: [number, number][] = [], hex = C.concrete, h = H_IN) => {
    let z = z0
    for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
      if (g0 > z) { B[a].solid.box(x - T / 2, 0, z, x + T / 2, h, g0, hex, { ao: true }); col(x - T / 2, z, x + T / 2, g0) }
      B[a].solid.box(x - T / 2, 2.4, g0, x + T / 2, h, g1, hex)
      z = g1
    }
    if (z < z1) { B[a].solid.box(x - T / 2, 0, z, x + T / 2, h, z1, hex, { ao: true }); col(x - T / 2, z, x + T / 2, z1) }
    B[a].glow.box(x - T / 2 - 0.03, 0.02, z0, x - T / 2, 0.07, z1, C.z1)
    B[a].glow.box(x + T / 2, 0.02, z0, x + T / 2 + 0.03, 0.07, z1, C.z1)
  }
  /** باب مغلق دائمًا (غرف لا تُدخل الآن): لوح فولاذ بمقبض وضوء أحمر */
  const closedDoorH = (a: Area, x: number, z: number, w: number, facing: 's' | 'n') => {
    const dz = facing === 's' ? T / 2 + 0.01 : -T / 2 - 0.01
    B[a].solid.box(x - w / 2, 0, z - 0.06, x + w / 2, 2.35, z + 0.06, C.steelDark)
    B[a].glow.box(x + w / 2 - 0.25, 1.05, z + dz - 0.01, x + w / 2 - 0.2, 1.25, z + dz + 0.01, C.lock)
  }
  /** نصف أسطواني بسيط مدموج (8 أوجه) */
  const post = (b: Batch, x: number, z: number, r: number, h: number, hex: string) => b.box(x - r, 0, z - r, x + r, h, z + r, hex, { ao: true })

  // ───────── الخارج ─────────
  {
    const o = B.outside
    o.solid.floor(-30, -10, 110, 95, 0, C.ground)
    o.solid.floor(-30, 69, 110, 76, 0.01, C.asphalt)
    for (let x = -28; x < 108; x += 6) o.glow.box(x, 0.012, 72.4, x + 3, 0.02, 72.6, '#6b7478')
    o.solid.floor(-30, 60, 110, 69, 0.015, C.walk)
    o.solid.floor(20, 44, 60, 60, 0.02, C.plaza)
    for (let x = 20; x <= 60; x += 2) o.solid.box(x - 0.02, 0.02, 44, x + 0.02, 0.03, 60, '#2a3134')
    for (let z = 44; z <= 60; z += 2) o.solid.box(20, 0.02, z - 0.02, 60, 0.03, z + 0.02, '#2a3134')
    // المسطح الأخضر غربًا، وأشجار بسيطة
    o.solid.floor(2, 14, 18, 44, 0.02, C.green)
    for (const [x, z] of [[6, 20], [12, 26], [7, 34], [14, 40], [10, 16]]) {
      post(o.solid, x, z, 0.15, 2.2, '#3a2b1e')
      o.solid.box(x - 1.1, 2.2, z - 1.1, x + 1.1, 4.4, z + 1.1, C.leaf)
    }
    // السور الشبكي جنوبًا، بفتحة البوابة (1) بين 41 و45
    const fence = (x0: number, x1: number) => {
      o.solid.box(x0, 2.15, 59.96, x1, 2.25, 60.04, C.steelDark)
      o.solid.box(x0, 1.05, 59.97, x1, 1.12, 60.03, C.steelDark)
      for (let x = x0; x <= x1; x += 0.3) o.solid.box(x - 0.012, 0, 59.985, x + 0.012, 2.2, 60.015, '#5b676b')
      for (let x = x0; x <= x1; x += 2.5) post(o.solid, x, 60, 0.05, 2.4, C.steelDark)
      col(x0, 59.9, x1, 60.1)
    }
    fence(0, 41)
    fence(45, 80)
    for (const x of [0, 80]) {
      for (let z = 0; z <= 60; z += 2.5) post(o.solid, x, z, 0.05, 2.4, C.steelDark)
      o.solid.box(x - 0.03, 2.15, 0, x + 0.03, 2.25, 60, C.steelDark)
    }
    // إنارة كل 14 م على السور
    for (let x = 0; x <= 80; x += 14) {
      if (x > 40 && x < 46) continue
      post(o.solid, x, 60.4, 0.07, 4.2, C.steelDark)
      o.solid.box(x - 0.05, 4.1, 60.1, x + 0.05, 4.2, 60.6, C.steelDark)
      o.glow.box(x - 0.18, 4.0, 60.1, x + 0.18, 4.08, 60.4, '#ffe9a8')
    }
    // البوابة: عمودان ولوح علوي، والمصراعان مفتوحان نحو الخارج
    post(o.solid, 41, 60, 0.18, 3.4, C.steel)
    post(o.solid, 45, 60, 0.18, 3.4, C.steel)
    o.solid.box(40.8, 3.2, 59.85, 45.2, 3.5, 60.15, C.steelDark)
    sign('outside', 'gate', 43, 3.85, 60.17, 0.5, 's')
    for (const x of [41.2, 44.8]) {
      o.solid.box(x - 0.04, 0.05, 60.2, x + 0.04, 2.1, 62.1, '#5b676b')
      o.solid.box(x - 0.05, 1.95, 60.2, x + 0.05, 2.1, 62.1, C.steelDark)
    }
    // كشك الحارس: فارغ ونوره مضاء
    {
      const [bx, bz] = [47, 56]
      o.solid.box(bx, 0, bz, bx + 3, 0.9, bz + 3, C.concreteOut, { ao: true })
      o.solid.box(bx - 0.1, 2.6, bz - 0.1, bx + 3.1, 2.8, bz + 3.1, C.steelDark)
      for (const [x, z] of [[bx, bz], [bx + 3, bz], [bx, bz + 3], [bx + 3, bz + 3]]) post(o.solid, x, z, 0.06, 2.6, C.steelDark)
      glassB.outside.box(bx, 0.9, bz, bx + 3, 2.6, bz + 3, C.glass)
      o.glow.box(bx + 0.4, 2.55, bz + 0.4, bx + 2.6, 2.58, bz + 2.6, '#fff3c4')
      o.solid.box(bx + 0.3, 0.9, bz + 0.3, bx + 2.7, 1.0, bz + 1.0, C.wood)
      o.glow.box(bx + 1.2, 1.0, bz + 0.45, bx + 1.8, 1.35, bz + 0.5, C.screen)
      sign('outside', 'booth', bx + 1.5, 3.05, bz + 3.11, 0.35, 's')
      col(bx, bz, bx + 3, bz + 3)
    }
    // صف الحواجز (22..58 على 52) بممر مشاة عند المسار، ورؤوسها مضيئة
    for (let x = 22; x <= 58.01; x += 1.5) {
      if (x > 41.2 && x < 44.8) continue
      o.solid.box(x - 0.13, 0, 51.87, x + 0.13, 0.85, 52.13, '#6b777b', { ao: true })
      o.glow.box(x - 0.13, 0.85, 51.87, x + 0.13, 0.9, 52.13, '#cfe3ef')
      col(x - 0.13, 51.87, x + 0.13, 52.13)
    }
    // أحواض نباتات ومقاعد على جانبي الساحة
    for (const x of [28, 36, 50, 56]) {
      o.solid.box(x - 0.9, 0, 47.2, x + 0.9, 0.55, 48.0, '#4b575b', { ao: true })
      o.solid.box(x - 0.85, 0.55, 47.25, x + 0.85, 0.95, 47.95, C.leaf)
      col(x - 0.9, 47.2, x + 0.9, 48.0)
    }
    for (const x of [32, 53]) {
      o.solid.box(x - 1, 0.42, 55.2, x + 1, 0.5, 55.7, C.woodTop)
      for (const dx of [-0.9, 0.9]) o.solid.box(x + dx - 0.05, 0, 55.25, x + dx + 0.05, 0.42, 55.65, C.steelDark)
      col(x - 1, 55.2, x + 1, 55.7)
    }
    // الواجهة الجنوبية: زجاج مصفح من 20 إلى 49، وجدار مصمت من 49 إلى 60
    o.solid.box(20, 0, 14, 60, 12, 43.6, C.concreteOut)
    o.solid.box(19.8, 11.8, 13.8, 60.2, 12.3, 44.2, C.steelDark)
    for (let x = 20; x <= 49; x += 2) o.solid.box(x - 0.06, 0, 43.9, x + 0.06, 12, 44.1, C.steelDark)
    for (const y of [4, 8]) o.solid.box(20, y - 0.15, 43.9, 49, y + 0.15, 44.1, C.steelDark)
    glassB.outside.panel(34.5, 6, 44, 29, 12, 's', C.glass)
    // الطابق الأرضي خلف الزجاج: إنارة طوارئ خافتة دافئة
    o.glow.panel(31, 1.8, 43.65, 21.5, 3.2, 's', '#25333a')
    o.glow.panel(47.5, 1.8, 43.65, 3, 3.2, 's', '#25333a')
    for (const x of [24, 29, 34, 38]) o.glow.panel(x, 3.0, 43.6, 1.6, 0.12, 's', '#a8b8bf')
    // نوافذ مضاءة قليلة في الطوابق العليا (ليل)
    o.solid.box(49, 0, 43.9, 60, 12, 44.2, C.concreteOut)
    sign('outside', 'rasinFacade', 54.5, 7.5, 44.22, 2.2, 's')
    o.glow.box(49, 0.02, 44.2, 60, 0.07, 44.25, C.z1)
    // مظلة المدخل ولوحته
    o.solid.box(40.5, 3.2, 44, 45.5, 3.4, 46.2, C.steelDark)
    o.glow.box(41.5, 3.18, 44.4, 44.5, 3.2, 45.8, '#cfe3ef')
    sign('outside', 'main', 43, 3.75, 44.22, 0.45, 's')
    col(20, 43.8, 42, 44.2)
    col(44, 43.8, 60, 44.2)
    col(19.8, 14, 20.2, 44)
    col(59.8, 14, 60.2, 44)
    // حدود المشي الخارجية
    col(14, 44, 19, 75)
    col(61, 44, 66, 75)
    col(14, 74, 66, 79)
    // الكاميرا على الواجهة
    o.solid.box(42.6, 3.5, 44.2, 43.4, 3.7, 44.6, C.steel)
    o.glow.box(42.95, 3.52, 44.6, 43.05, 3.6, 44.62, C.lock)
  }

  // ───────── البهو العازل (G-09): 40–46 × 40–44 ─────────
  {
    const a: Area = 'vestibule'
    B[a].solid.floor(40, 40, 46, 44, 0.01, C.floorIn)
    B[a].solid.floor(41.2, 41, 44.8, 43.4, 0.02, '#1d2326')
    B[a].solid.floor(40, 40, 46, 44, H_IN, C.ceiling, true)
    B[a].glow.box(42, H_IN - 0.03, 41.6, 44, H_IN - 0.01, 41.8, '#cfe3ef')
    wallV(a, 40, 40, 44)
    wallV(a, 46, 40, 44)
    wallH(a, 40, 40, 46, [[42, 44]])
    sign(a, 'security', 43, 2.85, 40.12, 0.36, 's')
    B[a].solid.box(45.4, 3.05, 43.2, 45.8, 3.25, 43.7, C.steel)
    B[a].glow.box(45.55, 3.07, 43.15, 45.65, 3.15, 43.17, C.lock)
  }

  // ───────── الفحص الأمني (G-08): 37–49 × 36–40 ─────────
  {
    const a: Area = 'security'
    const b = B[a]
    b.solid.floor(37, 36, 49, 40, 0.01, C.floorIn)
    b.solid.floor(37, 36, 49, 40, H_IN, C.ceiling, true)
    for (const x of [39, 43, 47]) b.glow.box(x - 0.8, H_IN - 0.03, 37.9, x + 0.8, H_IN - 0.01, 38.1, '#6f7a7e')
    wallV(a, 37, 36, 40)
    // الجدار الشرقي: نافذة غرفة الحراسة على الفحص
    wallV(a, 49, 36, 40, [[36.6, 39.4]], C.concrete)
    b.solid.box(48.9, 0, 36.6, 49.1, 1, 39.4, C.concrete)
    glassB[a].panel(49, 1.7, 38, 2.8, 1.4, 'w', C.glass)
    wallH(a, 40, 37, 40, [[38, 39]])
    wallH(a, 40, 46, 49, [[47, 48]])
    closedDoorH(a, 38.5, 40, 1, 'n')
    closedDoorH(a, 47.5, 40, 1, 'n')
    sign(a, 'lockers', 38.5, 2.75, 39.88, 0.28, 'n')
    sign(a, 'guard', 47.5, 2.75, 39.88, 0.28, 'n')
    wallH(a, 36, 37, 49, [[41.5, 44.5]])
    sign(a, 'lobby', 43, 2.85, 36.12, 0.36, 's')
    sign(a, 'security', 43, 2.85, 39.88, 0.36, 'n')
    // بوابة المعادن (20.5,24 في المبنى)
    for (const x of [39.9, 41.1]) { b.solid.box(x - 0.1, 0, 37.75, x + 0.1, 2.2, 38.25, '#b9c2bf', { ao: true }); col(x - 0.1, 37.75, x + 0.1, 38.25) }
    b.solid.box(39.8, 2.2, 37.75, 41.2, 2.45, 38.25, '#b9c2bf')
    b.glow.box(40.3, 2.3, 38.26, 40.7, 2.38, 38.27, C.ok)
    // جهاز الأشعة (25.8,24) وسيره
    b.solid.box(45.0, 0, 37.55, 46.8, 1.55, 38.45, '#9aa6a3', { ao: true })
    b.solid.box(45.0, 0.8, 37.6, 46.8, 1.2, 38.4, '#1b2226')
    b.glow.box(45.6, 1.56, 37.7, 46.2, 1.58, 37.9, C.lock)
    for (const [x0, x1] of [[43.6, 45.0], [46.8, 48.3]]) {
      b.solid.box(x0, 0.72, 37.6, x1, 0.8, 38.4, '#2e383c')
      for (let x = x0 + 0.1; x < x1; x += 0.2) b.solid.box(x - 0.03, 0.8, 37.62, x + 0.03, 0.82, 38.38, '#55616a')
      for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [37.65, 38.35]) post(b.solid, x, z, 0.03, 0.72, C.steelDark)
    }
    col(43.6, 37.55, 48.3, 38.45)
    // صينية الأمانات على السير
    b.solid.box(43.75, 0.82, 37.7, 44.65, 0.86, 38.3, '#55616a')
    // مكتب الحارس بشاشته
    b.solid.box(47.4, 0, 36.4, 48.8, 0.95, 37.1, C.steelDark, { ao: true })
    b.glow.box(47.8, 0.95, 36.55, 48.3, 1.3, 36.58, C.screen)
    col(47.4, 36.4, 48.8, 37.1)
    // حواجز طابور بحبال
    for (const z of [38.9, 39.5]) for (const x of [38, 39.3]) post(b.solid, x, z, 0.04, 0.95, C.steel)
    b.solid.box(38, 0.86, 38.88, 39.3, 0.9, 38.92, '#ae3f2a')
    b.solid.box(38, 0.86, 39.48, 39.3, 0.9, 39.52, '#ae3f2a')
    // كاميرا (20.4,26.4) و(28.6,22.4)
    b.solid.box(48.3, 3.1, 36.2, 48.8, 3.3, 36.6, C.steel)
    b.glow.box(48.28, 3.15, 36.35, 48.3, 3.22, 36.45, C.lock)
  }

  // ───────── الردهة والاستقبال (G-06): 32–49 × 29–36 ─────────
  {
    const a: Area = 'lobby'
    const b = B[a]
    b.solid.floor(32, 29, 49, 36, 0.01, C.floorIn)
    for (let x = 32; x <= 49; x += 1.5) b.solid.box(x - 0.015, 0.01, 29, x + 0.015, 0.02, 36, '#262d30')
    b.solid.floor(32, 29, 49, 36, H_IN, C.ceiling, true)
    // إنارة طوارئ خافتة في السقف
    for (const [x, z] of [[35, 31], [40, 31], [45, 31], [35, 34.5], [40, 34.5], [45, 34.5]]) b.glow.box(x - 0.6, H_IN - 0.03, z - 0.08, x + 0.6, H_IN - 0.01, z + 0.08, '#5d686c')
    for (const [x, z] of [[32.3, 30], [48.7, 35.6]]) b.glow.box(x - 0.12, 2.6, z - 0.05, x + 0.12, 2.68, z + 0.05, '#fff3c4')
    // الجدار الغربي وبابه المقفل (12,20) → (32,34)، والقارئ بجانبه
    wallV(a, 32, 29, 36, [[33.1, 34.9]])
    sign(a, 'west', 32.12, 2.75, 34, 0.3, 'e')
    // قارئ الباب: جسم معدني، إطار، شاشة، شق البطاقة (الضوءان يُضافان متحركين)
    b.solid.box(32.1, 0.92, 32.16, 32.2, 1.52, 32.64, '#2a3438', { ao: true })
    b.solid.box(32.2, 0.96, 32.2, 32.23, 1.48, 32.6, '#151b1e')
    b.glow.panel(32.235, 1.36, 32.4, 0.3, 0.15, 'e', '#3f97bd')
    b.glow.panel(32.236, 1.36, 32.4, 0.22, 0.02, 'e', '#bfe6f5')
    b.solid.box(32.23, 1.06, 32.28, 32.25, 1.09, 32.52, '#05080a')
    // الجدار الشمالي وبوابات الدوارة الست (19..25، 15) → (39..45، 29)
    wallH(a, 29, 32, 49, [[39, 45]])
    for (let i = 0; i < 6; i++) {
      const x = 39.5 + i
      b.solid.box(x - 0.5, 0, 28.8, x - 0.36, 1.05, 29.6, C.steel, { ao: true })
      glassB[a].panel(x, 0.85, 29.2, 0.7, 0.9, 's', C.glass)
      b.glow.box(x - 0.48, 1.05, 29.0, x - 0.38, 1.07, 29.1, C.lock)
    }
    b.solid.box(44.86, 0, 28.8, 45, 1.05, 29.6, C.steel)
    col(39, 28.8, 45, 29.6)
    // ما وراء البوابات: الممر الداخلي مظلم
    b.solid.box(38.5, 0, 26.8, 45.5, H_IN, 27, '#1a2023')
    b.glow.box(38.5, 0.02, 27, 45.5, 0.07, 27.03, '#E1B04F')
    sign(a, 'inner', 42, 2.85, 29.12, 0.32, 's')
    // اسم رَصين في الردهة
    sign(a, 'rasinLobby', 42, 2.15, 29.12, 0.7, 's')
    // لوحة المطلوبين: 13 ملصقًا (القسم 1.10)
    b.solid.box(33.1, 1.05, 29.1, 36.7, 2.45, 29.18, C.cork)
    b.solid.box(33.0, 0.98, 29.1, 36.8, 1.05, 29.2, C.wood)
    for (let i = 0; i < 13; i++) {
      const col13 = i % 5
      const row = Math.floor(i / 5)
      const px = 33.35 + col13 * 0.65 + (row === 2 ? 0.65 : 0)
      const py = 2.05 - row * 0.42
      b.solid.box(px, py, 29.18, px + 0.45, py + 0.34, 29.2, C.poster)
      b.solid.box(px + 0.15, py + 0.12, 29.2, px + 0.3, py + 0.27, 29.21, '#55616a')
    }
    sign(a, 'wanted', 34.9, 2.62, 29.2, 0.26, 's')
    // الجدار الشرقي: نافذة غرفة الحراسة والتحكم على الردهة
    wallV(a, 49, 29, 36, [[30, 35]])
    b.solid.box(48.9, 0, 30, 49.1, 1, 35, C.concrete)
    glassB[a].panel(49, 1.7, 32.5, 5, 1.4, 'w', C.glass)
    b.solid.box(49.1, 0, 29, 51.5, H_IN, 36, '#141a1c')
    for (let i = 0; i < 5; i++) b.glow.box(49.6, 1.3 + (i % 2) * 0.55, 30.4 + i * 0.95, 49.62, 1.75 + (i % 2) * 0.55, 31.1 + i * 0.95, i === 2 ? '#F08A72' : C.screen)
    sign(a, 'control', 48.88, 2.75, 32.5, 0.26, 'w')
    // الجدار الجنوبي: باب غرفة الانتظار مغلق (14.5,22) → (34.5,36)
    wallH(a, 36, 32, 37, [[34, 35]])
    closedDoorH(a, 34.5, 36, 1, 'n')
    sign(a, 'waiting', 34.5, 2.75, 35.88, 0.26, 'n')
    // كسوة خشبية على الجدار الجنوبي، وسجادة الانتظار، وعمودان
    b.solid.box(37.05, 0, 35.84, 41.4, 2.4, 35.9, C.wood)
    b.solid.box(36.8, 0.012, 33.9, 41.8, 0.03, 35.2, '#3e3428')
    for (const [x, z] of [[38.5, 31.8], [46.5, 34.2]]) { b.solid.box(x - 0.3, 0, z - 0.3, x + 0.3, H_IN, z + 0.3, '#6b777b', { ao: true }); col(x - 0.3, z - 0.3, x + 0.3, z + 0.3) }
    // خلف الاستقبال: لوح خشبي واسم رَصين
    b.solid.box(46.4, 0, 29.12, 48.8, 2.9, 29.2, C.wood)
    sign(a, 'rasinLobby', 47.6, 2.0, 29.22, 0.55, 's')
    // مكتب الاستقبال (28,16.4) → (48,30.4): أم ورق عليه
    b.solid.box(45.5, 0, 29.9, 46.2, 1.08, 33.0, C.wood, { ao: true })
    b.solid.box(45.4, 1.08, 29.85, 46.35, 1.14, 33.1, C.woodTop)
    b.solid.box(46.2, 0, 29.9, 48.7, 0.78, 30.6, C.wood, { ao: true })
    b.glow.box(45.39, 0.15, 30.0, 45.4, 0.2, 32.9, C.z1)
    // لوحة «الاستقبال» على واجهة المكتب، تحت أم ورق لا أمامها
    sign(a, 'reception', 45.38, 0.62, 31.45, 0.24, 'w')
    col(45.4, 29.85, 48.7, 33.1)
    // جلوس الزوار وأحواض نباتات
    for (const x0 of [37.4, 39.6]) {
      b.solid.box(x0, 0.42, 35.25, x0 + 1.8, 0.5, 35.75, C.woodTop)
      b.solid.box(x0, 0.5, 35.65, x0 + 1.8, 0.95, 35.75, C.wood)
      for (const x of [x0 + 0.1, x0 + 1.7]) b.solid.box(x - 0.04, 0, 35.3, x + 0.04, 0.42, 35.7, C.steelDark)
      col(x0, 35.25, x0 + 1.8, 35.8)
    }
    for (const [x, z] of [[32.5, 29.5], [44.3, 35.5], [48.4, 35.4]]) {
      b.solid.box(x - 0.3, 0, z - 0.3, x + 0.3, 0.6, z + 0.3, '#3a4549', { ao: true })
      b.solid.box(x - 0.36, 0.6, z - 0.36, x + 0.36, 1.25, z + 0.36, C.leaf)
      col(x - 0.3, z - 0.3, x + 0.3, z + 0.3)
    }
    // مفتاح الإنارة قرب مدخل الفحص
    b.solid.box(41.15, 1.1, 35.88, 41.45, 1.42, 35.9, '#d3dbd8')
    // كاميرات (8.6,15.4 → 48.6,29.4) و(12.4,21.6 → 32.4,35.6)
    for (const [x, z] of [[48.4, 29.4], [32.6, 35.6]]) {
      b.solid.box(x - 0.2, 3.15, z - 0.2, x + 0.2, 3.35, z + 0.2, C.steel)
      b.glow.box(x - 0.04, 3.13, z - 0.04, x + 0.04, 3.15, z + 0.04, C.lock)
    }
  }

  // ───────── ملصقات الأدلة: لوح قائم لكل دليل يواجه وسط الردهة ─────────
  const CENTER = [40.5, 32.5]
  const standees = tentIds.map((id, i) => {
    const [x, z] = TENTS[i % TENTS.length]
    const dx = CENTER[0] - x
    const dz = CENTER[1] - z
    const facing: 'n' | 's' | 'e' | 'w' = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'e' : 'w') : dz > 0 ? 's' : 'n'
    const along = facing === 'e' || facing === 'w' ? 'z' : 'x'
    const b = B.lobby.solid
    b.box(x - 0.2, 0, z - 0.2, x + 0.2, 0.04, z + 0.2, '#2e383c', { ao: true })
    b.box(x - 0.025, 0.04, z - 0.025, x + 0.025, 0.86, z + 0.025, '#3a4549')
    if (along === 'x') b.box(x - 0.33, 0.84, z - 0.02, x + 0.33, 1.68, z + 0.02, '#4b4236')
    else b.box(x - 0.02, 0.84, z - 0.33, x + 0.02, 1.68, z + 0.33, '#4b4236')
    col(x - 0.22, z - 0.22, x + 0.22, z + 0.22)
    const off = 0.025
    const px = facing === 'e' ? x + off : facing === 'w' ? x - off : x
    const pz = facing === 's' ? z + off : facing === 'n' ? z - off : z
    return { id, x, z, px, pz, facing }
  })

  // ───────── الكشاف البنفسجي: كلمات وبصمات على جدران الردهة ─────────
  const uvB = new Batch()
  const uvHot: Hot[] = []
  uvWords.forEach((u, i) => {
    const [x, y, z, f] = UV_SPOTS[i % UV_SPOTS.length]
    const s = slots[`uv${i}`]
    uvB.panel(x, y, z, 0.2 * s.aspect, 0.2, f, '#ffffff', s.uv)
    uvHot.push({ id: `uv:${i}:${u.id}`, area: 'lobby', at: [x, y, z], near: 8, hit: Math.max(0.3, 0.1 * s.aspect) })
  })
  for (const [x, y, z, f] of FP_SPOTS) uvB.panel(x, y, z, 0.16, 0.2, f, '#ffffff', slots.fp.uv)

  // ───────── التجميع: رسمات قليلة لكل منطقة ─────────
  const groups = Object.fromEntries(areas.map(a => [a, new THREE.Group()])) as Record<Area, THREE.Group>
  const geos: THREE.BufferGeometry[] = []
  for (const a of areas) {
    const add = (batch: Batch, m: THREE.Material, order = 0) => {
      if (batch.empty) return
      const g = batch.geometry()
      geos.push(g)
      const mesh = new THREE.Mesh(g, m)
      mesh.matrixAutoUpdate = false
      mesh.renderOrder = order
      groups[a].add(mesh)
    }
    add(B[a].solid, mat.solid)
    add(B[a].glow, mat.glow)
    add(B[a].sign, signMat, 1)
    add(glassB[a], mat.glass, 2)
  }

  // ───────── الأجزاء المتحركة ─────────
  const leafMat = new THREE.MeshLambertMaterial({ color: '#7fa3b6', transparent: true, opacity: 0.45 })
  const steelMat = new THREE.MeshLambertMaterial({ color: '#3a4549' })
  const leafGeo = new THREE.BoxGeometry(1, 2.35, 0.05)
  geos.push(leafGeo)
  const mkGlassDoor = (a: Area, z: number, collider: AABB) => {
    const leaves = [-0.5, 0.5].map(dx => {
      const m = new THREE.Mesh(leafGeo, leafMat)
      m.position.set(43 + dx, 1.18, z)
      groups[a].add(m)
      return m
    })
    return { leaves, slide: [-0.95, 0.95], collider }
  }
  const doorMain = mkGlassDoor('vestibule', 44, { x0: 42, z0: 43.8, x1: 44, z1: 44.2, id: 'main', off: true })
  const doorInner = mkGlassDoor('vestibule', 40, { x0: 42, z0: 39.8, x1: 44, z1: 40.2, id: 'inner' })
  colliders.push(doorMain.collider, doorInner.collider)
  // بين الفحص والردهة: لا عبور قبل التقاط الجوال (يتحكم به المحرك)
  colliders.push({ x0: 41.5, z0: 35.85, x1: 44.5, z1: 36.15, id: 'secGate' })
  // الباب الغربي للردهة: فولاذ مقفل بلمبة حمراء، ينزلق داخل الجدار حين يُفتح
  const westGeo = new THREE.BoxGeometry(0.08, 2.35, 1.8)
  geos.push(westGeo)
  const westLeaf = new THREE.Mesh(westGeo, steelMat)
  westLeaf.position.set(32, 1.18, 34)
  groups.lobby.add(westLeaf)
  const westCol: AABB = { x0: 31.9, z0: 33.1, x1: 32.1, z1: 34.9, id: 'west' }
  colliders.push(westCol)
  const doors = { main: doorMain, inner: doorInner, west: { leaves: [westLeaf], slide: [-1.75], collider: westCol } }

  // صينية الأمانات: مفاتيح، كوب قهوة يتبخر، نظارة، دفتر، وجوال
  const props: Record<string, THREE.Object3D> = {}
  const prop = (id: string, geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, ry = 0) => {
    geos.push(geo)
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }))
    m.position.set(x, y, z)
    m.rotation.y = ry
    groups.security.add(m)
    props[id] = m
    return m
  }
  prop('keys', new THREE.TorusGeometry(0.04, 0.01, 6, 12), '#c9a24a', 43.88, 0.875, 37.85).rotation.x = Math.PI / 2
  prop('cup', new THREE.CylinderGeometry(0.045, 0.038, 0.11, 10), '#f4f1ea', 44.06, 0.915, 38.17)
  prop('glasses', new THREE.TorusGeometry(0.035, 0.007, 6, 12), '#1b2226', 44.28, 0.87, 37.83).rotation.x = Math.PI / 2
  prop('notebook', new THREE.BoxGeometry(0.16, 0.02, 0.22), '#7a2a1c', 44.48, 0.87, 38.12, 0.2)
  const phone = prop('phone', new THREE.BoxGeometry(0.085, 0.012, 0.17), '#0b0f11', 44.28, 0.872, 38.12, -0.25)
  const screenGeo = new THREE.PlaneGeometry(0.075, 0.15)
  geos.push(screenGeo)
  const phoneScreen = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ color: '#7fa9de' }))
  phoneScreen.rotation.x = -Math.PI / 2
  phoneScreen.position.y = 0.0065
  phone.add(phoneScreen)
  // بخار القهوة: لوحان شفافان يتمايلان
  const steamGeo = new THREE.PlaneGeometry(0.05, 0.12)
  geos.push(steamGeo)
  const steam = new THREE.Mesh(steamGeo, new THREE.MeshBasicMaterial({ color: '#cfd6d4', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }))
  steam.position.set(44.06, 1.04, 38.17)
  groups.security.add(steam)
  props.steam = steam

  // الشخصيتان: صورتان من رسمهما نفسه (تُحمَّل لاحقًا)
  const sprite = (a: Area, x: number, y: number, z: number, w: number, h: number) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }))
    s.position.set(x, y, z)
    s.scale.set(w, h, 1)
    s.visible = false
    groups[a].add(s)
    return s
  }
  const spots = {
    om: [46.85, 1.55, 31.4] as [number, number, number],
    mizCover: [32.55, 0.92, 32.4] as [number, number, number],
    mizBeside: [32.6, 0.92, 31.0] as [number, number, number],
    reader: [32.2, 1.2, 32.4] as [number, number, number],
    door: [32.15, 1.3, 34] as [number, number, number],
    board: [34.9, 1.75, 29.25] as [number, number, number],
    phone: [44.28, 0.9, 38.12] as [number, number, number],
  }
  const sprites = { om: sprite('lobby', ...spots.om, 1.05, 0.95), mizlaj: sprite('lobby', ...spots.mizCover, 1.4, 1.42) }

  // ملصقات الأدلة: رسمة واحدة بنسيجها
  const posters = makePosters(posterItems)
  posters.draw(new Set())
  const posterB = new Batch()
  standees.forEach((s, i) => posterB.panel(s.px, 1.26, s.pz, 0.62, 0.62 / posters.aspect, s.facing, '#ffffff', posters.uv(i)))
  const posterGeo = posterB.geometry()
  geos.push(posterGeo)
  const posterMat = new THREE.MeshLambertMaterial({ map: posters.texture, vertexColors: true })
  groups.lobby.add(new THREE.Mesh(posterGeo, posterMat))
  const tents = standees.map(s => ({ id: s.id, x: s.x, z: s.z }))

  // ضوءا القارئ
  const ledGeo = new THREE.SphereGeometry(0.022, 10, 8)
  geos.push(ledGeo)
  const red = new THREE.Mesh(ledGeo, new THREE.MeshBasicMaterial({ color: '#ff3b2f' }))
  const green = new THREE.Mesh(ledGeo, new THREE.MeshBasicMaterial({ color: '#1b3a2a' }))
  red.position.set(32.25, 1.2, 32.33)
  green.position.set(32.25, 1.2, 32.47)
  groups.lobby.add(red, green)

  const hot: Hot[] = [
    { id: 'phone', area: 'security', at: spots.phone, near: 3.2, hit: 0.35 },
    { id: 'keys', area: 'security', at: [43.88, 0.9, 37.85], near: 2.2, hit: 0.12 },
    { id: 'cup', area: 'security', at: [44.06, 0.95, 38.17], near: 2.2, hit: 0.12 },
    { id: 'glasses', area: 'security', at: [44.28, 0.9, 37.83], near: 2.2, hit: 0.12 },
    { id: 'notebook', area: 'security', at: [44.48, 0.9, 38.12], near: 2.2, hit: 0.14 },
    { id: 'om', area: 'lobby', at: spots.om, near: 3.2, hit: 0.6 },
    { id: 'mizlaj', area: 'lobby', at: [spots.mizCover[0], 1.1, spots.mizCover[2]], near: 3, hit: 0.6 },
    { id: 'reader', area: 'lobby', at: spots.reader, near: 2.6, hit: 0.3 },
    { id: 'door', area: 'lobby', at: spots.door, near: 3, hit: 0.8 },
    { id: 's-1.10', area: 'lobby', at: spots.board, near: 3.2, hit: 0.9 },
    { id: 'switch', area: 'lobby', at: [41.3, 1.26, 35.85], near: 2, hit: 0.25 },
    ...tents.map(t => ({ id: t.id, area: 'lobby' as Area, at: [t.x, 1.26, t.z] as [number, number, number], near: 2.6, hit: 0.5 })),
  ]

  const circles = [
    { x: 43, z: 63.5, area: 'outside' as Area }, { x: 43, z: 57, area: 'outside' as Area }, { x: 43, z: 50, area: 'outside' as Area }, { x: 43, z: 46, area: 'outside' as Area },
    { x: 43, z: 42, area: 'vestibule' as Area },
    { x: 43, z: 38.9, area: 'security' as Area }, { x: 43.2, z: 37.0, area: 'security' as Area },
    { x: 43, z: 34.6, area: 'lobby' as Area }, { x: 38.5, z: 32.6, area: 'lobby' as Area }, { x: 34.4, z: 32.4, area: 'lobby' as Area },
    { x: 44.2, z: 31.4, area: 'lobby' as Area }, { x: 40.6, z: 30.5, area: 'lobby' as Area },
  ]

  const uvMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: true })
  const uvGeo = uvB.geometry()
  geos.push(uvGeo)
  const uvMesh = new THREE.Mesh(uvGeo, uvMat)
  uvMesh.visible = false
  uvMesh.renderOrder = 3
  groups.lobby.add(uvMesh)
  hot.push(...uvHot)

  // ضباب النسيان: سحابة خفيفة حول كل دليل (تظهر للأقسام التي فيها أخطاء)
  const fogTex = fogTexture()
  const fog: Record<string, THREE.Sprite> = {}
  const fogAt = (id: string, x: number, y: number, z: number, w: number, h: number) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, transparent: true, depthWrite: false, opacity: 0, fog: false }))
    s.position.set(x, y, z)
    s.scale.set(w, h, 1)
    s.visible = false
    s.renderOrder = 4
    groups.lobby.add(s)
    fog[id] = s
  }
  tents.forEach(t => fogAt(t.id, t.x, 1.0, t.z, 1.9, 2.0))
  fogAt('s-1.10', spots.board[0], 1.75, 29.7, 4.2, 2)

  // نوافذ المبنى السبع (طابقان علويان): كل باب يُفتح يضيء نافذة فصله بلون منطقته
  const winGeo = new THREE.PlaneGeometry(2.6, 2.2)
  geos.push(winGeo)
  const windows = new THREE.InstancedMesh(winGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 7)
  const wm = new THREE.Matrix4()
  for (let k = 0; k < 7; k++) {
    windows.setMatrixAt(k, wm.makeTranslation(23.5 + k * 3.6, k % 2 ? 10 : 6, 43.68))
    windows.setColorAt(k, new THREE.Color('#1c2a31'))
  }
  groups.outside.add(windows)

  const dispose = () => {
    geos.forEach(g => g.dispose())
    texture.dispose()
    fogTex.dispose()
    ;[mat.solid, mat.glow, mat.glass, signMat, leafMat, steelMat, uvMat, posterMat].forEach(m => m.dispose())
    posters.texture.dispose()
  }

  return {
    groups, colliders, hot, circles, doors, props, phoneScreen, sprites, tents, posters, readerLeds: { red, green }, uvMesh, fog, windows,
    start: [43, 65.5, 0],
    lobbyStart: [43, 34.6, 0],
    spots, dispose,
  }
}
