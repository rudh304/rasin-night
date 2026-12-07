// أم ورق والعم مِزلاج، بالشكل المرجعي في reference/characters.html.

/** لون الشيلة حسب الطابق */
export const SCARF = { ground: '#8A3040', first: '#22395A', second: '#4B5A34' } as const

export type OmMood = 'calm' | 'doubt' | 'proud'

const FLOWERS: [number, number][] = [[52, 290], [48, 230], [68, 170], [112, 122], [165, 104], [255, 104], [308, 122], [352, 170], [372, 230], [368, 290]]

const EYES: Record<OmMood, JSX.Element> = {
  calm: <path d="M147 204q15-20 30 0M243 204q15-20 30 0" />,
  doubt: <path d="M150 200h24M246 200h24" />,
  proud: (
    <path
      d="M162 212l-14-14a8 8 0 0 1 14-8a8 8 0 0 1 14 8zM258 212l-14-14a8 8 0 0 1 14-8a8 8 0 0 1 14 8z"
      fill="#6CC296"
      strokeWidth="3"
    />
  ),
}

export function OmWaraq({ scarf, mood = 'calm', shaking = false, tip = false, cap = false }: { scarf: string; mood?: OmMood; shaking?: boolean; tip?: boolean; cap?: boolean }) {
  return (
    <svg className={`om ${shaking ? 'shaking' : ''}`} viewBox={cap ? '0 -20 420 400' : '0 20 420 360'} aria-hidden="true">
      <ellipse cx="210" cy="346" rx="190" ry="16" fill="#080C0E" />
      <g className="om-body">
        <path d="M130 30h160l8 80H122z" fill="#FAFAF7" />
        <path d="M150 50h110M146 66h118" stroke="#CBD1CC" strokeWidth="4" />
        <rect x="66" y="120" width="288" height="212" rx="28" fill="#D8CDB4" />
        <path d="M66 262h288v42a28 28 0 0 1-28 28H94a28 28 0 0 1-28-28z" fill="#BBAE90" />
        <rect x="108" y="158" width="204" height="84" rx="18" fill="#12181A" stroke="#9C8F72" strokeWidth="5" />
        <g fill="none" stroke="#6CC296" strokeWidth="8" strokeLinecap="round">{EYES[mood]}</g>
        {/* النظارة بسلسال: تنزل وهي شاكّة */}
        <g className="om-glasses" fill="none" stroke="#F2C94C" strokeWidth="5" transform={mood === 'doubt' ? 'translate(0 22)' : undefined}>
          <circle cx="162" cy="200" r="33" />
          <circle cx="258" cy="200" r="33" />
          <path d="M195 196q15-10 30 0" />
          <path d="M129 202q-34 34-26 74M291 202q34 34 26 74" strokeWidth="3" strokeDasharray="2 5" />
        </g>
        <circle cx="100" cy="256" r="10" fill="#F08A72" />
        <circle cx="320" cy="256" r="10" fill="#F08A72" />
        <rect x="82" y="284" width="256" height="18" rx="9" fill="#1B2226" />
        <path d="M30 336C18 190 50 84 210 78C370 84 402 190 390 336L350 330C366 190 330 138 210 134C90 138 54 190 70 330Z" fill={scarf} />
        <path d="M70 330C54 190 90 138 210 134C330 138 366 190 350 330" fill="none" stroke="#E1B04F" strokeWidth="5" />
        {FLOWERS.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            {[0, 72, 144, 216, 288].map(a => (
              <circle key={a} cx={x + 6 * Math.cos(a / 57.3)} cy={y + 6 * Math.sin(a / 57.3)} r="4" fill="#E9B7A8" />
            ))}
            <circle cx={x} cy={y} r="3.5" fill="#F2C94C" />
          </g>
        ))}
      </g>
      {/* في الختام: قبعة تخرج فوق الشيلة */}
      {cap && (
        <g className="om-cap">
          <path d="M170 74h80v22h-80z" fill="#1B2226" />
          <path d="M210 6L330 44L210 82L90 44Z" fill="#1B2226" stroke="#2e383c" strokeWidth="3" />
          <circle cx="210" cy="44" r="6" fill="#F2C94C" />
          <path d="M210 44L300 62v34" fill="none" stroke="#F2C94C" strokeWidth="4" />
          <path d="M292 96h16l-8 18z" fill="#F2C94C" />
        </g>
      )}
      {/* طرف الورقة يخرج من فتحتها أمام جسمها، ويبقى حتى يُسحب */}
      {tip && (
        <g className="om-tip">
          <path d="M116 292h188v72l-10 7-10-7-10 7-10-7-10 7-10-7-10 7-10-7-10 7-10-7-10 7-10-7-10 7-10-7-10 7-10-7-10 7-10-7-8 6z" fill="#FAFAF7" stroke="#F2C94C" strokeWidth="4" />
          <path d="M138 318h144M138 336h100" stroke="#CBD1CC" strokeWidth="5" />
        </g>
      )}
      {/* فنجال القهوة: بخاره يتصاعد وهي رايقة */}
      {mood === 'calm' && (
        <g className="om-coffee">
          <path d="M380 300h34v22a12 12 0 0 1-12 12h-10a12 12 0 0 1-12-12z" fill="#FAFAF7" />
          <path d="M386 302h22" stroke="#7A4B2A" strokeWidth="5" />
          <path className="steam" d="M390 292q-6-10 0-18M402 292q-6-10 0-18" fill="none" stroke="#9AA6AA" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  )
}

/** حشوة الشماغ الحمراء، محسوبة مرة واحدة */
const SHMAGH = (() => {
  const d: [number, number][] = []
  for (let y = 44; y < 110; y += 16) for (let x = 130 + (y % 32 ? 8 : 0); x < 292; x += 18) if (Math.hypot((x - 210) / 100, (y - 135) / 98) < 0.98) d.push([x, y])
  d.push([86, 200], [92, 224], [84, 248], [98, 180], [334, 200], [328, 224], [336, 248], [322, 180])
  return d
})()

export function Mizlaj({ awake, knock = 0, sway = false }: { awake: boolean; knock?: number; sway?: boolean }) {
  return (
    <svg className={`mizlaj ${sway ? 'sway' : ''}`} viewBox="0 0 420 425" aria-hidden="true">
      <ellipse cx="210" cy="410" rx="140" ry="12" fill="#080C0E" />
      <g className="rt-body" key={knock}>
        <path d="M105 410V150a105 105 0 0 1 210 0v260z" fill="#7A4B2A" />
        <path d="M105 300h210v110H105z" fill="#6A3F22" />
        <path d="M147 80v330M210 60v350M273 80v330" stroke="#54301A" strokeWidth="4" />
        <path d="M105 318h210v14H105zM105 386h210v12H105z" fill="#C59A4A" />
        <path d="M168 360l21-18 21 18-21 18zM210 360l21-18 21 18-21 18z" fill="none" stroke="#C59A4A" strokeWidth="4" />
        <path d="M130 166q28-26 60-4l-4 14q-26-14-52 4zM290 166q-28-26-60-4l4 14q26-14 52 4z" fill="#E8D9B0" />
        {awake ? (
          <g>
            <circle cx="162" cy="200" r="19" fill="#FAFAF7" />
            <circle cx="258" cy="200" r="19" fill="#FAFAF7" />
            <circle cx="166" cy="202" r="9" fill="#2B190D" />
            <circle cx="254" cy="202" r="9" fill="#2B190D" />
          </g>
        ) : (
          <path d="M142 200q20 14 40 0M238 200q20 14 40 0" fill="none" stroke="#2B190D" strokeWidth="7" strokeLinecap="round" />
        )}
        <circle cx="210" cy="232" r="24" fill="none" stroke="#C59A4A" strokeWidth="9" />
        <circle cx="210" cy="208" r="9" fill="#E1B04F" />
        <path d="M210 262c-22-14-66-10-84 18 30-2 60 12 84 2 24 10 54 0 84-2-18-28-62-32-84-18zM178 284q32 64 64 0-32 12-64 0z" fill="#E8D9B0" />
        <path d="M96 170C86 70 150 30 210 30s124 40 114 140l22 110q-30 6-44-10l-6-96Q262 112 210 112t-86 62l-6 96q-14 16-44 10z" fill="#FAFAF7" />
        {SHMAGH.map(([x, y]) => <path key={`${x}-${y}`} d={`M${x} ${y}l6 6-6 6-6-6z`} fill="#AE3F2A" />)}
        <path d="M120 92q90-54 180 0M116 108q94-56 188 0" fill="none" stroke="#14181A" strokeWidth="10" />
      </g>
      {(!awake || sway) && (
        <g className="zzz" fill="#7FA9DE">
          <text x="345" y="90" fontSize="40">خ</text>
          <text x="372" y="60" fontSize="30">خ</text>
          <text x="392" y="36" fontSize="22">خ</text>
        </g>
      )}
    </svg>
  )
}
