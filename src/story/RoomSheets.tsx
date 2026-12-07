// نوافذ الغرفة، مشتركة بين النسختين: الدليل، قارئ الباب، الجوال، الدرج، الأوراق، المصعد.
import { Link } from 'react-router'
import { SectionView } from '../components/SectionView'
import { hasThread } from '../components/thread/ThreadSection'
import { DoorQuiz } from './DoorQuiz'
import { Modal } from './Modal'
import { PhoneChat } from './Phone'
import { FLOOR_LABEL, ROOMS, zoneColor } from './rooms'
import { LOST, LOST_RETURNED, LOST_TITLE, OM, ROOM_NAMES } from './script'
import { allSections, ar, sectionOf, unlocked, type RoomState } from './useRoom'

export function RoomSheets({ r }: { r: RoomState }) {
  const { s, ch, sheet, setSheet, focus, rec } = r
  const quizSheet = sheet?.kind === 'quiz' ? sheet : null
  const evidenceSec = sheet?.kind === 'evidence' ? allSections.find(x => x.id === sheet.id) : null
  return (
    <>
      {evidenceSec && (
        <Modal label={`دليل: ${evidenceSec.title}`} onClose={() => setSheet(null)} className={hasThread(evidenceSec.id) ? 'modal-paper modal-thread' : 'modal-paper'}>
          <p className="evidence-tag">{r.evidenceLabel(evidenceSec.id)}</p>
          <SectionView s={evidenceSec} />
          <button type="button" className="btn btn-torch btn-wide modal-close" onClick={() => setSheet(null)}>ارجعي للغرفة</button>
        </Modal>
      )}


      {quizSheet && (
        <Modal label="قارئ الباب" onClose={() => setSheet(null)} className="modal-term">
          <DoorQuiz
            questions={quizSheet.qs}
            sectionOf={sectionOf}
            passText={r.passText}
            showFirstWrong={!focus && !rec.wrongShown}
            onFirstWrong={r.onFirstWrong}
            onDone={r.doorDone}
            onWithdraw={() => setSheet(null)}
          />
        </Modal>
      )}

      {sheet?.kind === 'phone' && (
        <Modal label="الجوال" onClose={() => setSheet(null)} className="modal-phone">
          <PhoneChat live={false} onDone={() => setSheet(null)} doneLabel="أعيديه إلى جيبك" />
        </Modal>
      )}

      {sheet?.kind === 'drawer' && (
        <Modal label={LOST_TITLE} onClose={() => setSheet(null)} className="modal-drawer">
          <LostDrawer doors={s.doors} />
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>أغلقي الدرج</button>
        </Modal>
      )}

      {sheet?.kind === 'papers' && (
        <Modal label={OM.counter} onClose={() => setSheet(null)} className="modal-drawer">
          <h2 className="drawer-h">{OM.counter} {ar(s.papers.length)} من {ar(7)}</h2>
          {s.papers.length ? (
            <ul className="papers">{[...s.papers].sort((a, b) => a - b).map(n => <li key={n} className="paper-slip">{OM.rooms[n - 1]}</li>)}</ul>
          ) : (
            <p className="empty-note">لا أوراق بعد.</p>
          )}
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>أغلقي</button>
        </Modal>
      )}

      {sheet?.kind === 'lift' && (
        <Modal label="المصعد" onClose={() => setSheet(null)} className="modal-drawer">
          <h2 className="drawer-h">المصعد</h2>
          <ol className="lift">
            {ROOMS.map(r => {
              const open = unlocked(s.doors, r.ch)
              const here = r.ch === ch
              return (
                <li key={r.ch}>
                  {open && !here ? (
                    <Link to={`/story/${r.ch}`} onClick={() => setSheet(null)} className="lift-row">
                      <span className="lift-n" style={{ background: zoneColor(r) }}>{ar(r.ch)}</span>
                      <span>{ROOM_NAMES[r.ch - 1]}<small>الطابق {FLOOR_LABEL[r.floor]}{s.doors.includes(r.ch) ? ' · بابها مفتوح' : ''}</small></span>
                    </Link>
                  ) : (
                    <span className={`lift-row ${here ? 'here' : 'locked'}`} aria-current={here ? 'location' : undefined}>
                      <span className="lift-n" style={{ background: open ? zoneColor(r) : '#3a4549' }}>{ar(r.ch)}</span>
                      <span>{ROOM_NAMES[r.ch - 1]}<small>{here ? 'أنتِ هنا' : `مقفلة · افتحي باب الفصل ${ar(r.ch - 1)}`}</small></span>
                    </span>
                  )}
                </li>
              )
            })}
            <li>
              <Link to="/lab" className="lift-row">
                <span className="lift-n" style={{ background: '#F08A72' }}>؟</span>
                <span>غرفة التحقيق<small>الطابق الأول · مفتوحة دائمًا</small></span>
              </Link>
            </li>
          </ol>
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>أغلقي</button>
        </Modal>
      )}
    </>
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
