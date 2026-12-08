import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { parseAll, chapterFile, CHAPTERS } from './scripts/content/parse'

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

export default defineConfig({
  plugins: [react(), content()],
  // preview3d.html: معاينة رَصين ثلاثي الأبعاد بأسلوب §12 (منفصلة عن الموقع)
  build: { rollupOptions: { input: { main: 'index.html', preview3d: 'preview3d.html' } } },
})
