// أسلوب رَصين المرسوم (CHANGES-4 §12): لوحة الليل الكحلي، وخامة لكل اسم خامة في public/models/rasin.glb.
// مشترك بين الموقع (src/rasin3d/rasin.ts) ومعاينة preview3d.
import * as THREE from 'three'

/** Blender (X شرقًا، Y شمالًا، Z لأعلى) → three (x، y لأعلى، z جنوبًا)، قبل إزاحة الموقع */
export const v = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y)
/** منسوب أرضية الدور الأرضي */
export const F = 0.15

export const C = {
  ink: '#0F1416', n1: '#16202B', n2: '#1D2C3D', n3: '#22395A', n4: '#3A5577',
  yellow: '#F2C94C', z1: '#6CC296', z2: '#7FA9DE', z3: '#E1B04F', z4: '#F08A72',
}

export function radial(stops: [number, string][]): THREE.CanvasTexture {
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

export function painted(look: Look): THREE.MeshLambertMaterial {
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

export const glow = (hex: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false })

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
  // UV بالمتر: معين الشماغ نحو 8 سم، وورود الشيلة نحو 6 سم
  t.repeat.set(kind === 'flowers' ? 2.6 : 1.6, kind === 'flowers' ? 2.6 : 1.6)
  return t
}

const tex = new THREE.TextureLoader()
export function screen(file: string, k = 0.8, gltf = true): THREE.MeshBasicMaterial {
  const t = tex.load(`/models/tex/${file}.png`)
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = !gltf // إحداثيات UV في glTF مقلوبة عن مستويات three
  t.anisotropy = 8
  return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k) })
}

/** لوحة فنية تضيئها إنارة الردهة (ليست شاشة) */
function pic(file: string): THREE.MeshLambertMaterial {
  const t = tex.load(`/models/tex/${file}.png`)
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = false
  t.anisotropy = 8
  return new THREE.MeshLambertMaterial({ map: t })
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
  art_moon: () => pic('art_moon'),
  art_thread: () => pic('art_thread'),
  // الشخصيتان بألوان reference/characters.html
  ch_beige: () => painted({ color: '#D8CDB4', grad: [0, 1, 1, 1], rim: 0.35 }),
  ch_beige_dk: () => painted({ color: '#BBAE90', grad: [0, 1, 1, 1] }),
  ch_gold: () => painted({ color: C.yellow, grad: [0, 1, 1, 1], rim: 0.6 }),
  ch_brass: () => painted({ color: '#C59A4A', grad: [0, 1, 1, 1], rim: 0.6 }),
  ch_cheek: () => painted({ color: C.z4, grad: [0, 1, 1, 1], rim: 0 }),
  // الورق أخفت قليلًا حتى لا يتوهج تحت إنارة المكتب
  ch_paper: () => painted({ color: '#D9D3C4', grad: [0, 1, 1, 1], rim: 0 }),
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
export function lookFor(name: string, fallback: string): THREE.Material {
  const key = name.replace(/\.\d+$/, '')
  if (!cache.has(key)) {
    const f = LOOKS[key]
    // النماذج المستوردة (أشجار، نباتات، كاميرات، مقاعد): ألوان مرسومة حسب نوعها
    cache.set(key, f ? f() : painted({ color: /leaf|leaves|tree|shrub|plant|bark|branch/i.test(fallback + key) ? '#2F5D57' : C.n4, rim: 0.3 }))
  }
  return cache.get(key)!
}
