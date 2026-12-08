// غرفة فصل من القصة، النسخة الثنائية («نسخة خفيفة»): كشاف، أدلة تغطي كل أقسام الفصل،
// بطاقة تُسحب للقارئ، وباب يُفتح بـ 4 من 5. المنطق كله في useRoom، مشترك مع ثلاثي الأبعاد.
import { useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Link } from 'react-router'
import chapters from 'virtual:content'
import { CloudFog } from '@phosphor-icons/react'
import { useFog } from './fog'
import { ChaptersContext } from '../components/Blocks'
import { Mizlaj, OmWaraq, SCARF } from './Characters'
import { PhoneReal } from './PhoneReal'
import { CardOut, IdCard, PocketPhone, Printout, Shadow } from './pieces'
import { FLOOR_LABEL, zoneColor } from './rooms'
import { RoomSheets } from './RoomSheets'
import { hasWebGL } from './webgl'
import { LOST_TITLE, MIZLAJ, OM, ROOM_NAMES } from './script'
import { sfx } from './sound'
import { patch } from './state'
import { allSections, ar, useRoom } from './useRoom'
import '../lab/lab.css'
import './story.css'

export { unlocked } from './useRoom'

export default function Room({ ch }: { ch: number }) {
  const r = useRoom(ch)
  const fog = useFog(ch)
  const {
    def, sections, tents, s, focus, beat, setSheet, knockAnim, mizlajLine, omBubble, omShake, mizlajAlert, lit, setLit, catcherRef,
    doorOpen, mizlajAwake, covering, tip, found, next, rank, shadowAt, goal, advance, tapAdvance, skipAll, tapOm, knock, toggleFocus, openEvidence, toReader, goNext,
  } = r
  const roomRef = useRef<HTMLDivElement>(null)
  const readerRef = useRef<HTMLDivElement>(null)

  // ───────── البطاقة: سحب للقارئ، أو نقرة ─────────

  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  /** النقرة التي يطلقها المتصفح بعد السحب لا تُحسب */
  const dragged = useRef(false)
  const [cardXY, setCardXY] = useState<[number, number] | null>(null)
  const overReader = (el: Element) => {
    const a = el.getBoundingClientRect()
    const r = readerRef.current?.getBoundingClientRect()
    return !!r && a.right > r.left && a.left < r.right && a.bottom > r.top && a.top < r.bottom
  }
  const cardDown = (e: RPointerEvent<HTMLButtonElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const cardMove = (e: RPointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) return
    const x = e.clientX - d.x
    const y = e.clientY - d.y
    if (Math.hypot(x, y) > 6) d.moved = true
    if (d.moved) setCardXY([x, y])
  }
  const cardUp = (e: RPointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    drag.current = null
    dragged.current = !!d?.moved
    const hit = d?.moved && overReader(e.currentTarget)
    setCardXY(null)
    if (hit) toReader()
  }
  const cardClick = () => {
    // النقر بديل السحب؛ السحب يمر عبر cardUp
    if (dragged.current) {
      dragged.current = false
      return
    }
    toReader()
  }

  // ───────── الكشاف ─────────

  const torch = (e: RPointerEvent) => {
    const el = roomRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--x', `${e.clientX - r.left}px`)
    el.style.setProperty('--y', `${e.clientY - r.top}px`)
  }

  return (
    <ChaptersContext.Provider value={chapters}>
      <div
        className={`story ${lit ? 'lit' : ''} ${shadowAt ? 'dim' : ''}`}
        ref={roomRef}
        onPointerDown={torch}
        onPointerMove={torch}
        style={{ ['--zone' as string]: zoneColor(def) }}
      >
        <header className="hud">
          <div className="hud-row">
            <Link className="hud-btn" to="/" aria-label="الخروج إلى الفهرس">→</Link>
            <div className="hud-title">
              <h1>{ROOM_NAMES[ch - 1]}</h1>
              <p className="hud-goal" aria-live="polite">{goal}</p>
            </div>
            <button type="button" className="hud-btn" aria-pressed={focus} onClick={toggleFocus}>
              تركيز
            </button>
            <button type="button" className="hud-btn" aria-pressed={s.sound} aria-label="الصوت" onClick={() => patch(st => ({ sound: !st.sound }))}>
              {s.sound ? '🔊' : '🔇'}
            </button>
          </div>
          <div className="hud-counters">
            <button type="button" className="lift-btn" onClick={() => setSheet({ kind: 'lift' })} aria-label={`المصعد: الطابق ${FLOOR_LABEL[def.floor]}، الفصل ${ch}`}>
              المصعد · ف{ar(ch)}
            </button>
            {ch === 1 && hasWebGL() && (s.light || s.weak3d) && (
              <button type="button" className="lift-btn" onClick={() => patch(() => ({ light: false, weak3d: false }))}>ثلاثي الأبعاد</button>
            )}
            <span className="counts">
              <span>الأدلة {ar(found)} من {ar(sections.length)}</span>
              <span>{OM.counter} {ar(s.papers.length)} من {ar(7)}</span>
            </span>
          </div>
        </header>

        {/* ───────── الجدار ───────── */}
        <section className="wall" aria-label="الجدار والباب">
          <div className="sign" aria-hidden="true">رَصين</div>
          <div className={`wall-objects ${ch === 2 ? 'tri' : ''} n${def.objects.length}`}>
            {def.objects.map(o => {
              const sec = allSections.find(x => x.id === o.id)!
              const seen = s.evidence.includes(o.id)
              return (
                <button key={o.id} type="button" className={`obj ${seen ? 'seen' : ''} ${fog[o.id] ? 'fogged' : ''}`} onClick={() => openEvidence(o.id)} aria-label={`${o.tag}: ${sec.num} ${sec.title}${fog[o.id] ? ' (عليه ضباب النسيان)' : ''}`}>
                  <span className="obj-art">{o.art(seen)}</span>
                  {!!fog[o.id] && <CloudFog className="fog-mark" size={26} weight="duotone" aria-hidden="true" style={{ opacity: 0.45 + 0.55 * fog[o.id] }} />}
                  <span className="tag">{o.tag}</span>
                </button>
              )
            })}
          </div>
          <button type="button" className="switch" aria-pressed={lit} aria-label="مفتاح إنارة الغرفة" onClick={() => { sfx.click(); setLit(l => !l) }} />
          {doorOpen ? (
            <button type="button" className="doorway open" onClick={goNext} aria-label={next ? `الباب مفتوح: ادخلي ${next}` : 'الباب الأخير مفتوح'}>
              <span className="door-next">{next ?? 'النسيان'}</span>
              <span className="leaf" />
              <span className="lamp" />
            </button>
          ) : (
            <div className="doorway" aria-label="الباب مقفل" role="img">
              <span className="door-next">{next ?? ''}</span>
              <span className="leaf" />
              <span className="lamp" />
            </div>
          )}
          <div className={`reader ${doorOpen ? 'good' : ''}`} ref={readerRef} aria-label="قارئ الباب" role="img">
            <b>{doorOpen ? 'مفتوح' : 'مقفل'}</b>
            <i>بطاقة</i>
          </div>
          {!focus && (
            <div className={`mizlaj-spot ${covering ? 'covering' : 'beside'}`}>
              <button type="button" className="mizlaj-btn" onClick={knock} aria-label={mizlajAwake ? 'العم مِزلاج، اطرقي عليه' : 'العم مِزلاج نائم، طقّي عليه'}>
                <Mizlaj awake={mizlajAwake} knock={knockAnim} sway={mizlajAlert} />
              </button>
              {!mizlajAwake && s.omMet && !beat && <span className="knock-hint">{MIZLAJ.knockHint}</span>}
              <p className="plaque">{MIZLAJ.plaque}</p>
            </div>
          )}
          {shadowAt === 'wall' && <Shadow className="pass-wall" />}
          {/* كلام مِزلاج */}
          {!focus && (beat?.who === 'mizlaj' || mizlajAlert || (covering && s.omMet && !beat)) && (
            <p className="speech" aria-live="polite">
              {beat?.who === 'mizlaj' ? beat.text : mizlajAlert ? MIZLAJ.nudge : mizlajLine ?? MIZLAJ.asleep}
            </p>
          )}
          {!focus && !covering && !mizlajAwake && !beat && mizlajLine && <p className="speech" aria-live="polite">{mizlajLine}</p>}
        </section>

        {/* ───────── الأرض: أرقام الأدلة ───────── */}
        <section className="floor" aria-label="الأدلة">
          {tents.map((sec, i) => (
            <button key={sec.id} type="button" className={`tent ${s.evidence.includes(sec.id) ? 'seen' : ''} ${fog[sec.id] ? 'fogged' : ''}`} onClick={() => openEvidence(sec.id)} aria-label={`دليل ${i + 1}: ${sec.num} ${sec.title}${fog[sec.id] ? ' (عليه ضباب النسيان)' : ''}`}>
              <span aria-hidden="true">{i + 1}</span>
              {!!fog[sec.id] && <CloudFog className="fog-mark" size={22} weight="duotone" aria-hidden="true" style={{ opacity: 0.45 + 0.55 * fog[sec.id] }} />}
            </button>
          ))}
        </section>

        {/* ───────── المكتب ───────── */}
        <section className="counter" aria-label="المكتب">
          {!focus && (
            <div className="om-spot">
              {omBubble && <p className="om-bubble" role="status">{OM.nudge}</p>}
              {shadowAt === 'om' && <Shadow className="near-om" />}
              <button type="button" className="om-btn" onClick={tapOm} aria-label={tip ? 'أم ورق: عندها ورقة لك، اسحبيها' : 'أم ورق'}>
                <OmWaraq
                  scarf={SCARF[def.floor]}
                  shaking={omShake || beat?.who === 'om' || beat?.who === 'card'}
                  tip={tip}
                  mood={beat?.who === 'om' ? beat.mood : shadowAt === 'om' ? 'doubt' : undefined}
                />
              </button>
              <p className="plaque">{OM.plaque}</p>
            </div>
          )}
          <div className="desk-objects">
            {s.card && (
              <button
                type="button"
                className={`id-card ${cardXY ? 'dragging' : ''}`}
                style={cardXY ? { transform: `translate(${cardXY[0]}px, ${cardXY[1]}px) rotate(${Math.max(-12, Math.min(12, cardXY[0] / 20))}deg)` } : undefined}
                onPointerDown={cardDown}
                onPointerMove={cardMove}
                onPointerUp={cardUp}
                onPointerCancel={() => { drag.current = null; setCardXY(null) }}
                onClick={cardClick}
                aria-label={`بطاقتك (${rank}): اسحبيها إلى القارئ أو انقريها`}
              >
                <IdCard rank={rank} />
              </button>
            )}
            {s.phone && <PocketPhone onOpen={() => setSheet({ kind: 'phone' })} />}
            <button type="button" className="drawer-btn" onClick={() => setSheet({ kind: 'drawer' })}>
              {LOST_TITLE}
            </button>
          </div>

          {/* الورق يخرج من فتحة أم ورق */}
          {beat?.who === 'om' && <Printout key={beat.text} text={beat.text} onDone={advance} wisdom={!!beat.paper} />}
          {beat?.who === 'note' && <Printout key={beat.text} text={beat.text} onDone={advance} className="note-paper" label="ورقة ناقصة تركها النسيان" plain />}
          {beat?.who === 'card' && <CardOut rank={rank} onDone={advance} />}
        </section>

        <div className="dark" aria-hidden="true" />

        {/* أي لمسة تتخطى السطر الحالي */}
        {beat && (
          <div className="beat-layer">
            <button type="button" ref={catcherRef} className="catcher" onClick={tapAdvance} aria-label={beat.who === 'om' || beat.who === 'note' || beat.who === 'mizlaj' ? `${beat.text} — التالي` : 'التالي'} />
            <button type="button" className="skip-all" onClick={skipAll}>تخطّي الحوار</button>
          </div>
        )}
      </div>

      {/* النسخة الخفيفة لمن لم تمرّ بالبوابة والفحص: الجوال أولًا */}
      {!s.arrived && (
        <div className="intro">
          <PhoneReal first onClose={() => patch(() => ({ arrived: true, phone: true }))} onStudy={() => patch(() => ({ arrived: true, phone: true }))} />
        </div>
      )}
      <RoomSheets r={r} />
    </ChaptersContext.Provider>
  )
}
