// تنزيل خامات ونماذج CC0 من Poly Haven إلى tools/blender/cache (يتحقق من md5)
// التشغيل: node tools/blender/fetch_assets.mjs
import { createHash } from 'node:crypto'
import { mkdir, writeFile, readFile, access } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'cache')
const API = 'https://api.polyhaven.com/files/'

// [المعرّف، الدقة]
export const TEXTURES = [
  ['marble_01', '2k'],            // حجر الواجهة الفاتح
  ['terrazzo_tiles', '2k'],       // أرضية الداخل
  ['walnut_veneer', '2k'],        // خشب الجدران والمكتب
  ['large_floor_tiles_02', '1k'], // بلاط الساحة
  ['asphalt_02', '1k'],           // الشارع والمواقف
  ['gravelly_sand', '1k'],        // أحواض التشجير
  ['white_plaster_02', '1k'],     // السقف
  ['metal_plate', '1k'],          // الفولاذ
]
export const MODELS = [
  ['tree_small_02', '1k'],
  ['security_camera_02', '1k'],
  ['potted_plant_02', '1k'],
  ['shrub_02', '1k'],
  ['modern_arm_chair_01', '1k'],
  ['modern_coffee_table_01', '1k'],
]
export const HDRIS = [['kloppenheim_02_puresky', '2k']]

const md5 = (b) => createHash('md5').update(b).digest('hex')
async function get(url, path, sum) {
  try { if (md5(await readFile(path)) === sum) return } catch {}
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  const b = Buffer.from(await r.arrayBuffer())
  if (sum && md5(b) !== sum) throw new Error(`md5 mismatch ${url}`)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, b)
  console.log('↓', path.slice(ROOT.length + 1))
}
const files = async (id) => (await fetch(API + id)).json()

for (const [id, res] of TEXTURES) {
  const j = await files(id)
  for (const map of ['Diffuse', 'nor_gl', 'Rough', 'AO']) {
    const f = j[map]?.[res]?.jpg
    if (f) await get(f.url, join(ROOT, 'tex', id, `${map}.jpg`), f.md5)
  }
}
for (const [id, res] of MODELS) {
  const g = (await files(id)).gltf[res].gltf
  const dir = join(ROOT, 'models', id)
  await get(g.url, join(dir, `${id}.gltf`), g.md5)
  for (const [rel, f] of Object.entries(g.include)) await get(f.url, join(dir, rel), f.md5)
}
for (const [id, res] of HDRIS) {
  const f = (await files(id)).hdri[res].hdr
  await get(f.url, join(ROOT, 'hdri', `${id}.hdr`), f.md5)
}
console.log('✓ assets ready')
