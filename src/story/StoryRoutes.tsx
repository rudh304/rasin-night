// مسارات القصة: /story إلى أول غرفة بابها مقفل، والقفل على القصة فقط.
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router'
import Ending from './Ending'
import Room, { unlocked } from './Room'
import { story } from './state'
import { hasWebGL } from './webgl'
import { ROOM_NAMES } from './script'
import { useTitle } from '../useTitle'

/** ثلاثي الأبعاد: three.js يُحمَّل هنا فقط، وعند الحاجة */
const World3D = lazy(() => import('./World3D'))

/** ثلاثي الأبعاد هو الأساس؛ الثنائية عند «نسخة خفيفة» أو غياب WebGL أو ضعف الأداء */
export const use3d = (s: { light: boolean; weak3d: boolean }) => hasWebGL() && !s.light && !s.weak3d

/** الغرف المبنية بثلاثي الأبعاد حتى الآن */
const ROOMS_3D = [1]

/** أول فصل لم يُفتح بابه */
const current = (doors: readonly number[]) => [1, 2, 3, 4, 5, 6, 7].find(c => !doors.includes(c)) ?? 7

function Current() {
  return <Navigate to={`/story/${current(story.use().doors)}`} replace />
}

function RoomRoute() {
  const n = Number(useParams().ch)
  const s = story.use()
  const doors = s.doors
  useTitle(ROOM_NAMES[n - 1] ?? 'القصة')
  if (!(n >= 1 && n <= 7) || !unlocked(doors, n)) return <Navigate to={`/story/${current(doors)}`} replace />
  if (ROOMS_3D.includes(n) && use3d(s)) {
    return (
      <Suspense fallback={<p className="loading">تُضاء رَصين…</p>}>
        <World3D />
      </Suspense>
    )
  }
  // مفتاح الغرفة: الانتقال لغرفة أخرى يبدأ حالتها من جديد
  return <Room key={n} ch={n} />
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
