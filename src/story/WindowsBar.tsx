// نوافذ الواجهة السبع (التعديل 3): نافذة لكل فصل تُضاء بلون منطقته حين يُفتح بابه. شريط التقدم نفسه في الفهرس وشاشة البدء.
import { ROOMS, zoneColor } from './rooms'
import { story } from './state'

export function WindowsBar({ className = '' }: { className?: string }) {
  const s = story.use()
  return (
    <span className={`windows-bar ${className}`} role="img" aria-label={`أبواب مفتوحة: ${s.doors.length} من 7`}>
      {ROOMS.map(d => {
        const on = s.doors.includes(d.ch)
        return <i key={d.ch} className={on ? 'on' : ''} style={on ? ({ '--w': zoneColor(d) } as React.CSSProperties) : undefined} />
      })}
    </span>
  )
}
