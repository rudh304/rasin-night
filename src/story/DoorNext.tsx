// بعد فتح باب الفصل (CHANGES-9 §2): لا انتقال تلقائي، بل خياران بأسلوب الموقع بلا صندوق:
// قضايا هذا الفصل في غرفة التحقيق (ومعها عدد المحلول منها)، والمتابعة إلى الفصل التالي أو الختام.
// إن لم يكن للفصل قضايا فالمتابعة وحدها. باب الاستقبال (اللغز العام) لا يستعمله.
import { Link } from 'react-router'
import bank from '../../content/questions.json'
import { caseStatus } from '../lab/store'
import { splitBank, type BankEntry } from '../lab/types'
import { DOOR_NEXT, ROOM_NAMES } from './script'
import { sfx } from './sound'
import { ar } from './useRoom'

const { cases } = splitBank(bank as BankEntry[])
/** قضايا الفصل: كل ملف فيه جزء من الفصل (كما في تصفية غرفة التحقيق) */
export const casesOf = (ch: number) => cases.filter(c => c.parts.some(p => p.ch === ch))

/** onLeave: يُستدعى قبل الذهاب إلى غرفة التحقيق (باب الردهة يُنهي عرضه) */
export function DoorNext({ ch, onNext, onLeave }: { ch: number; onNext: () => void; onLeave?: () => void }) {
  const status = caseStatus.use()
  const list = casesOf(ch)
  const solved = list.filter(c => status[c.id] === 'solved').length
  // العودة من القضايا إلى مدخل الفصل التالي (أو الختام بعد الفصل السابع)
  const back = ch < 7 ? `/story/${ch + 1}` : '/story/end'
  return (
    <nav className="door-next" aria-label="بعد الباب">
      {list.length > 0 && (
        <Link className="door-next-opt" to={`/lab/cases?ch=${ch}&back=${encodeURIComponent(back)}`} onClick={() => { sfx.click(); onLeave?.() }}>
          <span>{DOOR_NEXT.cases}</span>
          <small>حُلّت {ar(solved)} من {ar(list.length)}</small>
        </Link>
      )}
      <button type="button" className="door-next-opt main" onClick={onNext}>
        <span>{ch < 7 ? DOOR_NEXT.next : DOOR_NEXT.end}</span>
        {ch < 7 && <small>{ROOM_NAMES[ch]}</small>}
      </button>
    </nav>
  )
}
