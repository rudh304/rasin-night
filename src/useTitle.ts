// عنوان كل صفحة في المتصفح: «الصفحة · ليلة في رَصين»، والفهرس «ليلة في رَصين» وحده.
import { useEffect } from 'react'

export const SITE = 'ليلة في رَصين'

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE
  }, [title])
}
