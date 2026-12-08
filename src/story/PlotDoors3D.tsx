// «نظرة على الحبكة»: مداخل الفصول السبعة تنفتح تباعًا بمحرك المدخل نفسه، يُبنى مرة ويتغير اسمه ولونه لكل غرفة.
import { useEffect, useRef, useState } from 'react'
import { EntranceEngine } from '../rasin3d/entrance'
import { reduced } from './pieces'
import { ROOMS, zoneColor } from './rooms'
import { ROOM_NAMES } from './script'
import { sfx } from './sound'
import { ar } from './useRoom'
import './world3d.css'

const sub = (n: number) => `الفصل ${ar(n + 1)}`

export default function PlotDoors3D({ n, onDoor }: { n: number; onDoor: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<EntranceEngine | null>(null)
  const done = useRef(onDoor)
  done.current = onDoor
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    let e: EntranceEngine
    try {
      e = new EntranceEngine(el, { name: ROOM_NAMES[0], sub: sub(0), zone: zoneColor(ROOMS[0]), reduced: reduced() }, { onDoor: () => {}, onDone: () => done.current() })
    } catch {
      return
    }
    e.rate = 1.7
    engine.current = e
    e.load().then(() => { if (engine.current === e) setReady(true) }).catch(() => {})
    const ro = new ResizeObserver(() => e.resize())
    ro.observe(el)
    return () => { ro.disconnect(); e.dispose(); engine.current = null }
  }, [])

  // كل غرفة: اسمها ولونها، ثم ينفتح بابها وحده
  useEffect(() => {
    const e = engine.current
    if (!e || !ready) return
    let t = 0
    let live = true
    e.retarget(ROOM_NAMES[n], sub(n), zoneColor(ROOMS[n]), () => done.current()).then(() => {
      if (live) t = window.setTimeout(() => { sfx.door(); e.open() }, 250)
    })
    return () => { live = false; clearTimeout(t) }
  }, [n, ready])

  return (
    <div className={`world3d entrance ${ready ? 'ready' : ''}`}>
      <canvas ref={canvas} className="world-canvas" aria-label={`مدخل ${ROOM_NAMES[n]}`} />
    </div>
  )
}
