// الغرفة ثلاثية الأبعاد (react-three-fiber)، بأبعاد جدول الغرف في DESIGN.md.
// ليل، كشاف يتبع الإصبع، نقاط مضيئة على ما يُفتح، دوائر أرضية للتنقل، ومصعد، وسحب للالتفات.
// تُحمَّل lazy من الغرفة فقط؛ المذاكرة وغرفة التحقيق لا تحمّلها أبدًا.
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as THREE from 'three'
import { Mizlaj } from '../Characters'

export interface Hotspot {
  id: string
  kind: 'object' | 'tent' | 'door' | 'reader' | 'mizlaj' | 'lift'
  label: string
  seen?: boolean
}

export interface Scene3DProps {
  /** العرض والعمق بالمتر */
  size: [number, number]
  /** الحرف L: ربع الغرفة الأمامي الأيسر مسدود */
  lShape: boolean
  zone: string
  hotspots: Hotspot[]
  doorOpen: boolean
  covering: boolean
  mizlajAwake: boolean
  lit: boolean
  onPick: (h: Hotspot) => void
  /** سرعة الرسم أثناء الحركة (إطار في الثانية) */
  onFps?: (fps: number) => void
}

const H = 3.2
const NIGHT = '#0b1011'

/** صورة الشخصية من مكوّنها نفسه (SVG) */
function useSvgTexture(el: ReactElement, w: number, h: number) {
  return useMemo(() => {
    const markup = renderToStaticMarkup(el).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `)
    const tex = new THREE.TextureLoader().load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [el.props.awake, w, h]) // eslint-disable-line react-hooks/exhaustive-deps
}

interface Spot {
  at: [number, number, number]
  seen?: boolean
  onPick: () => void
}

const GOLD = new THREE.Color('#F2C94C')
const GREEN = new THREE.Color('#6CC296')

/**
 * النقاط المضيئة كلها في رسمة واحدة (InstancedMesh): على الجوال كل رسمة منفصلة تكلّف المعالج.
 * مناطق اللمس كرات أكبر غير مرسومة.
 */
function Glows({ spots }: { spots: Spot[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const m = useMemo(() => new THREE.Matrix4(), [])
  const invalidate = useThree(st => st.invalidate)
  // ثابتة: لا عمل في كل إطار (الرسم عند الحاجة فقط)
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    spots.forEach((sp, i) => {
      mesh.setMatrixAt(i, m.makeTranslation(sp.at[0], sp.at[1], sp.at[2]))
      mesh.setColorAt(i, sp.seen ? GREEN : GOLD)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    invalidate()
  }, [spots, m, invalidate])
  const click = (sp: Spot) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    // السحب للالتفات لا يُحسب نقرة
    if (e.delta > 8) return
    sp.onPick()
  }
  return (
    <>
      <instancedMesh key={spots.length} ref={ref} args={[undefined, undefined, spots.length]}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshBasicMaterial />
      </instancedMesh>
      {spots.map((sp, i) => (
        <mesh key={i} position={sp.at} visible={false} onClick={click(sp)}>
          <sphereGeometry args={[0.38, 8, 6]} />
        </mesh>
      ))}
    </>
  )
}

/** أرقام الأدلة على الأرض: رسمة واحدة */
function Tents({ at, seen }: { at: [number, number, number][]; seen: boolean[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const r = new THREE.Matrix4().makeRotationY(Math.PI / 4)
    at.forEach((p, i) => {
      mesh.setMatrixAt(i, m.copy(r).setPosition(p[0], 0.16, p[2]))
      mesh.setColorAt(i, seen[i] ? GREEN : GOLD)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [at, seen])
  return (
    <instancedMesh key={at.length} ref={ref} args={[undefined, undefined, at.length]}>
      <coneGeometry args={[0.16, 0.32, 4]} />
      <meshLambertMaterial />
    </instancedMesh>
  )
}

/** الكاميرا: تتحرك نحو الدائرة المختارة، وتلتفت بالسحب، والكشاف يتبع الإصبع */
function Rig({ pos, yaw, pitch, lit }: { pos: THREE.Vector3; yaw: number; pitch: number; lit: boolean }) {
  const { camera, pointer, gl, invalidate } = useThree()
  // الكشاف يتبع الإصبع: كل حركة ترسم إطارًا
  useEffect(() => {
    const el = gl.domElement
    const on = () => invalidate()
    el.addEventListener('pointermove', on)
    el.addEventListener('pointerdown', on)
    return () => { el.removeEventListener('pointermove', on); el.removeEventListener('pointerdown', on) }
  }, [gl, invalidate])
  useEffect(() => invalidate(), [pos, yaw, pitch, lit, invalidate])
  // لقياس الأداء (scripts/perf/fps.ts): رسم مستمر كأن السحب لا يتوقف
  useEffect(() => {
    ;(window as unknown as { __r3fInvalidate?: () => void }).__r3fInvalidate = invalidate
  }, [invalidate])
  const spot = useRef<THREE.SpotLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  const ray = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    camera.position.lerp(pos, 0.08)
    // ما زالت تتحرك نحو الدائرة: إطار آخر
    if (camera.position.distanceToSquared(pos) > 1e-4) invalidate()
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    if (spot.current) {
      spot.current.position.copy(camera.position)
      ray.set(pointer.x, pointer.y, 0.5).unproject(camera).sub(camera.position).normalize()
      target.position.copy(camera.position).addScaledVector(ray, 6)
      target.updateMatrixWorld()
    }
  })
  return (
    <>
      <ambientLight intensity={lit ? 1.1 : 0.16} />
      <spotLight ref={spot} target={target} angle={0.42} penumbra={0.6} intensity={lit ? 0 : 26} distance={18} decay={1.4} color="#ffe9a8" />
      <primitive object={target} />
    </>
  )
}

/**
 * سرعة الرسم أثناء الحركة: الزمن بين إطارات متتالية فقط (السكون لا يُحسب).
 * يبلّغ بعد 40 إطارًا متتاليًا، وwindow.__r3fFrames لقياس الأداء.
 */
function Fps({ onFps }: { onFps?: (f: number) => void }) {
  const acc = useRef({ frames: 0, t: 0 })
  useFrame((_, dt) => {
    const w = window as unknown as { __r3fFrames?: number }
    w.__r3fFrames = (w.__r3fFrames ?? 0) + 1
    if (dt > 0.25) return
    const a = acc.current
    a.frames++
    a.t += dt
    if (a.frames >= 40) {
      onFps?.(a.frames / a.t)
      a.frames = 0
      a.t = 0
    }
  })
  return null
}

export default function Scene3D(p: Scene3DProps) {
  const [w, d] = p.size
  const back = -d / 2
  const objects = p.hotspots.filter(h => h.kind === 'object')
  const tents = p.hotspots.filter(h => h.kind === 'tent')
  const find = (k: Hotspot['kind']) => p.hotspots.find(h => h.kind === k)

  // مواضع ثابتة: الأغراض يسار الجدار الخلفي، والباب والقارئ يمينه، والأدلة على الأرض
  const doorX = Math.min(w / 2 - 0.9, w * 0.22)
  const readerX = doorX - 1.15
  const objX = (i: number) => -w / 2 + 0.9 + i * Math.min(1.3, (w * 0.4) / Math.max(objects.length, 1))
  const cols = Math.max(3, Math.min(6, Math.floor(w / 1.2)))
  const tentAt = (i: number): [number, number, number] => {
    const c = i % cols
    const r = Math.floor(i / cols)
    const x = -w / 2 + ((c + 0.5) * w) / cols
    const z = back + 1.4 + r * Math.min(1.1, (d - 2.6) / Math.max(1, Math.ceil(tents.length / cols)))
    return [x, 0.32, z]
  }
  const circles = useMemo<[number, number][]>(() => {
    const zf = d / 2 - 0.8
    const pts: [number, number][] = [[w * 0.18, zf], [-w * 0.25, zf]]
    if (d > 6) pts.push([0, 0])
    return p.lShape ? pts.filter(([x, z]) => !(x < 0 && z > 0)).concat([[w * 0.2, 0]]) : pts
  }, [w, d, p.lShape])

  const [at, setAt] = useState(0)
  const camPos = useMemo(() => new THREE.Vector3(circles[at][0], 1.6, circles[at][1]), [circles, at])
  const [yaw, setYaw] = useState(0)
  const [pitch, setPitch] = useState(-0.05)
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)
  const mizTex = useSvgTexture(<Mizlaj awake={p.mizlajAwake} />, 420, 425)

  useEffect(() => () => mizTex.dispose(), [mizTex])

  const mizX = p.covering ? readerX : readerX - 1.2
  const lift = find('lift')
  const door = find('door')
  const reader = find('reader')
  const miz = find('mizlaj')
  const liftZ = Math.min(d / 2 - 1.2, 1)
  const tentPos = tents.map((_, i) => tentAt(i))

  // مواضع النقاط المضيئة في الغرفة
  const spots: Spot[] = [
    ...objects.map((o, i) => ({ at: [objX(i), 1.6, back + 0.2] as [number, number, number], seen: o.seen, onPick: () => p.onPick(o) })),
    ...tents.map((t, i) => ({ at: [tentPos[i][0], 0.44, tentPos[i][2]] as [number, number, number], seen: t.seen, onPick: () => p.onPick(t) })),
    ...(door ? [{ at: [doorX, 1.2, back + 0.26] as [number, number, number], seen: p.doorOpen, onPick: () => p.onPick(door) }] : []),
    ...(reader && !p.covering ? [{ at: [readerX, 1.1, back + 0.23] as [number, number, number], onPick: () => p.onPick(reader) }] : []),
    ...(miz ? [{ at: [mizX, 0.95, back + 0.75] as [number, number, number], onPick: () => p.onPick(miz) }] : []),
    ...(lift ? [{ at: [-w / 2 + 0.21, 1.3, liftZ] as [number, number, number], onPick: () => p.onPick(lift) }] : []),
  ]

  return (
    <div
      className="scene3d"
      onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY, yaw, pitch } }}
      onPointerMove={e => {
        const g = drag.current
        if (!g || !(e.buttons || e.pointerType === 'touch')) return
        setYaw(g.yaw + (e.clientX - g.x) * 0.006)
        setPitch(Math.max(-0.5, Math.min(0.35, g.pitch + (e.clientY - g.y) * 0.004)))
      }}
      onPointerUp={() => { drag.current = null }}
      onPointerCancel={() => { drag.current = null }}
    >
      <Canvas
        dpr={[1, 1.5]}
        frameloop="demand"
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        camera={{ fov: 72, near: 0.1, far: 40, position: [circles[0][0], 1.6, circles[0][1]] }}
        onCreated={({ gl }) => gl.setClearColor(NIGHT)}
      >
        <fog attach="fog" args={[NIGHT, 6, 22]} />
        <Rig pos={camPos} yaw={yaw} pitch={pitch} lit={p.lit} />
        <Fps onFps={p.onFps} />

        {/* الأرض والجدران */}
        <mesh rotation-x={-Math.PI / 2}>
          <planeGeometry args={[w, d]} />
          <meshLambertMaterial color="#1b2326" />
        </mesh>
        <mesh position={[0, H / 2, back]}>
          <boxGeometry args={[w, H, 0.1]} />
          <meshLambertMaterial color="#2a363b" />
        </mesh>
        <mesh position={[-w / 2, H / 2, 0]}>
          <boxGeometry args={[0.1, H, d]} />
          <meshLambertMaterial color="#232e32" />
        </mesh>
        <mesh position={[w / 2, H / 2, 0]}>
          <boxGeometry args={[0.1, H, d]} />
          <meshLambertMaterial color="#232e32" />
        </mesh>
        {/* شريط المنطقة */}
        <mesh position={[0, H - 0.05, back + 0.06]}>
          <boxGeometry args={[w, 0.1, 0.02]} />
          <meshBasicMaterial color={p.zone} />
        </mesh>
        {p.lShape && (
          <mesh position={[-w / 4, H / 2, d / 4]}>
            <boxGeometry args={[w / 2, H, d / 2]} />
            <meshLambertMaterial color="#1f292d" />
          </mesh>
        )}

        {/* الأغراض: لوح لكل غرض على الجدار الخلفي */}
        {objects.map((o, i) => (
          <group key={o.id} position={[objX(i), 1.6, back + 0.08]}>
            <mesh>
              <boxGeometry args={[1, 0.8, 0.06]} />
              <meshLambertMaterial color={o.seen ? '#4f6b5a' : '#8a6a44'} />
            </mesh>
          </group>
        ))}

        {/* الباب ولمبته والقارئ */}
        <group position={[doorX, 0, back + 0.06]}>
          <mesh position={[p.doorOpen ? -0.45 : 0, 1.1, p.doorOpen ? 0.45 : 0]} rotation-y={p.doorOpen ? 1.1 : 0}>
            <boxGeometry args={[1, 2.2, 0.08]} />
            <meshLambertMaterial color="#5c6a70" />
          </mesh>
          {p.doorOpen && (
            <mesh position={[0, 1.1, -0.02]}>
              <planeGeometry args={[1, 2.2]} />
              <meshBasicMaterial color="#3a5f93" />
            </mesh>
          )}
          <mesh position={[0, 2.38, 0.05]}>
            <boxGeometry args={[0.3, 0.1, 0.06]} />
            <meshBasicMaterial color={p.doorOpen ? '#6CC296' : '#F07467'} />
          </mesh>
        </group>
        <group position={[readerX, 1.2, back + 0.08]}>
          <mesh>
            <boxGeometry args={[0.32, 0.5, 0.06]} />
            <meshLambertMaterial color="#1d2629" />
          </mesh>
          <mesh position={[0, 0.12, 0.04]}>
            <planeGeometry args={[0.24, 0.1]} />
            <meshBasicMaterial color={p.doorOpen ? '#6CC296' : '#F07467'} />
          </mesh>
        </group>

        {/* مِزلاج: صورته من رسمه نفسه */}
        {miz && (
          <group position={[mizX, 0.75, back + 0.45]}>
            <sprite scale={[1.5, 1.52, 1]}>
              <spriteMaterial map={mizTex} transparent />
            </sprite>
          </group>
        )}

        {/* أرقام الأدلة على الأرض، والنقاط المضيئة: رسمتان فقط */}
        <Tents at={tentPos} seen={tents.map(t => !!t.seen)} />
        <Glows spots={spots} />

        {/* المصعد على الجدار الأيسر */}
        {lift && (
          <group position={[-w / 2 + 0.06, 0, liftZ]} rotation-y={Math.PI / 2}>
            <mesh position={[0, 1.15, 0]}>
              <boxGeometry args={[1.2, 2.3, 0.06]} />
              <meshLambertMaterial color="#8e9ca1" />
            </mesh>
          </group>
        )}

        {/* دوائر الأرض للتنقل */}
        {circles.map(([x, z], i) => (
          <mesh
            key={i}
            position={[x, 0.01, z]}
            rotation-x={-Math.PI / 2}
            onClick={e => { e.stopPropagation(); if (e.delta <= 8) setAt(i) }}
          >
            <ringGeometry args={[0.32, 0.42, 24]} />
            <meshBasicMaterial color={i === at ? '#6CC296' : '#7FA9DE'} transparent opacity={0.85} />
          </mesh>
        ))}
      </Canvas>
    </div>
  )
}
