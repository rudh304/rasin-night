// هل يدعم الجهاز WebGL؟ (غيابه يعني «جولة سريعة» مباشرة)
let webgl: boolean | null = null

export function hasWebGL() {
  if (webgl !== null) return webgl
  try {
    const c = document.createElement('canvas')
    webgl = !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    webgl = false
  }
  return webgl
}
