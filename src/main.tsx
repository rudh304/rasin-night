import { lazy, StrictMode, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes, useLocation, useNavigate, useParams } from 'react-router'
import chapters from 'virtual:content'
import { ChapterView } from './pages/ChapterView'
import { IndexView } from './pages/IndexView'
import { Gate, LAB_GATE } from './story/Gate'
import { requestGyro } from './story/gyro'
import { patch, story } from './story/state'
import './styles.css'
import './components/thread/thread.css'

const LabRoutes = lazy(() => import('./lab/LabRoutes'))
const StoryRoutes = lazy(() => import('./story/StoryRoutes'))
const StartScreen = lazy(() => import('./story/Phone').then(m => ({ default: m.StartScreen })))

function ScrollToTarget() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const el = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    if (el) el.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

/** الفهرس، وشاشة البدء فوقه في أول زيارة فقط */
function Home() {
  const seen = story.use().introSeen
  const navigate = useNavigate()
  return (
    <>
      <IndexView chapters={chapters} />
      {!seen && (
        <Suspense fallback={<div className="intro" />}>
          <StartScreen
            // إذن الجيروسكوب داخل النقرة نفسها (iOS)
            onEnter={() => { requestGyro(); patch(() => ({ introSeen: true })); navigate('/story') }}
            onStudy={() => patch(() => ({ introSeen: true }))}
          />
        </Suspense>
      )}
    </>
  )
}

function ChapterRoute() {
  const chapter = chapters.find(c => String(c.n) === useParams().n)
  return chapter ? <ChapterView chapter={chapter} chapters={chapters} /> : <IndexView chapters={chapters} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollToTarget />
      <Routes>
        <Route path="/ch/:n" element={<ChapterRoute />} />
        <Route
          path="/lab/*"
          element={
            // مدخلها لمن في القصة فقط؛ من وضع المذاكرة تُفتح مباشرة
            <Gate id={LAB_GATE} when={story.get().arrived} name="غرفة التحقيق" sub="مفتوحة دائمًا" zone="#F2C94C">
              <Suspense fallback={<p className="loading">تُفتح غرفة التحقيق…</p>}>
                <LabRoutes />
              </Suspense>
            </Gate>
          }
        />
        <Route
          path="/story/*"
          element={
            <Suspense fallback={<p className="loading">يُفتح رَصين…</p>}>
              <StoryRoutes />
            </Suspense>
          }
        />
        <Route path="/" element={<Home />} />
        <Route path="*" element={<IndexView chapters={chapters} />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
