// ملصقات الأدلة في الردهة (بدل المخاريط): لوحة قائمة لكل دليل برقمه وأيقونته وعنوانه، كلها في نسيج واحد.
// الدليل المفتوح يُختم «تم». الأيقونات تصل لاحقًا (من رسمها نفسه في الواجهة) فيُعاد الرسم.
import * as THREE from 'three'

export interface PosterItem {
  id: string
  num: string
  title: string
  color: string
}

const COLS = 3
const CW = 340
const CH = 430

export function makePosters(items: PosterItem[]) {
  const rows = Math.ceil(items.length / COLS)
  const canvas = document.createElement('canvas')
  canvas.width = COLS * CW
  canvas.height = Math.max(1, rows) * CH
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const icons = new Map<string, HTMLImageElement>()

  /** إحداثيات خلية الملصق بنظام three (أصل النسيج أسفل اليسار) */
  const uv = (i: number): [number, number, number, number] => {
    const c = i % COLS
    const r = Math.floor(i / COLS)
    return [c / COLS, 1 - (r + 1) / rows, (c + 1) / COLS, 1 - r / rows]
  }

  const wrap = (ctx: CanvasRenderingContext2D, text: string, max: number) => {
    const lines: string[] = []
    let line = ''
    for (const w of text.split(/\s+/)) {
      const t = line ? `${line} ${w}` : w
      if (ctx.measureText(t).width > max && line) { lines.push(line); line = w } else line = t
    }
    if (line) lines.push(line)
    return lines.slice(0, 3)
  }

  const draw = (seen: ReadonlySet<string>) => {
    const ctx = canvas.getContext('2d')!
    ctx.direction = 'rtl'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    items.forEach((it, i) => {
      const x = (i % COLS) * CW
      const y = Math.floor(i / COLS) * CH
      // ورق قديم وحافة بلون الفصل
      ctx.fillStyle = '#efe6cf'
      ctx.fillRect(x, y, CW, CH)
      ctx.fillStyle = it.color
      ctx.fillRect(x, y, CW, 64)
      ctx.fillStyle = '#1b2226'
      ctx.font = '700 40px Alexandria, Tahoma, sans-serif'
      ctx.fillText(`دليل ${it.num}`, x + CW / 2, y + 34)
      // الأيقونة
      const img = icons.get(it.id)
      if (img?.complete && img.naturalWidth) ctx.drawImage(img, x + CW / 2 - 80, y + 86, 160, 160)
      else {
        ctx.strokeStyle = 'rgb(27 34 38 / 0.25)'
        ctx.lineWidth = 4
        ctx.strokeRect(x + CW / 2 - 70, y + 96, 140, 140)
      }
      // العنوان
      ctx.fillStyle = '#1b2226'
      ctx.font = '600 32px Alexandria, Tahoma, sans-serif'
      wrap(ctx, it.title, CW - 40).forEach((l, k) => ctx.fillText(l, x + CW / 2, y + 290 + k * 42))
      // ختم «تم»
      if (seen.has(it.id)) {
        ctx.save()
        ctx.translate(x + CW - 74, y + 128)
        ctx.rotate(-0.25)
        ctx.strokeStyle = '#2f8f5f'
        ctx.fillStyle = '#2f8f5f'
        ctx.lineWidth = 6
        ctx.beginPath()
        ctx.ellipse(0, 0, 58, 36, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.font = '700 38px Alexandria, Tahoma, sans-serif'
        ctx.fillText('تم', 0, 2)
        ctx.restore()
      }
      // حد خفيف بين الملصقات
      ctx.strokeStyle = '#8a7f66'
      ctx.lineWidth = 3
      ctx.strokeRect(x + 1.5, y + 1.5, CW - 3, CH - 3)
    })
    texture.needsUpdate = true
  }

  /** أيقونات الأدلة: SVG من رسمها في الواجهة، تُحمَّل صورًا ثم يُعاد الرسم */
  const setIcons = (svgs: Record<string, string>, seen: ReadonlySet<string>, done: () => void) => {
    let left = 0
    for (const [id, svg] of Object.entries(svgs)) {
      const img = new Image()
      const markup = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/currentColor/g, '#1b2226')
      left++
      img.onload = img.onerror = () => {
        if (--left === 0) { draw(seen); done() }
      }
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
      icons.set(id, img)
    }
  }

  return { texture, uv, draw, setIcons, aspect: CW / CH }
}
