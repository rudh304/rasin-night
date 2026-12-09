// مسارات القصة: /story إلى أول غرفة بابها مقفل، والقفل على القصة فقط.
import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router'
import Ending from './Ending'
import { Gate, use3d } from './Gate'
import { HallDoor } from './HallDoor'
import StoryChapter from './StoryChapter'
import { currentChapter } from './StoryMenu'
import { ROOMS, zoneColor } from './rooms'
import { patch, story } from './state'
import { ROOM_NAMES } from './script'
import { ar, unlocked } from './useRoom'
import { useTitle } from '../useTitle'

/** ثلاثي الأبعاد: three.js يُحمَّل هنا فقط، وعند الحاجة */
const World3D = lazy(() => import('./World3D'))

export { use3d }

/** الاستقبال وحده مشهد كامل؛ لبقية الفصول مدخل ثلاثي الأبعاد ثم صفحة الفصل */
const ROOMS_3D = [1]

const current = currentChapter

/** «دخول رَصين» يكمل من حيث توقفت: آخر فصل كانت فيه إن بقي مفتوحًا، وإلا أول فصل لم يُفتح بابه؛ وقبل الوصول: البوابة */
function Current() {
  const s = story.use()
  const ch = !s.arrived ? 1 : s.lastCh >= 1 && s.lastCh <= 7 && unlocked(s.doors, s.lastCh) ? s.lastCh : current(s.doors)
  return <Navigate to={`/story/${ch}`} replace />
}

function RoomRoute() {
  const n = Number(useParams().ch)
  const s = story.use()
  const doors = s.doors
  useTitle(ROOM_NAMES[n - 1] ?? 'القصة')
  const valid = n >= 1 && n <= 7 && unlocked(doors, n)
  // المكان في القصة: يُحفظ ليكمل منه «دخول رَصين»
  useEffect(() => { if (valid && story.get().lastCh !== n) patch(() => ({ lastCh: n })) }, [valid, n])
  if (!valid) return <Navigate to={`/story/${current(doors)}`} replace />
  // بلا WebGL: «جولة سريعة» مباشرة
  if (!use3d()) {
    patch(() => ({ introSeen: true }))
    return <Navigate to="/" replace />
  }
  if (ROOMS_3D.includes(n)) {
    return (
      <Suspense fallback={<p className="loading">تُضاء رَصين…</p>}>
        <World3D />
      </Suspense>
    )
  }
  // الفصل الثاني: «باب الردهة» بأسئلة الفصل الأول أولًا، مرة واحدة (CHANGES-6 §3)
  if (n === 2 && !s.hall && !doors.includes(2)) return <HallDoor />
  // بقية الفصول: المدخل أول مرة، ثم صفحة الفصل؛ والمفتاح يبدأ حالة كل فصل من جديد
  return (
    <Gate key={n} id={n} name={ROOM_NAMES[n - 1]} sub={`الفصل ${ar(n)}`} zone={zoneColor(ROOMS[n - 1])}>
      <StoryChapter ch={n} />
    </Gate>
  )
}

/** الختام بعد باب الفصل السابع فقط */
function EndRoute() {
  const doors = story.use().doors
  useTitle('الختام')
  return doors.includes(7) ? <Ending /> : <Navigate to={`/story/${current(doors)}`} replace />
}

export default function StoryRoutes() {
  return (
    <Routes>
      <Route index element={<Current />} />
      <Route path="end" element={<EndRoute />} />
      <Route path=":ch" element={<RoomRoute />} />
    </Routes>
  )
}
