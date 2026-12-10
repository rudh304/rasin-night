import { lazy, StrictMode, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes, useLocation, useNavigate, useParams } from 'react-router'
import chapters from 'virtual:content'
import { ChapterView } from './pages/ChapterView'
import { IndexView } from './pages/IndexView'
import { Gate, LAB_GATE } from './story/Gate'
import { INTRO } from './story/script'
import { patch, story } from './story/state'
import { hasWebGL } from './story/webgl'
import './styles.css'
import './components/thread/thread.css'

const LabRoutes = lazy(() => import('./lab/LabRoutes'))
const StoryRoutes = lazy(() => import('./story/StoryRoutes'))
const Plot = lazy(() => import('./story/Plot'))
const StartScreen = lazy(() => import('./story/Start').then(m => ({ default: m.StartScreen })))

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
            // بلا WebGL: «جولة سريعة» مباشرة
            onEnter={() => { patch(() => ({ introSeen: true, pos: null })); if (hasWebGL()) navigate('/story') }}
            onStudy={() => patch(() => ({ introSeen: true }))}
            onPlot={() => navigate('/plot')}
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

// فتح صفحة من القصة أو تحديثها يبدأ بشاشة البداية، ثم «دخول رَصين» من أمام البوابة (CHANGES-8 §4).
// قبل أي عرض، ومرة واحدة لكل تحميل؛ الانتقال إلى القصة من داخل الموقع (المصعد من غرفة التحقيق مثلًا) لا يتأثر
if (location.pathname.startsWith('/story')) history.replaceState(null, '', '/')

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
            <Gate id={LAB_GATE} when={story.get().arrived && !location.search.includes('back=')} name="غرفة التحقيق" sub="مفتوحة دائمًا" zone="#F2C94C">
              <Suspense fallback={<p className="loading">تُفتح غرفة التحقيق…</p>}>
                <LabRoutes />
              </Suspense>
            </Gate>
          }
        />
        <Route
          path="/story/*"
          element={
            <Suspense fallback={<p className="loading">{INTRO.welcome}</p>}>
              <StoryRoutes />
            </Suspense>
          }
        />
        <Route
          path="/plot"
          element={
            <Suspense fallback={<p className="loading">يُفتح الملف…</p>}>
              <Plot />
            </Suspense>
          }
        />
        <Route path="/" element={<Home />} />
        <Route path="*" element={<IndexView chapters={chapters} />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
