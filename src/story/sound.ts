// أصوات قصيرة واهتزاز: إضافة فقط، والتنبيه الأساسي بصري.
// لا صوت قبل أول لمسة (سياسة المتصفحات)، وزر الكتم يوقف الصوت والاهتزاز معًا.
let ac: AudioContext | null = null
let on = true
let armed = false

export const setSound = (v: boolean) => { on = v }

/**
 * يُستدعى مع أول لمسة في القصة («ادخلي رَصين» أولًا)، داخل النقرة نفسها.
 * playback قبل إنشاء AudioContext: يعمل الصوت في الآيفون حتى مع وضع الصامت، حيث يُدعم.
 */
export function arm() {
  armed = true
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (!ac && session && session.type !== 'playback') session.type = 'playback'
  } catch {
    // غير مدعوم: يعمل كالمعتاد
  }
  try {
    ac ??= new AudioContext()
    if (ac.state === 'suspended') void ac.resume()
  } catch {
    ac = null
  }
}

const ready = () => on && armed && ac

function tone(f: number, d = 0.08, type: OscillatorType = 'square', v = 0.05, at = 0, to?: number) {
  const a = ready()
  if (!a) return
  try {
    const o = a.createOscillator()
    const g = a.createGain()
    const t = a.currentTime + at
    o.type = type
    o.frequency.setValueAtTime(f, t)
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d)
    g.gain.setValueAtTime(v, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g).connect(a.destination)
    o.start(t)
    o.stop(t + d)
  } catch {
    // الصوت غير متاح
  }
}

function noise(d: number, v = 0.12) {
  const a = ready()
  if (!a) return
  try {
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
    const src = a.createBufferSource()
    const f = a.createBiquadFilter()
    const g = a.createGain()
    f.type = 'highpass'
    f.frequency.value = 1800
    g.gain.value = v
    src.buffer = buf
    src.connect(f).connect(g).connect(a.destination)
    src.start()
  } catch {
    // الصوت غير متاح
  }
}

export function vibrate(pattern: number | number[]) {
  if (!on) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // غير مدعوم
  }
}

export const sfx = {
  click: () => tone(520, 0.03, 'sine', 0.025),
  printer: () => [0, 0.12, 0.24, 0.36, 0.48].forEach(t => tone(90 + Math.random() * 30, 0.09, 'square', 0.03, t)),
  tear: () => noise(0.2, 0.05),
  /** الورق يصعد سطرًا: صوت هادئ */
  feed: () => tone(220, 0.05, 'triangle', 0.02),
  knock: () => { tone(110, 0.09, 'triangle', 0.35); tone(100, 0.09, 'triangle', 0.35, 0.18) },
  creak: () => tone(140, 0.7, 'sawtooth', 0.025, 0, 90),
  good: () => { tone(660); tone(990, 0.14, 'square', 0.05, 0.09) },
  bad: () => tone(150, 0.25, 'sawtooth'),
  door: () => [0, 0.2, 0.4, 0.6].forEach(a => tone(70 + a * 40, 0.3, 'sawtooth', 0.03, a)),
  /** خطوة خافتة: نفَس قصير بلا نغمة */
  step: () => noise(0.04, 0.007),
  /** غرض يسقط في صينية التفتيش: طقة خفيفة */
  drop: () => { tone(820 + Math.random() * 240, 0.05, 'triangle', 0.025); noise(0.03, 0.012) },
  /** رنين الجوال: مرة واحدة خفيفة (لا يتكرر) */
  ring: () => [0, 0.16].forEach((t, i) => tone(i ? 1180 : 880, 0.12, 'sine', 0.02, t)),
}
