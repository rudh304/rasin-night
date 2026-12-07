// بناء الأشكال الثابتة مدموجة: كل مجموعة تصير رسمة واحدة.
// الإضاءة مخبوزة في ألوان الرؤوس: الوجه العلوي أفتح، والجوانب أغمق، وظل خفيف عند الأرض (AO).
import * as THREE from 'three'

const tmp = new THREE.Color()

/** لون sRGB إلى خطّي، مضروبًا في شدة */
export function rgb(hex: string | number, k = 1): [number, number, number] {
  tmp.set(hex as THREE.ColorRepresentation)
  return [tmp.r * k, tmp.g * k, tmp.b * k]
}

const SHADE = { top: 1, bottom: 0.45, n: 0.82, s: 0.86, e: 0.7, w: 0.74 }

export interface BoxOpts {
  /** ظل خفيف عند الأرض */
  ao?: boolean
  /** بلا وجه سفلي (يلامس الأرض) */
  noBottom?: boolean
  /** ضرب لوني إضافي للوجه العلوي */
  topK?: number
}

export class Batch {
  private pos: number[] = []
  private nor: number[] = []
  private col: number[] = []
  private uv: number[] = []
  private idx: number[] = []

  get empty() {
    return this.idx.length === 0
  }

  private face(p: number[][], n: number[], c: [number, number, number][], uv?: number[][]) {
    const b = this.pos.length / 3
    for (let i = 0; i < 4; i++) {
      this.pos.push(...p[i])
      this.nor.push(...n)
      this.col.push(...c[i])
      this.uv.push(...(uv ? uv[i] : [0, 0]))
    }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }

  /** صندوق محوري من (x0,y0,z0) إلى (x1,y1,z1) */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: string | number, o: BoxOpts = {}) {
    const base = rgb(hex)
    const v = (k: number, y: number): [number, number, number] => {
      const ao = o.ao && y < 0.05 ? 0.62 : 1
      return [base[0] * k * ao, base[1] * k * ao, base[2] * k * ao]
    }
    const side = (k: number) => [v(k, y0), v(k, y0), v(k, y1), v(k, y1)]
    // جنوب (+z)
    this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], side(SHADE.s))
    // شمال (-z)
    this.face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], side(SHADE.n))
    // شرق (+x)
    this.face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], side(SHADE.e))
    // غرب (-x)
    this.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], side(SHADE.w))
    const t = v(SHADE.top * (o.topK ?? 1), 1)
    this.face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [t, t, t, t])
    if (!o.noBottom) {
      const bt = v(SHADE.bottom, 1)
      this.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [bt, bt, bt, bt])
    }
  }

  /** مستطيل أفقي (أرض أو سقف) بتدرج اختياري بين حافتيه الشمالية والجنوبية */
  floor(x0: number, z0: number, x1: number, z1: number, y: number, hex: string | number, down = false, k = 1) {
    const c = rgb(hex, k)
    const cs: [number, number, number][] = [c, c, c, c]
    if (down) this.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, -1, 0], cs)
    else this.face([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [0, 1, 0], cs)
  }

  /** لوح رأسي يواجه اتجاهًا: 'n' أو 's' أو 'e' أو 'w'، مع إحداثيات نسيج اختيارية */
  panel(cx: number, cy: number, cz: number, w: number, h: number, facing: 'n' | 's' | 'e' | 'w', hex: string | number, uv?: [number, number, number, number]) {
    const c = rgb(hex)
    const cs: [number, number, number][] = [c, c, c, c]
    const hw = w / 2
    const hh = h / 2
    const u = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : undefined
    switch (facing) {
      case 's': this.face([[cx - hw, cy - hh, cz], [cx + hw, cy - hh, cz], [cx + hw, cy + hh, cz], [cx - hw, cy + hh, cz]], [0, 0, 1], cs, u); break
      case 'n': this.face([[cx + hw, cy - hh, cz], [cx - hw, cy - hh, cz], [cx - hw, cy + hh, cz], [cx + hw, cy + hh, cz]], [0, 0, -1], cs, u); break
      case 'e': this.face([[cx, cy - hh, cz + hw], [cx, cy - hh, cz - hw], [cx, cy + hh, cz - hw], [cx, cy + hh, cz + hw]], [1, 0, 0], cs, u); break
      case 'w': this.face([[cx, cy - hh, cz - hw], [cx, cy - hh, cz + hw], [cx, cy + hh, cz + hw], [cx, cy + hh, cz - hw]], [-1, 0, 0], cs, u); break
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    return g
  }
}

/** مستطيل تصادم على الأرض */
export interface AABB {
  x0: number
  z0: number
  x1: number
  z1: number
  /** معرّف لما يتغير (باب يُفتح) */
  id?: string
  off?: boolean
}
