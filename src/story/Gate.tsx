// مدخل الغرفة ثلاثي الأبعاد، أول مرة فقط: ممر وباب، ثم محتوى الغرفة كما هو.
// لا يظهر مع غياب WebGL؛ وthree.js لا يُحمَّل إلا معه.
import { lazy, Suspense, useState, type ReactNode } from 'react'
import { addUnique, patch, story } from './state'
import { hasWebGL } from './webgl'

const Entrance = lazy(() => import('./Entrance'))

/** ثلاثي الأبعاد هو الأساس؛ بلا WebGL: «جولة سريعة» مباشرة */
export const use3d = () => hasWebGL()

/** رقم مدخل غرفة التحقيق (الفصول 2–7 بأرقامها) */
export const LAB_GATE = 8

export function Gate({ id, name, sub, zone, when = true, children }: { id: number; name: string; sub: string; zone: string; when?: boolean; children: ReactNode }) {
  const s = story.use()
  // يُحسب مرة عند الوصول: الدخول نفسه يضيف المدخل إلى المحفوظ ولا يقطع الوميض
  const [show] = useState(() => when && use3d() && !s.gates.includes(id))
  const [done, setDone] = useState(false)
  if (!show || done) {
    return (
      <>
        {children}
        {show && <div className="ent-flash" style={{ background: zone }} aria-hidden="true" />}
      </>
    )
  }
  const enter = () => {
    patch(st => ({ gates: addUnique(st.gates, id) }))
    setDone(true)
  }
  return (
    <Suspense fallback={<div className="ent-wait" />}>
      <Entrance name={name} sub={sub} zone={zone} onDone={enter} />
    </Suspense>
  )
}
