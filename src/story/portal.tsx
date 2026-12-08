// النوافذ والقائمة تُعرض على body مباشرة: لا يحصرها أب فيه transform أو backdrop-filter (Safari)
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

export const toBody = (node: ReactNode) => (typeof document === 'undefined' ? node : createPortal(node, document.body))
