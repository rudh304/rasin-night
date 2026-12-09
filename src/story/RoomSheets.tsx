// نوافذ الغرفة، مشتركة بين الاستقبال والفصول: الدليل، قارئ الباب، أوراق أم ورق. (الجوال والدرج والمصعد في ☰)
import { SectionView } from '../components/SectionView'
import { hasThread } from '../components/thread/ThreadSection'
import { DoorQuiz } from './DoorQuiz'
import { Modal } from './Modal'
import { OM, PAPERS } from './script'
import { allSections, ar, sectionOf, type RoomState } from './useRoom'

export function RoomSheets({ r }: { r: RoomState }) {
  const { s, sheet, setSheet, focus, rec } = r
  const quizSheet = sheet?.kind === 'quiz' ? sheet : null
  const evidenceSec = sheet?.kind === 'evidence' ? allSections.find(x => x.id === sheet.id) : null
  return (
    <>
      {evidenceSec && (
        <Modal label={`دليل: ${evidenceSec.title}`} onClose={() => setSheet(null)} className={hasThread(evidenceSec.id) ? 'modal-paper modal-thread' : 'modal-paper'}>
          <p className="evidence-tag">{r.evidenceLabel(evidenceSec.id)}</p>
          <SectionView s={evidenceSec} />
          <button type="button" className="btn btn-torch btn-wide modal-close" onClick={() => setSheet(null)}>الرجوع للغرفة</button>
        </Modal>
      )}


      {quizSheet && (
        <Modal label="قارئ الباب" onClose={() => setSheet(null)} className="modal-term">
          <DoorQuiz
            questions={quizSheet.qs}
            sectionOf={sectionOf}
            pass={quizSheet.pass}
            passText={r.passText}
            showFirstWrong={!focus && !rec.wrongShown}
            onFirstWrong={r.onFirstWrong}
            onDone={r.doorDone}
            onWithdraw={() => setSheet(null)}
          />
        </Modal>
      )}

      {sheet?.kind === 'papers' && (
        <Modal label={OM.counter} onClose={() => setSheet(null)} className="modal-drawer">
          <h2 className="drawer-h">{OM.counter} {ar(s.papers.length)} من {ar(PAPERS)}</h2>
          {s.papers.length ? (
            <ul className="papers">{[...s.papers].sort((a, b) => a - b).map(n => <li key={n} className="paper-slip">{OM.rooms[n - 1]}</li>)}</ul>
          ) : (
            <p className="empty-note">لا أوراق بعد.</p>
          )}
          <button type="button" className="btn btn-night btn-wide modal-close" onClick={() => setSheet(null)}>إغلاق</button>
        </Modal>
      )}

    </>
  )
}

