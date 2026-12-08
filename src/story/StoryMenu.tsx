// القائمة ☰ نفسها في كل فصول القصة: الجوال، البطاقة، أوراق أم ورق، درج المفقودات، المصعد، الصوت.
// ما يخص الاستقبال ثلاثي الأبعاد (الدفتر، أقرب دليل، التخطي) يُمرَّر في extra.
import { useState, type ReactNode } from 'react'
import { ReportSheet, reportText } from '../components/Report'
import { useNavigate } from 'react-router'
import { IdCard } from './pieces'
import { GUIDE, LOST_TITLE, OM } from './script'
import { arm, sfx } from './sound'
import { patch } from './state'
import { ar, type RoomState } from './useRoom'
import { hasWebGL } from './webgl'
import { toBody } from './portal'

export function StoryMenu({ r, open, setOpen, onPhone, onCard, extra, className = '' }: {
  r: RoomState
  open: boolean
  setOpen: (v: boolean) => void
  onPhone: () => void
  /** البطاقة: إلى قارئ الباب */
  onCard: () => void
  extra?: ReactNode
  className?: string
}) {
  const navigate = useNavigate()
  const [report, setReport] = useState(false)
  const { s, rank, setSheet } = r
  const close = () => setOpen(false)
  const sheet = (kind: 'drawer' | 'lift' | 'papers') => { close(); setSheet({ kind }) }
  const dot = <button type="button" className={`w-dot ${className}`} aria-label="القائمة" aria-expanded={open} onClick={() => { arm(); sfx.click(); setOpen(true) }}>☰</button>
  return (
    <>
      {/* فوق الجوال حين يرتفع: «تخطي» يبقى في متناولها */}
      {className.includes('over-phone') ? toBody(dot) : dot}
      {open && toBody(
        <div className="w-menu" role="dialog" aria-modal="true" aria-label="القائمة" onClick={e => e.target === e.currentTarget && close()}>
          <div className="w-menu-card">
            {s.phone && <button type="button" className="w-mi" onClick={() => { close(); onPhone() }}>{GUIDE.menu.phone}</button>}
            {s.card && (
              <button type="button" className="w-mi w-mi-card" onClick={() => { close(); onCard() }} aria-label={`${GUIDE.menu.card} (${rank}): إلى قارئ الباب`}>
                <span className="w-mi-cardart"><IdCard rank={rank} /></span>{GUIDE.menu.card}
              </button>
            )}
            {extra}
            <button type="button" className="w-mi" onClick={() => sheet('papers')}>{OM.counter}<small>{ar(s.papers.length)} من {ar(7)}</small></button>
            <button type="button" className="w-mi" onClick={() => sheet('drawer')}>{LOST_TITLE}</button>
            <button type="button" className="w-mi" onClick={() => sheet('lift')}>المصعد</button>
            <button type="button" className="w-mi" aria-pressed={s.sound} onClick={() => patch(st => ({ sound: !st.sound }))}>{GUIDE.menu.sound}<small>{s.sound ? 'يعمل' : 'مكتوم'}</small></button>
            {hasWebGL() && !s.light && <button type="button" className="w-mi" onClick={() => { close(); patch(() => ({ light: true })) }}>{GUIDE.menu.light}</button>}
            <button type="button" className="w-mi" onClick={() => { close(); setReport(true) }}>لقيتي خطأ؟</button>
            <button type="button" className="w-mi" onClick={() => navigate('/')}>{GUIDE.menu.exit}</button>
            <button type="button" className="w-mi w-mi-back" onClick={close}>رجوع</button>
          </div>
        </div>
      )}
      {report && <ReportSheet text={reportText.site()} onClose={() => setReport(false)} />}
    </>
  )
}
