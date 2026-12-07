import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Inline } from '../content/types'

/** «احجبي الكلمات»: عند تفعيله يصير كل نص غامق شريطًا أسود يُكشف بالنقر */
export const RedactContext = createContext(false)

function Bar({ children, label }: { children: ReactNode; label: string }) {
  const [open, setOpen] = useState(false)
  return (
    <button
      type="button"
      className={open ? 'bar on' : 'bar'}
      data-check="b"
      aria-label={open ? label : 'كلمة محجوبة، اضغطي لكشفها'}
      onClick={() => setOpen(o => !o)}
    >
      {children}
    </button>
  )
}

export const plain = (c: Inline[]): string =>
  c.map(i => (i.t === 'text' || i.t === 'code' ? i.v : i.t === 'br' ? ' ' : 'c' in i ? plain(i.c) : '')).join('')

export function Inlines({ c }: { c: Inline[] }) {
  const redact = useContext(RedactContext)
  return (
    <>
      {c.map((i, k) => {
        switch (i.t) {
          case 'text': return i.v
          case 'br': return <br key={k} />
          case 'code': return <code key={k}>{i.v}</code>
          case 'i': return <em key={k}><Inlines c={i.c} /></em>
          case 'b':
            return redact ? (
              <Bar key={k} label={plain(i.c)}><Inlines c={i.c} /></Bar>
            ) : (
              <strong key={k} data-check="b"><Inlines c={i.c} /></strong>
            )
        }
      })}
    </>
  )
}
