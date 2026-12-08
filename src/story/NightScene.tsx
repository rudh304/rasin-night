// رَصين من الخارج ليلًا (شاشة البدء وصورة المشاركة): سماء بعمق، مدينة بعيدة، المبنى بواجهته الزجاجية وجداره المصمت،
// إنارة المدخل على الساحة، السور والبوابة وكشك الحارس، وأعمدة إنارة. النوافذ السبع شريط التقدم، والسماء تتقدم نحو الفجر.
// الإحداثيات 1000×900 والمبنى في الوسط، فيملأ الجوال طولًا (slice) ويبقى المبنى ظاهرًا، ويصلح للعرض الأفقي.
import { ROOMS, zoneColor } from './rooms'

const mix = (a: number[], b: number[], k: number) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('')
/** أسفل السماء: ليل ← أزرق ← شروق (كالمشهد ثلاثي الأبعاد) */
export function dawnSky(t: number) {
  const night = [0x12, 0x1a, 0x1d], blue = [0x1f, 0x3a, 0x55], sun = [0xc9, 0x8a, 0x62]
  return t < 0.6 ? mix(night, blue, t / 0.6) : mix(blue, sun, (t - 0.6) / 0.4)
}

// نجوم ثابتة (لا عشوائية بين العرضين)
const STARS = Array.from({ length: 70 }, (_, i) => [(i * 137.5) % 1000, ((i * 61.3) % 260) + 6, 0.6 + ((i * 7) % 5) / 4] as const)

export function NightScene({ doors, className = '', align = 'xMidYMid' }: { doors: readonly number[]; className?: string; align?: string }) {
  const t = Math.min(1, doors.length / 7)
  const lit = (ch: number) => doors.includes(ch)
  return (
    <svg className={className} viewBox="0 0 1000 900" preserveAspectRatio={`${align} slice`} aria-hidden="true">
      <defs>
        <linearGradient id="ns-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t > 0.7 ? '#1f3a55' : '#03060a'} />
          <stop offset="0.55" stopColor={mix([0x0a, 0x12, 0x18], [0x2a, 0x4a, 0x66], t)} />
          <stop offset="1" stopColor={dawnSky(t)} />
        </linearGradient>
        <radialGradient id="ns-moon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f3efe0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f3efe0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ns-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a3442" />
          <stop offset="1" stopColor="#0e1c24" />
        </linearGradient>
        <linearGradient id="ns-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1b2427" />
          <stop offset="1" stopColor="#0f1517" />
        </linearGradient>
        <radialGradient id="ns-entry" cx="0.5" cy="0" r="0.8">
          <stop offset="0" stopColor="#f2c94c" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f2c94c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ns-lamp" cx="0.5" cy="0" r="1">
          <stop offset="0" stopColor="#ffe3a0" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffe3a0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ns-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141c1f" />
          <stop offset="1" stopColor="#06090a" />
        </linearGradient>
        <radialGradient id="ns-vig" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.65" />
        </radialGradient>
        <filter id="ns-blur"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>

      {/* السماء والقمر والنجوم */}
      <rect width="1000" height="900" fill="url(#ns-sky)" />
      {STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#c9d3d6" opacity={(1 - t) * (0.35 + (i % 3) * 0.2)} />)}
      <circle cx="860" cy="230" r="90" fill="url(#ns-moon)" opacity={1 - t * 0.8} />
      <circle cx="860" cy="230" r="22" fill="#eee8d4" opacity={0.85 - t * 0.6} />

      {/* مدينة بعيدة */}
      <path d="M0 470V420h40v-30h30v40h50v-60h36v52h44v-24h40v44h60v-70h28v70h44V420h0" fill="#0b1317" opacity="0.9" />
      <path d="M690 470v-56h40v-34h34v40h46v-62h30v58h40v-28h44v44h76v38z" fill="#0b1317" opacity="0.9" />
      {[[70, 410], [140, 380], [300, 400], [740, 392], [820, 372], [900, 420]].map(([x, y]) => <rect key={x} x={x} y={y} width="5" height="6" fill="#f2c94c" opacity="0.35" />)}

      {/* المبنى: الجدار المصمت شرقًا (يمين) بعمق، والواجهة الزجاجية */}
      <path d="M690 300 L770 330 L770 680 L690 690 Z" fill="url(#ns-side)" />
      <rect x="250" y="300" width="440" height="390" fill="url(#ns-glass)" />
      <rect x="250" y="292" width="440" height="10" fill="#2a3438" />
      <path d="M690 292 L775 322 L775 332 L690 302 Z" fill="#20292c" />
      {/* شبكة الزجاج */}
      {Array.from({ length: 10 }, (_, i) => <path key={`v${i}`} d={`M${250 + i * 44} 300V690`} stroke="#0a1418" strokeWidth="3" />)}
      {[400, 520].map(y => <path key={y} d={`M250 ${y}H690`} stroke="#0a1418" strokeWidth="4" />)}
      {/* انعكاس خافت على الزجاج */}
      <path d="M250 300 L420 300 L300 690 L250 690 Z" fill="#7fa9de" opacity="0.05" />

      {/* النوافذ السبع: شريط التقدم (تُضاء بلون منطقة الفصل) */}
      {ROOMS.map((d, k) => {
        // الفصل الأول يمينًا (اتجاه القراءة)
        const x = 268 + (6 - k) * 60
        const y = k % 2 ? 420 : 324
        const on = lit(d.ch)
        return (
          <g key={d.ch}>
            {on && <rect x={x - 10} y={y - 10} width="54" height="82" fill={zoneColor(d)} opacity="0.35" filter="url(#ns-blur)" />}
            <rect x={x} y={y} width="34" height="62" fill={on ? zoneColor(d) : '#13232c'} opacity={on ? 0.95 : 1} stroke="#0a1418" strokeWidth="2" />
          </g>
        )
      })}

      {/* «رَصين» على الجدار المصمت، وشريط المنطقة */}
      <text x="728" y="390" textAnchor="middle" fill="#e2e7e5" fontSize="46" fontWeight="700" fontFamily="Alexandria, Tahoma, sans-serif" style={{ filter: 'drop-shadow(0 0 8px rgb(226 231 229 / 0.45))' }}>رَصين</text>
      <rect x="250" y="686" width="520" height="6" fill="#6CC296" />

      {/* المدخل والمظلة وضوءه على الساحة */}
      <rect x="430" y="600" width="80" height="90" fill="#f2c94c" opacity="0.22" />
      <rect x="436" y="606" width="32" height="84" fill="#2b4352" opacity="0.9" />
      <rect x="472" y="606" width="32" height="84" fill="#2b4352" opacity="0.9" />
      <rect x="410" y="584" width="120" height="14" fill="#1c2427" />
      <rect x="420" y="597" width="100" height="3" fill="#ffe3a0" opacity="0.9" />
      <ellipse cx="470" cy="720" rx="230" ry="70" fill="url(#ns-entry)" />

      {/* الساحة بعمق */}
      <rect x="0" y="690" width="1000" height="210" fill="url(#ns-ground)" />
      {[-400, -200, 0, 200, 400].map(dx => <path key={dx} d={`M${470 + dx * 0.25} 692 L${470 + dx * 1.6} 900`} stroke="#1e282b" strokeWidth="2" />)}
      {[720, 760, 820].map(y => <path key={y} d={`M0 ${y}H1000`} stroke="#1a2326" strokeWidth="2" opacity="0.8" />)}

      {/* أعمدة الإنارة وضوءها */}
      {[150, 830].map(x => (
        <g key={x}>
          <path d={`M${x - 60} 880 L${x - 14} 640 L${x + 14} 640 L${x + 60} 880 Z`} fill="url(#ns-lamp)" />
          <rect x={x - 3} y="630" width="6" height="200" fill="#2e383c" />
          <rect x={x - 16} y="626" width="32" height="8" rx="3" fill="#3a4549" />
          <circle cx={x} cy="636" r="5" fill="#ffe3a0" />
        </g>
      ))}

      {/* السور والبوابة وكشك الحارس (مقدمة المشهد) */}
      {Array.from({ length: 46 }, (_, i) => (i < 19 || i > 26 ? <path key={i} d={`M${i * 22 + 6} 790v66`} stroke="#2f3a3e" strokeWidth="4" /> : null))}
      <path d="M0 800H420M580 800H1000M0 826H420M580 826H1000" stroke="#2f3a3e" strokeWidth="4" />
      <rect x="608" y="778" width="60" height="72" fill="#1f282b" />
      <rect x="616" y="790" width="44" height="22" fill="#f2c94c" opacity="0.85" />
      <circle cx="420" cy="790" r="6" fill="#f2c94c" /><circle cx="580" cy="790" r="6" fill="#f2c94c" />
      <circle cx="420" cy="790" r="20" fill="#f2c94c" opacity="0.15" /><circle cx="580" cy="790" r="20" fill="#f2c94c" opacity="0.15" />

      <rect width="1000" height="900" fill="url(#ns-vig)" />
    </svg>
  )
}
