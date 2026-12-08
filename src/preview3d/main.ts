// معاينة رَصين بأسلوب §12 خارج الموقع (البيئة نفسها في src/rasin3d/rasin.ts).
// بلا shot: مشي من البوابة إلى الاستقبال. اللقطات الثابتة: /preview3d.html?shot=gate | reception
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { C, F } from '../rasin3d/look'
import { buildRasin, site } from '../rasin3d/rasin'

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.setSize(innerWidth, innerHeight)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.15
document.body.appendChild(renderer.domElement)
const scene = new THREE.Scene()

// الكشاف: مخروط أصفر ناعم يتبع النظر
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.05, 900)
const torch = new THREE.SpotLight('#FFE3A0', 30, 24, 0.4, 0.9, 1.2)
camera.add(torch)
torch.position.set(0, -0.15, 0)
torch.target.position.set(0, -0.3, -1)
camera.add(torch.target)
scene.add(camera)

type Shot = { pos: THREE.Vector3; at: THREE.Vector3; fov: number }
const SHOTS: Record<string, Shot> = {
  gate: { pos: site(3, -31.4, 1.65), at: site(3, -14, 5.6), fov: 68 },
  // لقطة شاشة البدء: أبعد قليلًا لتبقى سماء بين العنوان والمبنى، والقمر فيها
  intro: { pos: site(3, -36, 1.65), at: site(3, -14, 8.2), fov: 68 },
  reception: { pos: site(3.35, -2.75, F + 1.65), at: site(6.2, -2.75, F + 1.1), fov: 66 },
}
const shotName = new URLSearchParams(location.search).get('shot')
const shot = SHOTS[shotName ?? 'gate'] ?? SHOTS.gate
camera.position.copy(shot.pos)
camera.fov = shot.fov
camera.updateProjectionMatrix()
scene.fog = new THREE.FogExp2(C.n2, 0.009)

// الداخل والخارج: الكشاف والضباب يتبدلان بلطف (الواجهة الجنوبية عند z=44 والبوابة الحجرية 46.2)
function ambience() {
  const inside = 1 - THREE.MathUtils.smoothstep(camera.position.z, 43.5, 46.5)
  torch.intensity = THREE.MathUtils.lerp(30, 8, inside)
  ;(scene.fog as THREE.FogExp2).density = THREE.MathUtils.lerp(0.009, 0.02, inside)
}

// ───────── النظر: سحب الإصبع أو الفأرة، والجيروسكوب على الجوال ─────────
const dir = shot.at.clone().sub(shot.pos).normalize()
const look = { yaw: Math.atan2(-dir.x, -dir.z), pitch: Math.asin(dir.y), gYaw: 0, gPitch: 0, uYaw: 0 }
const LIM = THREE.MathUtils.degToRad(75)
let drag: { x: number; y: number; moved: number } | null = null
const el = renderer.domElement
el.addEventListener('pointerdown', e => {
  drag = { x: e.clientX, y: e.clientY, moved: 0 }
  el.setPointerCapture(e.pointerId)
  enableGyro()
})
el.addEventListener('pointermove', e => {
  if (!drag) return
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y
  look.uYaw += dx * 0.005
  look.pitch = THREE.MathUtils.clamp(look.pitch + dy * 0.005, -LIM, LIM)
  drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) }
})
el.addEventListener('pointerup', () => {
  if (drag && drag.moved < 8) tap()
  drag = null
})
let gyroBase: { a: number; b: number } | null = null
let gyroOn = false
function enableGyro() {
  if (gyroOn) return
  gyroOn = true
  const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
  const start = () => addEventListener('deviceorientation', e => {
    if (e.alpha == null || e.beta == null) return
    gyroBase ??= { a: e.alpha, b: e.beta }
    look.gYaw = THREE.MathUtils.degToRad(e.alpha - gyroBase.a)
    look.gPitch = THREE.MathUtils.degToRad(e.beta - gyroBase.b)
  })
  // iOS يطلب الإذن داخل نقرة؛ من ترفض يبقى لها السحب
  if (D.requestPermission) D.requestPermission().then(r => { if (r === 'granted') start() }).catch(() => {})
  else start()
}

// ───────── المشي: من البوابة إلى الاستقبال على مسار الزائر ─────────
const PATH = [[3, -31.4], [3, -16.8], [3, -12.0], [3, -10.3], [2.2, -8.7], [2.2, -7.3], [3, -5.6], [3, -3.6], [3.35, -2.75]]
  .map(([x, y]) => new THREE.Vector2(x, y))
const lens = PATH.slice(1).map((p, i) => p.distanceTo(PATH[i]))
const total = lens.reduce((a, b) => a + b, 0)
const SPEED = 1.25 // م/ث، مشي هادئ
const walk = { on: false, s: 0, done: false }
const hint = document.createElement('div')
hint.style.cssText = 'position:fixed;top:max(14px,env(safe-area-inset-top));left:0;right:0;text-align:center;font:14px system-ui,sans-serif;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.9);pointer-events:none;transition:opacity .6s'
document.body.appendChild(hint)
function say(t: string) { hint.textContent = t; hint.style.opacity = t ? '1' : '0' }
if (!shotName) say('المسي الشاشة لتمشي، واسحبي أو حرّكي جوالك لتنظري حولك')
function tap() {
  if (shotName) return
  if (walk.done) { walk.s = 0; walk.done = false; look.uYaw = 0 }
  walk.on = !walk.on
  say(walk.on ? '' : 'متوقفة. المسي لتكملي')
}
function along(s: number): { p: THREE.Vector2; heading: number } {
  let i = 0
  while (i < lens.length - 1 && s > lens[i]) { s -= lens[i]; i++ }
  const a = PATH[i], b = PATH[i + 1]
  const p = a.clone().lerp(b, Math.min(1, s / lens[i]))
  return { p, heading: Math.atan2(-(b.x - a.x), b.y - a.y) } // yaw في three: النظر نحو b
}
let heading = look.yaw
function stepWalk(dt: number) {
  if (walk.on && !walk.done) {
    walk.s = Math.min(total, walk.s + SPEED * dt)
    if (walk.s >= total) { walk.done = true; walk.on = false; say('وصلتِ إلى الاستقبال. المسي للإعادة') }
  }
  const { p, heading: h } = along(walk.s)
  // في آخر المسار تلتفت نحو المكتب (شرقًا)
  const target = walk.done || walk.s > total - 0.05 ? -Math.PI / 2 : h
  let d = target - heading
  d = Math.atan2(Math.sin(d), Math.cos(d))
  heading += d * Math.min(1, dt * 2.5)
  const floor = THREE.MathUtils.smoothstep(p.y, -16.3, -16.0) * F // صعود عتبة المدخل
  camera.position.copy(site(p.x, p.y, floor + 1.65 + Math.sin(walk.s * 5.2) * (walk.on ? 0.012 : 0)))
  look.yaw = heading
}

const composer = new EffectComposer(renderer)
composer.addPass(new RenderPass(scene, camera))
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.38, 0.45, 0.9))
composer.addPass(new OutputPass())

buildRasin(scene, renderer, { intro: shotName === 'intro' }).then(() => {
  ;(window as unknown as { __ready: boolean }).__ready = true
})

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  composer.setSize(innerWidth, innerHeight)
})
const clock = new THREE.Clock()
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1)
  if (!shotName) stepWalk(dt)
  ambience()
  camera.rotation.set(look.pitch + look.gPitch, look.yaw + look.uYaw + look.gYaw, 0, 'YXZ')
  composer.render()
})
