// مسارات القصة: /story إلى أول غرفة بابها مقفل، والقفل على القصة فقط.
import { Navigate, Route, Routes, useParams } from 'react-router'
import Ending from './Ending'
import Room, { unlocked } from './Room'
import { story } from './state'

/** أول فصل لم يُفتح بابه */
const current = (doors: readonly number[]) => [1, 2, 3, 4, 5, 6, 7].find(c => !doors.includes(c)) ?? 7

function Current() {
  return <Navigate to={`/story/${current(story.use().doors)}`} replace />
}

function RoomRoute() {
  const n = Number(useParams().ch)
  const doors = story.use().doors
  if (!(n >= 1 && n <= 7) || !unlocked(doors, n)) return <Navigate to={`/story/${current(doors)}`} replace />
  // مفتاح الغرفة: الانتقال لغرفة أخرى يبدأ حالتها من جديد
  return <Room key={n} ch={n} />
}

/** الختام بعد باب الفصل السابع فقط */
function EndRoute() {
  const doors = story.use().doors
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
