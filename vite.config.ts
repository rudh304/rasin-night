import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { parseAll, chapterFile, CHAPTERS, stripPages } from './scripts/content/parse'

// يحوّل content/ch*.md إلى وحدة بيانات وقت البناء؛ المكونات لا تحمل نصًا من المحتوى
function content(): Plugin {
  const id = 'virtual:content'
  return {
    name: 'rasin-content',
    resolveId: s => (s === id ? '\0' + id : null),
    load(s) {
      if (s !== '\0' + id) return null
      CHAPTERS.forEach(n => this.addWatchFile(chapterFile(n)))
      return `export default ${JSON.stringify(parseAll())}`
    },
    handleHotUpdate({ file, server }) {
      if (!/content[\/]ch\d\.md$/.test(file)) return
      const mod = server.moduleGraph.getModuleById('\0' + id)
      if (mod) server.moduleGraph.invalidateModule(mod)
      server.ws.send({ type: 'full-reload' })
      return []
    },
  }
}

// يحذف أرقام صفحات PDF من نصوص بنك الأسئلة (why وwrong) وقت البناء؛ الحقل page يبقى لربط السؤال بقسمه
function questionsWithoutPages(): Plugin {
  const strip = (v: unknown): unknown =>
    typeof v === 'string' ? stripPages(v)
    : Array.isArray(v) ? v.map(strip)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, strip(x)]))
    : v
  return {
    name: 'rasin-questions',
    enforce: 'pre',
    transform(code, id) {
      if (!/content[\/\\]questions\.json$/.test(id)) return null
      return { code: JSON.stringify(strip(JSON.parse(code))), map: null }
    },
  }
}

export default defineConfig({
  plugins: [react(), content(), questionsWithoutPages()],
  // preview3d.html: معاينة رَصين ثلاثي الأبعاد بأسلوب §12 (منفصلة عن الموقع)
  build: { rollupOptions: { input: { main: 'index.html', preview3d: 'preview3d.html' } } },
})
