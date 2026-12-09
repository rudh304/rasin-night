// أغراض CHANGES-6 بأسلوب المشهد (§12): باب البوابة المنزلق، وصينية التفتيش بأغراضها الخمسة،
// وملصق «ما يسرقه منك النسيان» في لوحة المطلوبين. أشكال بسيطة بخامات Lambert، بلا ظلال.
import * as THREE from 'three'
import { C, painted } from './look'

// ───────── باب البوابة: قضبان فولاذية تنزلق شرقًا ─────────
export interface Gate { group: THREE.Group; x0: number }

/** باب البوابة (1) في فتحة السور: من x0 إلى x1 على خط z (إحداثيات الموقع) */
export function buildGate(x0: number, x1: number, z: number): Gate {
  const group = new THREE.Group()
  const steel = painted({ color: '#3B4852', rim: 0.5 })
  const w = x1 - x0, h = 2.1
  const n = Math.round(w / 0.13)
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, h, 0.035), steel, n)
  const m = new THREE.Matrix4()
  for (let i = 0; i < n; i++) bars.setMatrixAt(i, m.makeTranslation(0.06 + i * ((w - 0.12) / (n - 1)), h / 2, 0))
  group.add(bars)
  for (const y of [0.12, 1.05, h - 0.04]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.06), steel)
    rail.position.set(w / 2, y, 0)
    group.add(rail)
  }
  // شريط ضوئي أصفر خافت على حافة الباب: يُرى في الليل
  const led = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, 0.07), new THREE.MeshBasicMaterial({ color: C.yellow }))
  led.position.set(w / 2, h - 0.04, 0)
  group.add(led)
  group.position.set(x0, 0, z)
  return { group, x0 }
}

// ───────── صينية التفتيش ─────────
export interface Tray {
  group: THREE.Group
  /** الأغراض بترتيب سقوطها: الجوال، الساعة، المفاتيح، النظارة، القلم */
  items: THREE.Object3D[]
  /** موضع كل غرض في الصينية */
  rest: THREE.Vector3[]
}

export function buildTray(): Tray {
  const group = new THREE.Group()
  const grey = painted({ color: '#5F6B75', rim: 0.45 })
  // قاع وأربعة جدران قصيرة (طولها على عرض السير)
  const W = 0.56, D = 0.4, H = 0.07, T = 0.014
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), grey)
  base.position.y = T / 2
  group.add(base)
  for (const [w, d, x, z] of [[W, T, 0, D / 2], [W, T, 0, -D / 2], [T, D, W / 2, 0], [T, D, -W / 2, 0]]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), grey)
    wall.position.set(x, H / 2, z)
    group.add(wall)
  }

  const dark = new THREE.MeshLambertMaterial({ color: '#141A22' })
  const metal = painted({ color: '#C9CED4', rim: 0.6 })
  const gold = painted({ color: '#D8B05A', rim: 0.6 })
  const items: THREE.Object3D[] = []

  // الجوال: جسم داكن وشاشة كحلية
  const phone = new THREE.Group()
  phone.add(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.009, 0.155), dark))
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.142), new THREE.MeshBasicMaterial({ color: '#22395A' }))
  glass.rotation.x = -Math.PI / 2
  glass.position.y = 0.0048
  phone.add(glass)
  items.push(phone)

  // ساعة يد: قرص وسوار
  const watch = new THREE.Group()
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 6, 20), new THREE.MeshLambertMaterial({ color: '#5B4334' }))
  strap.rotation.x = Math.PI / 2
  watch.add(strap)
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.01, 18), metal)
  face.position.set(0.034, 0.004, 0)
  watch.add(face)
  items.push(watch)

  // مفاتيح بميدالية: حلقة ومفتاحان وميدالية صفراء
  const keys = new THREE.Group()
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0025, 5, 16), metal)
  ring.rotation.x = Math.PI / 2
  keys.add(ring)
  for (const [a, l] of [[0.5, 0.055], [-0.35, 0.048]]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.003, l), gold)
    k.position.set(Math.sin(a) * (0.017 + l / 2), 0, Math.cos(a) * (0.017 + l / 2))
    k.rotation.y = a
    keys.add(k)
  }
  const fob = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, 0.036), new THREE.MeshLambertMaterial({ color: C.yellow }))
  fob.position.set(-0.03, 0, -0.03)
  keys.add(fob)
  items.push(keys)

  // نظارة: عدستان وجسر
  const glasses = new THREE.Group()
  for (const x of [-0.028, 0.028]) {
    const lens = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0028, 5, 18), dark)
    lens.rotation.x = Math.PI / 2
    lens.position.x = x
    glasses.add(lens)
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.003, 0.004), dark)
  glasses.add(bridge)
  items.push(glasses)

  // قلم
  const pen = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 8), new THREE.MeshLambertMaterial({ color: '#2B4F8A' }))
  body.rotation.z = Math.PI / 2
  pen.add(body)
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.014, 8), metal)
  tip.rotation.z = -Math.PI / 2
  tip.position.x = 0.077
  pen.add(tip)
  items.push(pen)

  const rest = [
    new THREE.Vector3(-0.15, 0.019, 0.02),
    new THREE.Vector3(0.02, 0.02, 0.1),
    new THREE.Vector3(0.15, 0.018, 0.08),
    new THREE.Vector3(0.12, 0.018, -0.1),
    new THREE.Vector3(-0.02, 0.019, -0.12),
  ]
  items.forEach((it, i) => {
    it.position.copy(rest[i])
    it.rotation.y = [0.3, -0.5, 0.9, 0.15, -0.25][i]
    group.add(it)
  })
  return { group, items, rest }
}

// ───────── ملصق «ما يسرقه منك النسيان» ─────────
const PW = 320, PH = 512

/** يرسم الملصق: فارغ بعنوانه، أو بما كُتب بخط يدوي وختم «مطلوب» */
export async function drawPoster(canvas: HTMLCanvasElement, title: string, stamp: string, text: string) {
  try {
    await Promise.all([document.fonts?.load('700 30px Alexandria'), document.fonts?.load('600 34px "Playpen Sans Arabic"')])
  } catch { /* الخط الاحتياطي */ }
  canvas.width = PW
  canvas.height = PH
  const g = canvas.getContext('2d')!
  g.clearRect(0, 0, PW, PH)
  g.fillStyle = '#EFE6D2'
  g.fillRect(0, 0, PW, PH)
  g.direction = 'rtl'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const wrap = (s: string, max: number) => {
    const out: string[] = []
    for (const w of s.split(' ')) {
      const last = out[out.length - 1]
      if (last && g.measureText(last + ' ' + w).width <= max) out[out.length - 1] = last + ' ' + w
      else out.push(w)
    }
    return out
  }
  // العنوان حرفيًا على شريط أحمر: «مطلوب:» ثم بقيته
  const [head, ...restTitle] = title.split(' ')
  g.fillStyle = '#AE3F2A'
  g.fillRect(0, 0, PW, 150)
  g.fillStyle = '#FAFAF7'
  g.font = '700 44px Alexandria, sans-serif'
  g.fillText(head, PW / 2, 46)
  g.font = '700 27px Alexandria, sans-serif'
  wrap(restTitle.join(' '), PW - 40).forEach((l, i) => g.fillText(l, PW / 2, 96 + i * 34))
  // دبوس أصفر
  g.fillStyle = '#F2C94C'
  g.beginPath()
  g.arc(PW / 2, 8, 8, 0, Math.PI * 2)
  g.fill()

  if (!text) {
    // فارغ: إطار متقطع ينتظر ما يُكتب
    g.strokeStyle = '#9A8F78'
    g.lineWidth = 4
    g.setLineDash([14, 10])
    g.strokeRect(34, 186, PW - 68, PH - 226)
    g.setLineDash([])
    g.strokeStyle = '#9A8F78'
    g.lineWidth = 6
    g.beginPath()
    g.moveTo(PW / 2 - 22, 336); g.lineTo(PW / 2 + 22, 336)
    g.moveTo(PW / 2, 314); g.lineTo(PW / 2, 358)
    g.stroke()
  } else {
    // بخط يدوي بالحبر الكحلي
    g.fillStyle = '#22395A'
    let size = 54
    let lines: string[] = []
    do {
      g.font = `700 ${size}px "Playpen Sans Arabic", Alexandria, sans-serif`
      lines = wrap(text, PW - 44)
      size -= 2
    } while (lines.length * size * 1.4 > 190 && size > 24)
    const lh = (size + 2) * 1.4
    const top = 262 - ((lines.length - 1) * lh) / 2
    g.save()
    g.translate(PW / 2, 0)
    g.rotate(-0.025)
    lines.forEach((l, i) => g.fillText(l, 0, top + i * lh))
    g.restore()
    // ختم «مطلوب» مائل بالأحمر
    g.save()
    g.translate(PW / 2 + 40, PH - 118)
    g.rotate(-0.24)
    g.strokeStyle = 'rgba(174, 63, 42, 0.85)'
    g.fillStyle = 'rgba(174, 63, 42, 0.85)'
    g.lineWidth = 5
    g.strokeRect(-76, -30, 152, 60)
    g.lineWidth = 2
    g.strokeRect(-68, -22, 136, 44)
    g.font = '700 30px Alexandria, sans-serif'
    g.fillText(stamp, 0, 2)
    g.restore()
  }
}

/** الملصق لوحًا مسطحًا على الجدار؛ نسيجه يُعاد رسمه حين يتغير النص */
export function buildPoster(): { mesh: THREE.Mesh; canvas: HTMLCanvasElement; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas')
  canvas.width = PW
  canvas.height = PH
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  // سطوع ثابت تحت عتبة التوهج كلوحة المطلوبين
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.8), new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color(0.74, 0.74, 0.74) }))
  return { mesh, canvas, texture }
}
