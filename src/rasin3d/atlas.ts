// اللوحات الإرشادية العربية واسم «رَصين»: كلها في نسيج واحد (رسمة واحدة لكل منطقة).
import * as THREE from 'three'

export interface Sign {
  text: string
  /** رسم بدل النص (بصمة)، بعرض وارتفاع بالبكسل */
  draw?: { w: number; h: number; fn: (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => void }
  /** ارتفاع الخط بالبكسل في النسيج */
  size?: number
  bg?: string
  fg?: string
  /** خط سفلي بلون المنطقة */
  stripe?: string
  weight?: number
}

export interface Slot {
  uv: [number, number, number, number]
  aspect: number
}

const W = 1024

export async function buildAtlas(signs: Record<string, Sign>): Promise<{ texture: THREE.CanvasTexture; slots: Record<string, Slot> }> {
  try {
    await Promise.race([
      Promise.all([document.fonts.load('600 64px Alexandria'), document.fonts.load('700 64px Alexandria')]),
      new Promise(r => setTimeout(r, 1500)),
    ])
  } catch {
    // الخط الاحتياطي يكفي
  }
  // تمريرتان: القياس والترتيب أولًا، ثم نسيج بارتفاع يكفي الكل (قوة 2)
  const m = document.createElement('canvas').getContext('2d')!
  const fontOf = (s: Sign) => `${s.weight ?? 600} ${s.size ?? 44}px Alexandria, Tahoma, sans-serif`
  const boxes: { id: string; s: Sign; x: number; y: number; w: number; h: number }[] = []
  let x = 0
  let y = 0
  let rowH = 0
  for (const [id, s] of Object.entries(signs)) {
    const size = s.size ?? 44
    m.font = fontOf(s)
    const tw = Math.ceil(m.measureText(s.text).width)
    const w = s.draw ? s.draw.w : Math.min(W, tw + size * 1.2)
    const h = s.draw ? s.draw.h : Math.ceil(size * 1.7)
    if (x + w > W) {
      x = 0
      y += rowH + 4
      rowH = 0
    }
    boxes.push({ id, s, x, y, w, h })
    x += w + 4
    rowH = Math.max(rowH, h)
  }
  let H = 256
  while (H < y + rowH) H *= 2
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.direction = 'rtl'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  const slots: Record<string, Slot> = {}
  for (const { id, s, x, y, w, h } of boxes) {
    ctx.font = fontOf(s)
    if (s.bg) {
      ctx.fillStyle = s.bg
      ctx.fillRect(x, y, w, h)
    }
    if (s.stripe) {
      ctx.fillStyle = s.stripe
      ctx.fillRect(x, y + h - 6, w, 6)
    }
    ctx.fillStyle = s.fg ?? '#e2e7e5'
    if (s.draw) s.draw.fn(ctx, x, y, w, h)
    else ctx.fillText(s.text, x + w / 2, y + h / 2)
    // الإحداثيات بنظام three (أصل النسيج أسفل اليسار)
    slots[id] = { uv: [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H], aspect: w / h }
  }
  const texture = new THREE.CanvasTexture(c)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return { texture, slots }
}
