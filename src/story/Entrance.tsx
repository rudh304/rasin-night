// المدخل ثلاثي الأبعاد (المحرك في src/rasin3d/entrance.ts): تعليمة واحدة، والباب يُنقر.
import { useEffect, useRef, useState } from 'react'
import { EntranceEngine } from '../rasin3d/entrance'
import { reduced } from './pieces'
import { arm, sfx, vibrate } from './sound'
import './world3d.css'

/** auto: «نظرة على الحبكة» — الباب ينفتح وحده بعد التحميل */
export default function Entrance({ name, sub, zone, onDone, auto = false }: { name: string; sub: string; zone: string; onDone: () => void; auto?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<EntranceEngine | null>(null)
  const done = useRef(onDone)
  done.current = onDone
  const [loaded, setLoaded] = useState(false)
  const [opening, setOpening] = useState(false)

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    let e: EntranceEngine
    try {
      e = new EntranceEngine(el, { name, sub, zone, reduced: reduced() }, { onDoor: () => openRef.current(), onDone: () => done.current() })
    } catch {
      // بلا WebGL فعليًا: المحتوى مباشرة
      done.current()
      return
    }
    engine.current = e
    e.load().then(() => { if (engine.current === e) setLoaded(true) }).catch(() => done.current())
    const ro = new ResizeObserver(() => e.resize())
    ro.observe(el)
    return () => { ro.disconnect(); e.dispose(); engine.current = null }
    // المحرك يُنشأ مرة واحدة لكل مدخل
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openedAt = useRef(0)
  const open = () => {
    arm()
    // نقرة اللمس التي تتبع نقرة الباب نفسها تقع على طبقة التخطي: لا تُحسب
    if (openedAt.current && performance.now() - openedAt.current < 400) return
    if (!opening) { sfx.door(); vibrate(20); openedAt.current = performance.now() }
    setOpening(true)
    engine.current?.open()
  }
  // نقرة الباب يكتشفها المحرك
  const openRef = useRef(open)
  openRef.current = open
  useEffect(() => {
    if (!auto || !loaded) return
    const t = setTimeout(() => openRef.current(), 350)
    return () => clearTimeout(t)
  }, [auto, loaded])

  return (
    <div className={`world3d entrance ${loaded ? 'ready' : ''}`}>
      <canvas
        ref={canvas}
        className="world-canvas"
        aria-label={`مدخل ${name}: السحب للنظر حولك، ونقر الباب للدخول`}
      />
      {!loaded && <p className="world-loading">تُضاء {name}…</p>}
      <button type="button" className={`ent-cta ${loaded && !opening ? 'on' : ''}`} onClick={open} style={{ ['--zone' as string]: zone }}>
        <b>{name}</b>
        <small>{sub} · نقر الباب للدخول</small>
      </button>
      {opening && !auto && <button type="button" className="ent-skip" onClick={open} aria-label="تخطّي الدخول" />}
    </div>
  )
}
