// غرف القصة السبع كما في جدول الغرف في DESIGN.md: الطابق والمنطقة والأغراض.
// كل غرض يفتح قسمًا كاملًا، وأرقام الأدلة على الأرض تغطي باقي أقسام الفصل.
import type { ReactNode } from 'react'
import { SCARF } from './Characters'

export type Floor = keyof typeof SCARF

export const FLOOR_LABEL: Record<Floor, string> = { ground: 'أرضي', first: 'أول', second: 'ثاني' }

/** ألوان مناطق رَصين */
const Z = { Z1: '#6CC296', Z2: '#7FA9DE', Z3: '#E1B04F', Z4: '#F08A72' } as const

export interface RoomObject {
  /** معرّف القسم الذي يفتحه */
  id: string
  /** اسم الغرض على بطاقته */
  tag: string
  art: (lit: boolean) => ReactNode
}

export interface RoomDef {
  ch: number
  floor: Floor
  zone: keyof typeof Z
  /** العرض والعمق بالمتر (DESIGN.md) */
  size: [number, number]
  /** «حرف L» */
  lShape?: boolean
  objects: RoomObject[]
}

export const zoneColor = (r: RoomDef) => Z[r.zone]

// ───────── رسومات الأغراض ─────────

const board = () => (
  <span className="art-board">
    <span className="posters">
      {Array.from({ length: 13 }, (_, i) => <span key={i} className="poster"><b>{i + 1}</b></span>)}
    </span>
  </span>
)

const side = (lit: boolean, d: string) => <path d={d} stroke={lit ? '#F2C94C' : '#3a4549'} strokeWidth="7" strokeLinecap="round" style={lit ? { filter: 'drop-shadow(0 0 4px #F2C94C)' } : undefined} />

const svg = (w: number, h: number, children: ReactNode) => <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">{children}</svg>

const ART = {
  board,
  /** ضلع المثلث يضيء حين يُفحص دليله */
  sideL: (lit: boolean) => svg(60, 60, side(lit, 'M42 6L10 54')),
  sideR: (lit: boolean) => svg(60, 60, side(lit, 'M18 6L50 54')),
  sideB: (lit: boolean) => svg(60, 30, side(lit, 'M6 15H54')),
  box: () =>
    svg(80, 64, <>
      <rect x="6" y="22" width="68" height="38" rx="4" fill="#7A4B2A" />
      <path d="M6 22q34-22 68 0" fill="#8a5a34" />
      <rect x="6" y="20" width="68" height="6" fill="#C59A4A" />
      <circle cx="28" cy="42" r="5" fill="#12181A" /><circle cx="52" cy="42" r="5" fill="#12181A" />
      <path d="M28 46v6M52 46v6" stroke="#12181A" strokeWidth="3" />
    </>),
  reader2: () =>
    svg(56, 80, <>
      <rect x="4" y="4" width="48" height="72" rx="8" fill="#1d2629" stroke="#56636a" strokeWidth="3" />
      <rect x="12" y="12" width="32" height="14" rx="3" fill="#070b0b" />
      <circle cx="20" cy="40" r="5" fill="#6CC296" /><circle cx="36" cy="40" r="5" fill="#F2C94C" />
      <rect x="14" y="52" width="28" height="16" rx="3" fill="none" stroke="#6c7a80" strokeWidth="2" strokeDasharray="3 3" />
    </>),
  drawers: () =>
    svg(70, 72, <>
      <rect x="4" y="4" width="62" height="64" rx="3" fill="#55616a" />
      <rect x="10" y="10" width="50" height="24" rx="2" fill="#9aa6a3" /><rect x="10" y="38" width="50" height="24" rx="2" fill="#AE3F2A" />
      <rect x="28" y="20" width="14" height="4" rx="2" fill="#2e383c" /><rect x="28" y="48" width="14" height="4" rx="2" fill="#2e383c" />
    </>),
  stamp: () =>
    svg(64, 72, <>
      <circle cx="32" cy="12" r="9" fill="#7A4B2A" /><rect x="27" y="18" width="10" height="18" fill="#7A4B2A" />
      <rect x="12" y="36" width="40" height="10" rx="2" fill="#2e383c" />
      <rect x="8" y="52" width="48" height="16" rx="2" fill="none" stroke="#AE3F2A" strokeWidth="3" transform="rotate(-6 32 60)" />
    </>),
  screens: () =>
    svg(84, 64, <>
      {[0, 1].map(r => [0, 1].map(c => (
        <g key={`${r}${c}`}>
          <rect x={4 + c * 40} y={4 + r * 30} width="36" height="26" rx="3" fill="#0b0f11" stroke="#56636a" strokeWidth="2" />
          <rect x={8 + c * 40} y={8 + r * 30} width="28" height="18" fill="#22395a" />
          <path d={`M${12 + c * 40} ${20 + r * 30}h12`} stroke="#7FA9DE" strokeWidth="2" />
        </g>
      )))}
    </>),
  model: () =>
    svg(80, 64, <>
      <rect x="4" y="50" width="72" height="10" fill="#3a4549" />
      <rect x="12" y="22" width="56" height="28" fill="#9aa6a3" /><rect x="24" y="8" width="32" height="14" fill="#b9c2bf" />
      {[[14, 22], [66, 22], [26, 8], [54, 8]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#F07467" />)}
    </>),
  phoneSettings: () =>
    svg(48, 80, <>
      <rect x="3" y="3" width="42" height="74" rx="8" fill="#0b0f11" stroke="#8e9ca1" strokeWidth="3" />
      {[16, 32, 48].map((y, i) => (
        <g key={y}>
          <rect x="10" y={y} width="28" height="10" rx="5" fill={i === 1 ? '#3a4549' : '#6CC296'} />
          <circle cx={i === 1 ? 15 : 33} cy={y + 5} r="4" fill="#fff" />
        </g>
      ))}
    </>),
  phoneMessages: () =>
    svg(48, 80, <>
      <rect x="3" y="3" width="42" height="74" rx="8" fill="#0b0f11" stroke="#8e9ca1" strokeWidth="3" />
      <rect x="9" y="14" width="28" height="12" rx="5" fill="#e2e7e5" /><rect x="11" y="31" width="28" height="12" rx="5" fill="#F07467" />
      <rect x="9" y="48" width="24" height="12" rx="5" fill="#e2e7e5" />
    </>),
  /** مستوى كل خلية = التأثير × الاحتمالية، بألوان القسم 7.10 */
  matrix: () =>
    svg(80, 80, Array.from({ length: 25 }, (_, k) => {
      const i = 5 - Math.floor(k / 5)
      const j = (k % 5) + 1
      const v = i * j
      const fill = v >= 16 ? '#d64933' : v === 15 ? '#e0703a' : v >= 8 ? '#f0a35a' : v >= 4 ? '#f2d24c' : '#6CC296'
      return <rect key={k} x={4 + (k % 5) * 15} y={4 + Math.floor(k / 5) * 15} width="13" height="13" rx="2" fill={fill} />
    })),
  rings: () =>
    svg(92, 56, [0, 1, 2, 3, 4].map(i => (
      <circle key={i} cx={14 + i * 16} cy={i % 2 ? 36 : 22} r="12" fill="none" stroke={['#6CC296', '#7FA9DE', '#E1B04F', '#F08A72', '#F2C94C'][i]} strokeWidth="4" />
    ))),
}

export const ROOMS: RoomDef[] = [
  { ch: 1, floor: 'ground', zone: 'Z1', size: [17, 7], objects: [{ id: 's-1.10', tag: 'لوحة المطلوبين', art: ART.board }] },
  {
    ch: 2, floor: 'ground', zone: 'Z2', size: [9, 9],
    objects: [
      { id: 's-2.3', tag: 'ضلع السرية', art: ART.sideL },
      { id: 's-2.4', tag: 'ضلع السلامة', art: ART.sideR },
      { id: 's-2.5', tag: 'ضلع التوافر', art: ART.sideB },
    ],
  },
  {
    ch: 3, floor: 'first', zone: 'Z3', size: [12, 12], lShape: true,
    objects: [
      { id: 's-3.2', tag: 'صندوق بمفتاح وبمفتاحين', art: ART.box },
      { id: 's-3.3', tag: 'قارئ التوثيق ثم التفويض', art: ART.reader2 },
    ],
  },
  {
    ch: 4, floor: 'second', zone: 'Z3', size: [12, 12], lShape: true,
    objects: [
      { id: 's-4.2', tag: 'أدراج شخصية وحساسة', art: ART.drawers },
      { id: 's-4.11', tag: 'ختم يحق ولا يحق', art: ART.stamp },
    ],
  },
  {
    ch: 5, floor: 'ground', zone: 'Z4', size: [7, 15],
    objects: [
      { id: 's-5.3', tag: 'جدار شاشات', art: ART.screens },
      { id: 's-5.2', tag: 'نموذج المبنى', art: ART.model },
    ],
  },
  {
    ch: 6, floor: 'ground', zone: 'Z1', size: [3, 4],
    objects: [
      { id: 's-6.4', tag: 'إعدادات الجوال', art: ART.phoneSettings },
      { id: 's-6.11', tag: 'رسائل تُفرز', art: ART.phoneMessages },
    ],
  },
  {
    ch: 7, floor: 'second', zone: 'Z3', size: [12, 12], lShape: true,
    objects: [
      { id: 's-7.10', tag: 'مصفوفة 5×5', art: ART.matrix },
      { id: 's-7.7', tag: 'حلقات المبادئ الخمسة', art: ART.rings },
    ],
  },
]
