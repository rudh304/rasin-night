import { lazy, StrictMode, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes, useLocation, useNavigate, useParams } from 'react-router'
import chapters from 'virtual:content'
import { ChapterView } from './pages/ChapterView'
import { IndexView } from './pages/IndexView'
import { patch, story } from './story/state'
import './styles.css'

const LabRoutes = lazy(() => import('./lab/LabRoutes'))
const StoryRoutes = lazy(() => import('./story/StoryRoutes'))
const Intro = lazy(() => import('./story/Intro'))

function ScrollToTarget() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const el = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    if (el) el.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

/** الفهرس، ورسالة البداية فوقه في أول زيارة فقط */
function Home() {
  const seen = story.use().introSeen
  const navigate = useNavigate()
  const done = () => patch(() => ({ introSeen: true }))
  return (
    <>
      <IndexView chapters={chapters} />
      {!seen && (
        <Suspense fallback={<div className="intro" />}>
          <Intro onStory={() => { done(); navigate('/story') }} onStudy={done} />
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
            <Suspense fallback={<p className="loading">تُفتح غرفة التحقيق…</p>}>
              <LabRoutes />
            </Suspense>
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
