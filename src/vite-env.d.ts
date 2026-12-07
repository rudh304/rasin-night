/// <reference types="vite/client" />

declare module 'virtual:content' {
  const chapters: import('./content/types').Chapter[]
  export default chapters
}
