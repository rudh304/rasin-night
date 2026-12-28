// القائمة ☰ نفسها في كل صفحات القصة وغرفة التحقيق (CHANGES-5 §9)، بهذا الترتيب:
// الجوال، دليل المهمة، دفتر الأدلة، أقرب دليل، تقدمي، غرفة التحقيق، درج المفقودات، البطاقة، المصعد، تبليغ عن خطأ.
// البطاقة تُعرض فقط؛ أسئلة الباب من الباب نفسه. ما يخص الاستقبال ثلاثي الأبعاد (الجوال الأول، الدفتر بالأوراق، توجيه النظر) يُمرَّر من الخارج.
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import chapters from 'virtual:content'
import { ReportSheet, reportText } from '../components/Report'
import { ResetProgress } from '../components/ResetProgress'
import { history } from '../lab/store'
import { percent } from '../lab/logic'
import { useDone } from '../progress'
import { rankOf } from './logic'
import { Modal } from './Modal'
import { IdCard } from './pieces'
import { memory, unreadTotal } from './phoneMemory'
import { toBody } from './portal'
import { FLOOR_LABEL, ROOMS, zoneColor } from './rooms'
import { GUIDE, LOST, LOST_RETURNED, LOST_TITLE, RANKS, ROOM_NAMES } from './script'
import { arm, sfx } from './sound'
import { patch, story } from './state'
import './story.css'
import './world3d.css'

const PhoneReal = lazy(() => import('./PhoneReal').then(m => ({ default: m.PhoneReal })))

/** أرقام عربية لعدّادات القصة */
const ar = (n: number) => n.toLocaleString('ar-SA')
/** أول فصل لم يُفتح بابه */
export const currentChapter = (doors: readonly number[]) => [1, 2, 3, 4, 5, 6, 7].find(c => !doors.includes(c)) ?? 7
const sectionsOf = (ch: number) => chapters.find(c => c.n === ch)!.parts.flatMap(p => p.sections)

type Sheet = 'notebook' | 'progress' | 'drawer' | 'lift' | 'report' | 'card'

export function StoryMenu({ ch, open: openProp, setOpen: setOpenProp, onPhone, onNotebook, onNearest, onSkip, className = '' }: {
  /** الفصل الحالي؛ خارج الفصول (غرفة التحقيق والختام): أول فصل لم يُفتح بابه */
  ch?: number
  open?: boolean
  setOpen?: (v: boolean) => void
  /** الاستقبال يفتح جواله بنفسه (أول مرة وإيقاف المشي) */
  onPhone?: (app?: 'mission') => void
  onNotebook?: () => void
  onNearest?: () => void
  /** الاستقبال قبل الوصول: تخطي مسار البداية (البوابة والرسالة والتفتيش) إلى الاستقبال */
  onSkip?: () => void
  className?: string
}) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const s = story.use()
  const done = useDone()
  const [own, setOwn] = useState(false)
  const open = openProp ?? own
  const setOpen = setOpenProp ?? setOwn
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [phone, setPhone] = useState<'home' | 'mission' | null>(null)
  const here = ch ?? currentChapter(s.doors)
  const read = (id: string) => done.has(id) || s.evidence.includes(id)
  const close = () => setOpen(false)
  const pick = (f: () => void) => () => { sfx.click(); close(); f() }

  // Esc يغلق القائمة
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  const showPhone = (app?: 'mission') => (onPhone ? onPhone(app) : setPhone(app ?? 'home'))
  const nearest = () => {
    if (onNearest) return onNearest()
    if (here === 1) return navigate('/story/1')
    const next = sectionsOf(here).find(x => !read(x.id)) ?? sectionsOf(here)[0]
    navigate(`/story/${here}#${next.id}`)
  }
  const inLab = pathname.startsWith('/lab')
  // نقطة حمراء ما دام في الجوال ما لم يُقرأ (CHANGES-6 §5)، وخافت ما دام في صينية التفتيش (§6)
  const unread = unreadTotal(memory.use().read) > 0
  const inTray = s.tray === 1 && !s.arrived

  const dot = <button type="button" className={`w-dot ${className}`} aria-label="القائمة" aria-expanded={open} onClick={() => { arm(); sfx.click(); setOpen(true) }}>☰</button>
  const rank = RANKS[rankOf(s.doors)]
  return (
    <>
      {/* فوق الجوال حين يرتفع */}
      {className.includes('over-phone') ? toBody(dot) : dot}
      {open && toBody(
        <div className="w-menu" role="dialog" aria-modal="true" aria-label="القائمة" onClick={e => e.target === e.currentTarget && close()}>
          <div className="w-menu-card">
            <button type="button" className="w-menu-x" onClick={close} aria-label="إغلاق القائمة">×</button>
            {onSkip && <button type="button" className="w-mi" onClick={pick(onSkip)}>{GUIDE.menu.skip}<small>{GUIDE.menu.skipTo}</small></button>}
            {inTray ? (
              <>
                <button type="button" className="w-mi" disabled aria-disabled="true">{GUIDE.menu.phone}<small>{GUIDE.inTray}</small></button>
                <button type="button" className="w-mi" disabled aria-disabled="true">{GUIDE.menu.mission}<small>{GUIDE.inTray}</small></button>
              </>
            ) : (
              <>
                <button type="button" className="w-mi w-mi-phone" onClick={pick(() => showPhone())}>
                  <span>{GUIDE.menu.phone}{unread && <i className="w-mi-dot" aria-label="فيه ما لم يُقرأ" />}</span>
                </button>
                <button type="button" className="w-mi" onClick={pick(() => showPhone('mission'))}>{GUIDE.menu.mission}</button>
              </>
            )}
            <button type="button" className="w-mi" onClick={pick(() => (onNotebook ? onNotebook() : setSheet('notebook')))}>
              {GUIDE.menu.notebook}<small>{ROOM_NAMES[here - 1]} · {ar(sectionsOf(here).filter(x => read(x.id)).length)} من {ar(sectionsOf(here).length)}</small>
            </button>
            <button type="button" className="w-mi" onClick={pick(nearest)}>{GUIDE.menu.nearest}</button>
            <button type="button" className="w-mi" onClick={pick(() => setSheet('progress'))}>{GUIDE.menu.progress}<small>الأبواب المفتوحة {ar(s.doors.length)} من {ar(7)}</small></button>
            {/* غرفة التحقيق من أي مكان؛ المكان في القصة محفوظ ويعود إليه «دخول رَصين» */}
            {inLab ? (
              <button type="button" className="w-mi" disabled aria-disabled="true">{GUIDE.menu.lab}<small>{GUIDE.menu.here}</small></button>
            ) : (
              <button type="button" className="w-mi" onClick={pick(() => navigate('/lab'))}>{GUIDE.menu.lab}</button>
            )}
            <button type="button" className="w-mi" onClick={pick(() => setSheet('drawer'))}>{LOST_TITLE}</button>
            {s.card ? (
              <button type="button" className="w-mi w-mi-card" onClick={pick(() => setSheet('card'))} aria-label={`${GUIDE.menu.card} (${rank})`}>
                <span className="w-mi-cardart"><IdCard rank={rank} /></span>{GUIDE.menu.card}
              </button>
            ) : (
              <button type="button" className="w-mi w-mi-card" disabled aria-disabled="true">
                <span className="w-mi-cardart"><IdCard rank={RANKS[0]} /></span>
                <span>{GUIDE.menu.card}<small>{GUIDE.menu.cardLater}</small></span>
              </button>
            )}
            <button type="button" className="w-mi" onClick={pick(() => setSheet('lift'))}>{GUIDE.menu.lift}</button>
            <button type="button" className="w-mi" onClick={pick(() => setSheet('report'))}>{GUIDE.menu.report}</button>
          </div>
        </div>
      )}

      {sheet === 'notebook' && (
        <Modal label={GUIDE.menu.notebook} onClose={() => setSheet(null)} className="modal-drawer">
          <h2 className="drawer-h">{GUIDE.menu.notebook}<small className="drawer-sub">{ROOM_NAMES[here - 1]}</small></h2>
          <ol className="w-notes">
            {sectionsOf(here).map(x => (
              <li key={x.id}>
                <button
                  type="button"
                  className={read(x.id) ? 'seen' : ''}
                  onClick={() => { setSheet(null); navigate(here === 1 ? '/story/1' : `/story/${here}#${x.id}`) }}
                >
                  <span>{x.num} {x.title}</span><small>{read(x.id) ? 'قُرئ' : 'لم يُقرأ بعد'}</small>
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>إغلاق</button>
        </Modal>
      )}

      {sheet === 'progress' && <ProgressSheet read={read} onClose={() => setSheet(null)} />}

      {sheet === 'drawer' && (
        <Modal label={LOST_TITLE} onClose={() => setSheet(null)} className="modal-drawer">
          <LostDrawer doors={s.doors} />
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>إغلاق الدرج</button>
        </Modal>
      )}

      {sheet === 'lift' && <LiftSheet here={pathname.startsWith('/story/') ? ch : undefined} onClose={() => setSheet(null)} />}

      {sheet === 'report' && <ReportSheet text={reportText.site()} onClose={() => setSheet(null)} />}

      {/* البطاقة فقط: كبيرة في المنتصف، وتُغلق بالنقر خارجها */}
      {sheet === 'card' && toBody(
        <div className="card-view" role="dialog" aria-modal="true" aria-label={GUIDE.menu.card} onClick={e => e.target === e.currentTarget && setSheet(null)}>
          <div className="card-view-body">
            <span className="card-view-art"><IdCard rank={rank} /></span>
            <p className="card-view-rank">{rank}</p>
            <p className="card-view-doors">الأبواب المفتوحة {ar(s.doors.length)} من {ar(7)}</p>
            <p className="card-view-use">{GUIDE.menu.cardUse}</p>
          </div>
        </div>
      )}

      {phone && (
        <Suspense fallback={null}>
          <PhoneReal first={false} app={phone === 'mission' ? 'mission' : undefined} onClose={() => setPhone(null)} onStudy={() => navigate('/')} />
        </Suspense>
      )}
    </>
  )
}

/** تقدمي: الفصول السبعة وما قُرئ من كل فصل، والأبواب المفتوحة، ونتائج الاختبارات */
function ProgressSheet({ read, onClose }: { read: (id: string) => boolean; onClose: () => void }) {
  const s = story.use()
  const h = history.use()
  return (
    <Modal label={GUIDE.menu.progress} onClose={onClose} className="modal-drawer">
      <h2 className="drawer-h">{GUIDE.menu.progress}</h2>
      <ol className="w-progress">
        {chapters.map(c => {
          const secs = sectionsOf(c.n)
          const n = secs.filter(x => read(x.id)).length
          const scores = h.filter(a => a.byCh[c.n]).map(a => percent(...a.byCh[c.n]))
          const best = scores.length ? Math.max(...scores) : null
          const door = s.doors.includes(c.n)
          return (
            <li key={c.n}>
              <span className="lift-n" style={{ background: zoneColor(ROOMS[c.n - 1]) }}>{ar(c.n)}</span>
              <span className="w-progress-body">
                <b>{c.title}</b>
                <span className="w-progress-meter" aria-hidden="true"><span style={{ width: `${(n / secs.length) * 100}%` }} /></span>
                <small>
                  قُرئ {ar(n)} من {ar(secs.length)} · {door ? 'الباب مفتوح ✓' : 'الباب مقفل'}
                  {s.door[c.n]?.fails ? ` · رسوب متتالٍ ${ar(s.door[c.n].fails)}` : ''}
                  {best !== null ? ` · أفضل اختبار ${ar(best)}٪` : ''}
                </small>
              </span>
            </li>
          )
        })}
      </ol>
      {h.length > 0 && <p className="empty-note">آخر اختبار في غرفة التحقيق: {ar(percent(h[h.length - 1].correct, h[h.length - 1].total))}٪</p>}
      <ResetProgress className="reset-in-sheet" />
      <button type="button" className="btn btn-night btn-wide modal-close" onClick={onClose}>إغلاق</button>
    </Modal>
  )
}

/** المصعد: كل الفصول متاحة دون حل أسئلة الأبواب (CHANGES-11)، ومراجعة ليلة الفاينل، وغرفة التحقيق، و«البداية» لشاشة البداية. here: الفصل الحالي إن كانت في فصل */
export function LiftSheet({ here, onClose }: { here?: number; onClose: () => void }) {
  const s = story.use()
  const navigate = useNavigate()
  return (
    <Modal label={GUIDE.menu.lift} onClose={onClose} className="modal-drawer">
      <h2 className="drawer-h">{GUIDE.menu.lift}<small className="drawer-sub">كل الفصول متاحة، وأسئلة الأبواب باقية في أماكنها.</small></h2>
      <ol className="lift">
        {ROOMS.map(r => {
          const door = s.doors.includes(r.ch)
          const now = r.ch === here
          return (
            <li key={r.ch}>
              {!now ? (
                <Link to={`/story/${r.ch}`} onClick={() => { if (r.ch === 2) patch(() => ({ hallSkip: true })); onClose() }} className="lift-row">
                  <span className="lift-n" style={{ background: zoneColor(r) }}>{ar(r.ch)}</span>
                  <span>{ROOM_NAMES[r.ch - 1]}<small>الفصل {ar(r.ch)} · الطابق {FLOOR_LABEL[r.floor]}{door ? ' · الباب مفتوح ✓' : ''}</small></span>
                </Link>
              ) : (
                <span className="lift-row here" aria-current="location">
                  <span className="lift-n" style={{ background: zoneColor(r) }}>{ar(r.ch)}</span>
                  <span>{ROOM_NAMES[r.ch - 1]}<small>المكان الحالي</small></span>
                </span>
              )}
            </li>
          )
        })}
        <li>
          <Link to="/lab" onClick={onClose} className="lift-row">
            <span className="lift-n" style={{ background: '#F08A72' }}>؟</span>
            <span>غرفة التحقيق<small>الطابق الأول · مفتوحة دائمًا</small></span>
          </Link>
        </li>
        <li>
          {/* صفحة مستقلة في public/final، خارج React */}
          <a href="/final/" className="lift-row">
            <span className="lift-n" style={{ background: '#F2C94C' }}>★</span>
            <span>مراجعة ليلة الفاينل<small>السطح · ملخصات وأسئلة ومقالي واختبار تجريبي</small></span>
          </a>
        </li>
        <li>
          <button type="button" className="lift-row lift-start" onClick={() => { onClose(); patch(() => ({ introSeen: false })); navigate('/') }}>
            <span className="lift-n" style={{ background: '#9aa6aa' }}>⌂</span>
            <span>{GUIDE.menu.start}<small>شاشة البداية</small></span>
          </button>
        </li>
      </ol>
      <button type="button" className="btn btn-night btn-wide modal-close" onClick={onClose}>إغلاق</button>
    </Modal>
  )
}

export function LostDrawer({ doors }: { doors: readonly number[] }) {
  return (
    <>
      <h2 className="drawer-h">{LOST_TITLE}</h2>
      <ol className="lost">
        {LOST.map((l, i) => {
          const open = i < doors.length
          const returned = i === LOST.length - 1 && doors.includes(7)
          return (
            <li key={i} className={open ? 'open' : 'locked'}>
              {open ? (
                <>
                  <span>{l.item}</span>
                  {l.note && <em>{l.note}</em>}
                  {returned && <span className="stamp">{LOST_RETURNED}</span>}
                </>
              ) : (
                <span className="lost-locked">مقفل · يُفتح مع الباب {ar(i + 1)}</span>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}
