import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { useStore } from '../state/store'
import { DOOR } from './layout'
import { stoneTex, cobbleTex, woodTex, titleTex, leafTex, rng, tiled } from './textures'
import { mat } from './materials'
import { InstancedBoxes, type BoxItem } from './Instanced'
import { normaliseUVs } from './shaders'
import { getNight, lerp } from './daynight'
import { TITLE_FONT, TITLE_FONTS } from './style'

/**
 * The entrance: a palace facade with a huge carved door, slightly ajar, ivy pouring over the arch,
 * UNRELIABLE NARRATORS in crooked gold above it, lanterns and fireflies.
 */

const R = DOOR.halfWidth
const SPRING = DOOR.springY

function archShape(cx: number, y0: number, hw: number, spring: number) {
  const s = new THREE.Shape()
  s.moveTo(cx - hw, y0)
  s.lineTo(cx + hw, y0)
  s.lineTo(cx + hw, spring)
  s.absarc(cx, spring, hw, 0, Math.PI, false)
  s.lineTo(cx - hw, y0)
  return s
}

function archPath(cx: number, y0: number, hw: number, spring: number) {
  const p = new THREE.Path()
  p.moveTo(cx - hw, y0)
  p.lineTo(cx + hw, y0)
  p.lineTo(cx + hw, spring)
  p.absarc(cx, spring, hw, 0, Math.PI, false)
  p.lineTo(cx - hw, y0)
  return p
}

/** How far the door has swung open, 0..1, eased. */
export function doorProgress() {
  const s = useStore.getState()
  if (s.phase === 'library') return 1
  if (s.phase === 'exterior') {
    if (!s.leftAt) return 0
    // walking out: the doors stay open while the camera passes, then swing shut behind you
    const t = THREE.MathUtils.clamp((performance.now() - s.leftAt - 1300) / 2400, 0, 1)
    return 1 - t * t * (3 - 2 * t)
  }
  const t = Math.min(1, (performance.now() - s.enterStartedAt) / 2800)
  return t * t * (3 - 2 * t)
}

/**
 * 1 outside, fading to 0 as the camera passes through the door. Outdoor lights are dimmed rather
 * than removed: changing the number of lights makes every material recompile, which stutters.
 */
export function exteriorLight() {
  const s = useStore.getState()
  if (s.phase === 'exterior') return s.leftAt ? THREE.MathUtils.smoothstep(performance.now() - s.leftAt, 200, 1400) : 1
  if (s.phase === 'library') return 0
  const u = (performance.now() - s.enterStartedAt - 500) / 6200
  return 1 - THREE.MathUtils.smoothstep(u, 0.45, 0.8)
}

export function Exterior() {
  const stone = useMemo(() => {
    const s = stoneTex()
    return new THREE.MeshStandardMaterial({
      map: tiled(s.map, 0.25, 0.25),
      bumpMap: tiled(s.bump, 0.25, 0.25),
      bumpScale: 1.6,
      roughness: 0.93,
      color: '#cbc1b0',
    })
  }, [])
  const dressed = useMemo(() => {
    const s = stoneTex()
    return new THREE.MeshStandardMaterial({ map: tiled(s.map, 0.35, 0.35), roughness: 0.85, color: '#e2d8c6' })
  }, [])

  return (
    <group>
      <ExteriorLights />
      <Ground />
      <Facade stone={stone} />
      <Steps material={dressed} />
      <ArchTrim material={dressed} />
      <Column x={-3.2} material={dressed} />
      <Column x={3.2} material={dressed} />
      <TitlePlaque material={dressed} />
      <FacadeWindows material={dressed} />
      <Tower x={-13.6} />
      <Tower x={13.6} />
      <Battlements material={stone} />
      <Lantern x={-5.4} />
      <Lantern x={5.4} />
      <Door />
      <Ivy />
      <Fireflies />
    </group>
  )
}

const SKY = { day: new THREE.Color('#c6dbf0'), night: new THREE.Color('#2b3766') }
const GROUND = { day: new THREE.Color('#7a6a50'), night: new THREE.Color('#1a120b') }
const SUN = { day: new THREE.Color('#ffe0b2'), night: new THREE.Color('#9fb2e2') }

/** Fireflies come out at night. */
function Fireflies() {
  const g = useRef<THREE.Group>(null!)
  useFrame(() => {
    g.current.visible = getNight() > 0.4
  })
  return (
    <group ref={g}>
      <Sparkles position={[0, 2.4, 10.8]} scale={[11, 4.5, 5]} count={46} size={5} speed={0.35} color="#ffe48a" opacity={0.95} noise={1.2} />
      <Sparkles position={[0, 4.5, 15]} scale={[30, 10, 12]} count={36} size={4} speed={0.25} color="#f6e27a" opacity={0.8} />
    </group>
  )
}

function ExteriorLights() {
  const hemi = useRef<THREE.HemisphereLight>(null!)
  const moon = useRef<THREE.DirectionalLight>(null!)
  const fill = useRef<THREE.PointLight>(null!)
  useFrame(() => {
    const k = exteriorLight()
    const n = getNight()
    hemi.current.intensity = lerp(1.65, 0.6, n) * k
    hemi.current.color.lerpColors(SKY.day, SKY.night, n)
    hemi.current.groundColor.lerpColors(GROUND.day, GROUND.night, n)
    moon.current.intensity = lerp(3.3, 1.1, n) * k
    moon.current.color.lerpColors(SUN.day, SUN.night, n)
    fill.current.intensity = lerp(12, 22, n) * k
    // windows, the oculus and lantern glass glow at night, and sit quietly by day
    mat.glassWarm().emissiveIntensity = lerp(0.35, 1.5, n)
  })
  return (
    <>
      <hemisphereLight ref={hemi} args={['#2b3766', '#1a120b', 0.6]} />
      <directionalLight ref={moon} position={[10, 22, 28]} intensity={1.1} color="#9fb2e2" />
      {/* warm fill so the carving on the door reads */}
      <pointLight ref={fill} position={[0.6, 4.4, 11]} color="#ffb46a" intensity={22} distance={11} decay={2} />
    </>
  )
}

function Ground() {
  const m = useMemo(() => {
    const c = cobbleTex()
    return new THREE.MeshStandardMaterial({
      map: tiled(c.map, 40, 20),
      bumpMap: tiled(c.bump, 40, 20),
      bumpScale: 1.5,
      roughness: 0.82,
      color: '#b9ab98',
    })
  }, [])
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.36, 38]} receiveShadow material={m}>
      <planeGeometry args={[120, 60]} />
    </mesh>
  )
}

function Facade({ stone }: { stone: THREE.Material }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-17, -0.36)
    s.lineTo(17, -0.36)
    s.lineTo(17, 16)
    s.lineTo(-17, 16)
    s.lineTo(-17, -0.36)
    s.holes.push(archPath(0, 0, R, SPRING))
    for (const x of [-8.4, 8.4]) {
      s.holes.push(archPath(x, 1.4, 0.85, 4.8))
      s.holes.push(archPath(x, 8.7, 0.7, 10.6))
    }
    return new THREE.ExtrudeGeometry(s, { depth: DOOR.wallZ1 - DOOR.wallZ0, bevelEnabled: false, curveSegments: 28 })
  }, [])
  return <mesh geometry={geo} material={stone} position={[0, 0, DOOR.wallZ0]} castShadow />
}

function Steps({ material }: { material: THREE.Material }) {
  return (
    <>
      <mesh position={[0, -0.27, 8.6]} material={material} receiveShadow>
        <boxGeometry args={[7.2, 0.18, 1.2]} />
      </mesh>
      <mesh position={[0, -0.09, 8.28]} material={material} receiveShadow>
        <boxGeometry args={[6.0, 0.18, 0.56]} />
      </mesh>
    </>
  )
}

/** Voussoirs (wedge stones) around the door arch, a keystone, and a moulded archivolt. */
function ArchTrim({ material }: { material: THREE.Material }) {
  const geos = useMemo(() => {
    const n = 13
    const out: THREE.ExtrudeGeometry[] = []
    for (let k = 0; k < n; k++) {
      const a0 = (Math.PI * k) / n + 0.012
      const a1 = (Math.PI * (k + 1)) / n - 0.012
      const outer = k === 6 ? 3.08 : 2.78
      const s = new THREE.Shape()
      s.moveTo(Math.cos(a0) * R, SPRING + Math.sin(a0) * R)
      s.absarc(0, SPRING, outer, a0, a1, false)
      s.lineTo(Math.cos(a1) * R, SPRING + Math.sin(a1) * R)
      s.absarc(0, SPRING, R, a1, a0, true)
      out.push(new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 6 }))
    }
    return out
  }, [])
  return (
    <group position={[0, 0, 8.0]}>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} material={material} castShadow />
      ))}
      <mesh position={[0, SPRING, 0.27]} material={material}>
        <torusGeometry args={[2.93, 0.075, 8, 64, Math.PI]} />
      </mesh>
      {/* carved crest on the keystone */}
      <mesh position={[0, SPRING + 2.6, 0.3]} rotation-x={Math.PI / 2} material={mat.gold()}>
        <cylinderGeometry args={[0.16, 0.16, 0.05, 24]} />
      </mesh>
    </group>
  )
}

function Column({ x, material }: { x: number; material: THREE.Material }) {
  return (
    <group position={[x, 0, 8.36]}>
      <mesh position={[0, -0.08, 0]} material={material} castShadow>
        <boxGeometry args={[0.95, 0.56, 0.95]} />
      </mesh>
      <mesh position={[0, 0.3, 0]} material={material}>
        <cylinderGeometry args={[0.38, 0.44, 0.22, 28]} />
      </mesh>
      <mesh position={[0, 0.46, 0]} material={material}>
        <torusGeometry args={[0.33, 0.06, 8, 28]} />
      </mesh>
      <mesh position={[0, 2.5, 0]} material={material} castShadow>
        <cylinderGeometry args={[0.27, 0.31, 4.0, 28]} />
      </mesh>
      <mesh position={[0, 4.58, 0]} material={material}>
        <cylinderGeometry args={[0.44, 0.29, 0.32, 28]} />
      </mesh>
      <mesh position={[0, 4.8, 0]} material={material}>
        <boxGeometry args={[0.98, 0.16, 0.98]} />
      </mesh>
    </group>
  )
}

function TitlePlaque({ material }: { material: THREE.Material }) {
  const titleMat = useMemo(() => {
    const t = titleTex(TITLE_FONTS[TITLE_FONT])
    return new THREE.MeshStandardMaterial({
      map: t,
      emissiveMap: t,
      emissive: '#fff0d4',
      emissiveIntensity: 0.25,
      transparent: true,
      depthWrite: false,
      metalness: 0.35,
      roughness: 0.42,
    })
  }, [])
  useFrame(() => {
    titleMat.emissiveIntensity = lerp(0.32, 0.3, getNight())
  })
  const dentils = useMemo<BoxItem[]>(() => {
    const out: BoxItem[] = []
    for (let x = -4.6; x <= 4.6; x += 0.26) out.push({ p: [x, 9.6, 8.36], s: [0.12, 0.1, 0.12] })
    return out
  }, [])
  const pediment = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-4.9, 0)
    s.lineTo(4.9, 0)
    s.lineTo(0, 1.9)
    s.lineTo(-4.9, 0)
    return new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: false })
  }, [])
  return (
    <group>
      <mesh position={[0, 8.8, 8.15]} material={material} castShadow>
        <boxGeometry args={[8.9, 1.7, 0.3]} />
      </mesh>
      <mesh position={[0, 8.8, 8.315]} material={titleMat}>
        <planeGeometry args={[8.0, 2.344]} />
      </mesh>
      <mesh position={[0, 9.8, 8.25]} material={material}>
        <boxGeometry args={[9.7, 0.3, 0.52]} />
      </mesh>
      <InstancedBoxes items={dentils} material={material} />
      <mesh geometry={pediment} position={[0, 9.95, 8.0]} material={material} castShadow />
      <mesh position={[0, 10.62, 8.33]} rotation-x={Math.PI / 2} material={mat.glassWarm()}>
        <cylinderGeometry args={[0.46, 0.46, 0.02, 32]} />
      </mesh>
      <mesh position={[0, 10.62, 8.34]} material={material}>
        <torusGeometry args={[0.5, 0.07, 8, 32]} />
      </mesh>
    </group>
  )
}

function FacadeWindows({ material }: { material: THREE.Material }) {
  const panes = useMemo(
    () => [
      { x: -8.4, y0: 1.4, hw: 0.85, spring: 4.8 },
      { x: 8.4, y0: 1.4, hw: 0.85, spring: 4.8 },
      { x: -8.4, y0: 8.7, hw: 0.7, spring: 10.6 },
      { x: 8.4, y0: 8.7, hw: 0.7, spring: 10.6 },
    ],
    [],
  )
  const geos = useMemo(
    () => panes.map((p) => normaliseUVs(new THREE.ShapeGeometry(archShape(p.x, p.y0, p.hw, p.spring), 24))),
    [panes],
  )
  const glow = useMemo(() => {
    // lamplight seen through old glass: brighter low down, dimmer at the top and edges
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 128
    const ctx = c.getContext('2d')!
    const g = ctx.createRadialGradient(32, 100, 4, 32, 90, 110)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.5, '#9a8a7a')
    g.addColorStop(1, '#2a2420')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 128)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return new THREE.MeshStandardMaterial({ color: '#1e130a', emissive: '#f0a24c', emissiveMap: t, emissiveIntensity: 1.15, roughness: 0.25 })
  }, [])
  useFrame(() => {
    glow.emissiveIntensity = lerp(0.2, 1.15, getNight())
  })
  const bars = useMemo<BoxItem[]>(() => {
    const out: BoxItem[] = []
    for (const p of panes) {
      const top = p.spring + p.hw
      out.push({ p: [p.x, (p.y0 + top) / 2, 7.56], s: [0.06, top - p.y0, 0.05] })
      for (let y = p.y0 + 0.7; y < p.spring; y += 0.8) out.push({ p: [p.x, y, 7.56], s: [p.hw * 2, 0.05, 0.05] })
      out.push({ p: [p.x, p.y0 - 0.08, 8.12], s: [p.hw * 2 + 0.5, 0.16, 0.3] })
    }
    return out
  }, [panes])
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} position={[0, 0, 7.52]} material={glow} />
      ))}
      <InstancedBoxes items={bars} material={mat.iron()} />
      {panes.map((p, i) => (
        <mesh key={i} position={[p.x, p.spring, 8.06]} material={material}>
          <torusGeometry args={[p.hw + 0.12, 0.08, 8, 32, Math.PI]} />
        </mesh>
      ))}
      <mesh position={[0, 12.6, 8.08]} material={material}>
        <boxGeometry args={[34, 0.24, 0.18]} />
      </mesh>
    </group>
  )
}

function Tower({ x }: { x: number }) {
  const m = useMemo(() => {
    const s = stoneTex()
    return new THREE.MeshStandardMaterial({ map: tiled(s.map, 3.8, 4.3), bumpMap: tiled(s.bump, 3.8, 4.3), bumpScale: 1.4, roughness: 0.93, color: '#c4baa9' })
  }, [])
  const roof = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1f2638', roughness: 0.6, metalness: 0.2 }), [])
  const win = useMemo(() => new THREE.ShapeGeometry(archShape(0, 0, 0.32, 0.6), 12), [])
  return (
    <group position={[x, -0.36, 9.6]}>
      <mesh position={[0, 8.6, 0]} material={m} castShadow>
        <cylinderGeometry args={[2.4, 2.5, 17.2, 36]} />
      </mesh>
      <mesh position={[0, 17.1, 0]} material={m}>
        <cylinderGeometry args={[2.75, 2.45, 0.6, 36]} />
      </mesh>
      <mesh position={[0, 20.6, 0]} material={roof}>
        <coneGeometry args={[2.9, 6.6, 36]} />
      </mesh>
      {[4.6, 9.6, 13.8].map((y) => (
        <mesh key={y} geometry={win} position={[0, y, 2.43]} material={mat.glassWarm()} />
      ))}
    </group>
  )
}

function Battlements({ material }: { material: THREE.Material }) {
  const items = useMemo<BoxItem[]>(() => {
    const out: BoxItem[] = []
    for (let x = -16.5; x <= 16.5; x += 1.5) out.push({ p: [x, 16.45, 7.5], s: [0.8, 0.9, 1.0] })
    return out
  }, [])
  return <InstancedBoxes items={items} material={material} />
}

function Lantern({ x }: { x: number }) {
  const light = useRef<THREE.PointLight>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    light.current.intensity = (10 + Math.sin(t * 7 + x) * 0.9 + Math.sin(t * 13.3 + x * 2) * 0.6) * exteriorLight() * lerp(0.25, 1, getNight())
  })
  return (
    <group position={[x, 3.9, 8.0]}>
      <mesh position={[0, 0.25, 0.25]} material={mat.iron()}>
        <boxGeometry args={[0.06, 0.06, 0.5]} />
      </mesh>
      <group position={[0, 0, 0.52]}>
        <mesh position={[0, 0.3, 0]} rotation-y={Math.PI / 4} material={mat.iron()}>
          <coneGeometry args={[0.22, 0.2, 4]} />
        </mesh>
        <mesh material={mat.glassWarm()}>
          <boxGeometry args={[0.24, 0.38, 0.24]} />
        </mesh>
        {[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([a, b], i) => (
          <mesh key={i} position={[a * 0.125, 0, b * 0.125]} material={mat.iron()}>
            <boxGeometry args={[0.025, 0.4, 0.025]} />
          </mesh>
        ))}
        <mesh position={[0, -0.21, 0]} material={mat.iron()}>
          <boxGeometry args={[0.28, 0.04, 0.28]} />
        </mesh>
        <pointLight ref={light} position={[0, 0, 0.25]} color="#ffb060" intensity={10} distance={9} decay={2} />
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// The door

function Door() {
  const left = useRef<THREE.Group>(null!)
  const right = useRef<THREE.Group>(null!)
  const spot = useRef<THREE.SpotLight>(null!)
  const haze = useRef<THREE.MeshBasicMaterial>(null!)
  const hover = useRef(0)
  const hovering = useRef(false)
  const target = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(1.0, -0.36, 13)
    return o
  }, [])
  const archGeo = useMemo(() => new THREE.ShapeGeometry(archShape(0, 0, R, SPRING), 32), [])

  useFrame((_, dt) => {
    const p = doorProgress()
    const ajar = 0.22 + hover.current * 0.06
    left.current.rotation.y = p * 1.5
    right.current.rotation.y = -(ajar + p * (1.5 - ajar))
    const k = exteriorLight()
    const n = getNight()
    spot.current.intensity = (lerp(70, 170, n) + p * 320 + hover.current * 60) * k
    spot.current.shadow.autoUpdate = k > 0
    haze.current.opacity = lerp(0.16, 0.34, n) * (1 - p * 0.85) + hover.current * 0.12
    const want = hovering.current && useStore.getState().phase === 'exterior' ? 1 : 0
    hover.current += (want - hover.current) * Math.min(1, dt * 4)
  })

  const enter = () => useStore.getState().enter()

  return (
    <group>
      <DoorLeaf groupRef={left} mirror={false} />
      <DoorLeaf groupRef={right} mirror />
      {/* amber light inside, spilling out through the gap */}
      <mesh geometry={archGeo} position={[0, 0, 7.08]}>
        <meshBasicMaterial ref={haze} color="#ffad58" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <primitive object={target} />
      <spotLight
        ref={spot}
        position={[0.25, 4.0, 6.2]}
        target={target}
        angle={0.5}
        penumbra={0.65}
        distance={26}
        decay={2}
        color="#ffb565"
        intensity={170}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      {/* invisible tap target over the doorway */}
      <mesh
        geometry={archGeo}
        position={[0, 0, 8.06]}
        onClick={(e) => {
          e.stopPropagation()
          enter()
        }}
        onPointerOver={() => {
          hovering.current = true
          if (useStore.getState().phase === 'exterior') document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          hovering.current = false
          document.body.style.cursor = ''
        }}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

function DoorLeaf({ groupRef, mirror }: { groupRef: React.RefObject<THREE.Group>; mirror: boolean }) {
  const W = R - 0.012
  const built = useMemo(() => {
    const Ra = R - 0.02
    const topAtEdge = SPRING + Math.sqrt(Ra * Ra - (R - W) * (R - W))
    const s = new THREE.Shape()
    s.moveTo(0.02, 0)
    s.lineTo(W, 0)
    s.lineTo(W, topAtEdge)
    s.absarc(R, SPRING, Ra, Math.atan2(topAtEdge - SPRING, W - R), Math.PI, false)
    s.lineTo(0.02, 0)
    const leaf = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 24 })
    leaf.translate(0, 0, -0.08)

    const panels: BoxItem[] = []
    const iron: BoxItem[] = []
    const rects: [number, number, number, number][] = [
      [0.3, W - 0.3, 0.5, 2.1],
      [0.3, W - 0.3, 2.45, 4.35],
      [0.45, W - 0.32, 4.7, 5.9],
    ]
    const front = 0.08
    for (const [x0, x1, y0, y1] of rects) {
      const cx = (x0 + x1) / 2
      const cy = (y0 + y1) / 2
      const t = 0.075
      panels.push({ p: [cx, y1, front + 0.02], s: [x1 - x0 + t, t, 0.04] })
      panels.push({ p: [cx, y0, front + 0.02], s: [x1 - x0 + t, t, 0.04] })
      panels.push({ p: [x0, cy, front + 0.02], s: [t, y1 - y0, 0.04] })
      panels.push({ p: [x1, cy, front + 0.02], s: [t, y1 - y0, 0.04] })
      panels.push({ p: [cx, cy, front + 0.012], s: [x1 - x0 - 0.18, y1 - y0 - 0.18, 0.024] })
      panels.push({ p: [cx, cy, front + 0.03], s: [0.32, 0.32, 0.03], r: [0, 0, Math.PI / 4] })
    }
    // iron straps across the rails, with studs
    for (const y of [2.28, 4.53]) {
      iron.push({ p: [0.78, y, front + 0.012], s: [1.56, 0.09, 0.024] })
      for (let x = 0.12; x < 1.56; x += 0.17) iron.push({ p: [x, y, front + 0.03], s: [0.05, 0.05, 0.03], r: [0, 0, Math.PI / 4] })
    }
    for (let y = 0.35; y < 6.4; y += 0.36) iron.push({ p: [0.13, y, front + 0.02], s: [0.045, 0.045, 0.03], r: [0, 0, Math.PI / 4] })
    // carved centre stile with beads, on the left leaf only
    if (!mirror) {
      // kept inside the leaf's edge so nothing pokes out into the lit gap
      panels.push({ p: [W - 0.09, 3.45, front + 0.03], s: [0.15, 6.8, 0.06] })
      for (let y = 0.25; y < 6.8; y += 0.24) panels.push({ p: [W - 0.09, y, front + 0.07], s: [0.07, 0.07, 0.04], r: [0, 0, Math.PI / 4] })
    }
    return { leaf, panels, iron }
  }, [W, mirror])

  const wood = useMemo(
    () => new THREE.MeshStandardMaterial({ map: tiled(woodTex('door'), 0.45, 0.15), roughness: 0.78, color: '#c9ae94' }),
    [],
  )
  const carved = useMemo(
    () => new THREE.MeshStandardMaterial({ map: tiled(woodTex('door'), 1, 1), roughness: 0.7, color: '#e6cdb2' }),
    [],
  )

  return (
    <group ref={groupRef} position={[mirror ? R : -R, 0, DOOR.z]}>
      <group scale={[mirror ? -1 : 1, 1, 1]}>
        <mesh geometry={built.leaf} material={wood} castShadow />
        <InstancedBoxes items={built.panels} material={carved} castShadow />
        <InstancedBoxes items={built.iron} material={mat.iron()} />
        <group position={[W - 0.6, 3.35, 0.1]}>
          <mesh scale={[1, 1, 0.5]} material={mat.brass()}>
            <sphereGeometry args={[0.1, 16, 12]} />
          </mesh>
          <mesh position={[0, -0.17, 0.03]} material={mat.brass()}>
            <torusGeometry args={[0.17, 0.024, 10, 32]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Ivy

interface Leaf {
  p: THREE.Vector3
  q: THREE.Quaternion
  s: number
  c: THREE.Color
}

function buildIvy(): Leaf[] {
  const r = rng(99)
  const out: Leaf[] = []
  const e = new THREE.Euler()
  const add = (x: number, y: number, z: number, size: number, hanging = true) => {
    const tip = r() < 0.12
    const c = new THREE.Color().setHSL(
      tip ? 0.21 + r() * 0.04 : 0.27 + r() * 0.08,
      tip ? 0.45 : 0.3 + r() * 0.22,
      tip ? 0.36 + r() * 0.08 : 0.13 + r() * 0.15,
    )
    e.set((r() - 0.5) * 1.0, (r() - 0.5) * 1.0, hanging ? Math.PI + (r() - 0.5) * 1.5 : r() * Math.PI * 2)
    out.push({ p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(e), s: size, c })
  }
  const strand = (x: number, y: number, z: number, len: number, drift = 0, size = 0.2) => {
    let px = x
    let py = y
    const step = 0.085
    const n = Math.max(2, Math.floor(len / step))
    const ph = r() * 6
    for (let i = 0; i < n; i++) {
      py -= step
      px += Math.sin(ph + i * 0.4) * 0.025 + drift * step
      const side = i % 2 ? 1 : -1
      const s = size * (0.65 + r() * 0.55) * (0.6 + 0.4 * Math.min(1, (n - i) / 5))
      add(px + side * s * 0.35, py, z + r() * 0.06, s)
    }
  }
  const bush = (bx: number, by: number, bz: number, rad: number) => {
    const m = new THREE.Matrix4()
    const zero = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)
    const n = Math.floor(rad * 420)
    for (let k = 0; k < n; k++) {
      const th = r() * Math.PI * 2
      const yy = 0.1 + r() * 0.9
      const rr = Math.sqrt(1 - yy * yy)
      const dir = new THREE.Vector3(Math.cos(th) * rr, yy, Math.sin(th) * rr)
      const d = rad * (0.55 + 0.45 * r())
      m.lookAt(dir, zero, up)
      const q = new THREE.Quaternion().setFromRotationMatrix(m)
      q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, r() * Math.PI * 2)))
      const c = new THREE.Color().setHSL(0.26 + r() * 0.1, 0.3 + r() * 0.25, 0.12 + r() * 0.16)
      out.push({ p: new THREE.Vector3(bx + dir.x * d, by + dir.y * d * 0.85, bz + dir.z * d), q, s: 0.2 + r() * 0.12, c })
    }
  }

  // along the top of the cornice, thicker towards the ends
  for (let x = -4.85; x <= 4.85; x += 0.08) {
    const endness = Math.abs(x) / 4.85
    if (r() < 0.3 + endness * 0.65) add(x + (r() - 0.5) * 0.1, 9.97 + r() * 0.14, 8.44 + r() * 0.1, 0.2, false)
  }
  // short dangles in the middle (kept above the lettering), long cascades at the ends
  for (let x = -4.7; x <= 4.7; x += 0.26) {
    const endness = Math.abs(x) / 4.7
    const len = endness > 0.72 ? 0.8 + r() * 2.6 * endness : 0.1 + r() * 0.32
    if (r() < 0.75) strand(x, 9.96, 8.52, len, 0, 0.19)
  }
  for (const sgn of [-1, 1]) {
    for (let k = 0; k < 9; k++) strand(sgn * (3.95 + r() * 0.95), 9.9 - r() * 0.3, 8.5 + r() * 0.05, 3 + r() * 5.6, -sgn * 0.02, 0.21)
    for (let k = 0; k < 6; k++) strand(sgn * (3.2 + (r() - 0.5) * 0.5), 4.95, 8.72, 2 + r() * 3.6, 0, 0.2)
  }
  // over the arch
  for (let a = 0.1; a < Math.PI - 0.1; a += 0.04) {
    const rad = 2.95 + (r() - 0.5) * 0.28
    const x = Math.cos(a) * rad
    const y = SPRING + Math.sin(a) * rad
    const side = Math.abs(Math.cos(a))
    if (r() < 0.35 + side * 0.6) add(x, y, 8.33 + r() * 0.08, 0.19, false)
    if (r() < 0.1 + side * 0.35) strand(x, y, 8.34, (0.2 + r() * 1.2) * (0.4 + side), 0, 0.18)
  }
  // bushes at the foot of the facade
  const bushes: [number, number, number][] = [
    [-3.95, 9.15, 0.8],
    [3.95, 9.15, 0.8],
    [-2.95, 9.45, 0.5],
    [3.0, 9.4, 0.55],
    [-5.3, 8.7, 0.62],
    [5.2, 8.75, 0.66],
  ]
  for (const [x, z, rad] of bushes) bush(x, -0.36, z, rad)
  return out
}

function Ivy() {
  const leaves = useMemo(buildIvy, [])
  const ref = useRef<THREE.InstancedMesh>(null!)
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: leafTex(),
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        roughness: 0.65,
      }),
    [],
  )
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const sv = new THREE.Vector3()
    leaves.forEach((l, i) => {
      m.compose(l.p, l.q, sv.setScalar(l.s))
      ref.current.setMatrixAt(i, m)
      ref.current.setColorAt(i, l.c)
    })
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [leaves])
  return <instancedMesh ref={ref} args={[geo, material, leaves.length]} castShadow raycast={() => null} />
}
