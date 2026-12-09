import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ROOM, DOOR } from './layout'
import { planksTex, tiled } from './textures'
import { mat } from './materials'
import { windowGlassMaterial, normaliseUVs } from './shaders'
import { InstancedBoxes, type BoxItem } from './Instanced'
import { GlowPoints, type GlowPoint } from './Glow'
import { getNight } from './daynight'

/** Floor, cream walls, beamed ceiling, and the two tall windows with their curtains. */
export function Room() {
  const floor = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: tiled(planksTex(), 20 / 2.9, 12 / 2.9),
        roughness: 0.48,
        color: '#efe0cc',
      }),
    [],
  )
  const frontWall = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(ROOM.x0, 0)
    s.lineTo(ROOM.x1, 0)
    s.lineTo(ROOM.x1, ROOM.h)
    s.lineTo(ROOM.x0, ROOM.h)
    s.lineTo(ROOM.x0, 0)
    const hole = new THREE.Path()
    const R = DOOR.halfWidth
    hole.moveTo(-R, 0)
    hole.lineTo(R, 0)
    hole.lineTo(R, DOOR.springY)
    hole.absarc(0, DOOR.springY, R, 0, Math.PI, false)
    hole.lineTo(-R, 0)
    s.holes.push(hole)
    return new THREE.ShapeGeometry(s, 24)
  }, [])

  const trim = useMemo<BoxItem[]>(() => {
    const out: BoxItem[] = []
    out.push({ p: [0, ROOM.h - 0.12, ROOM.zBack + 0.08], s: [20, 0.24, 0.16] })
    out.push({ p: [ROOM.x0 + 0.08, ROOM.h - 0.12, 1], s: [0.16, 0.24, 12] })
    out.push({ p: [ROOM.x1 - 0.08, ROOM.h - 0.12, 1], s: [0.16, 0.24, 12] })
    for (const x of [ROOM.x0 + 0.04, ROOM.x1 - 0.04]) {
      out.push({ p: [x, 0.6, 1], s: [0.08, 1.2, 12] })
      out.push({ p: [x, 1.24, 1], s: [0.14, 0.08, 12] })
      out.push({ p: [x, 0.08, 1], s: [0.12, 0.16, 12] })
    }
    out.push({ p: [0, 5.82, ROOM.zBack + 0.05], s: [20, 0.16, 0.1] })
    return out
  }, [])
  const beams = useMemo<BoxItem[]>(() => [-3.6, -0.6, 2.4, 5.4].map((z) => ({ p: [0, ROOM.h - 0.18, z], s: [20, 0.36, 0.4] })), [])

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 1]} material={floor} receiveShadow>
        <planeGeometry args={[20, 12]} />
      </mesh>
      <mesh position={[0, ROOM.h / 2, ROOM.zBack]} material={mat.wall()}>
        <planeGeometry args={[20, ROOM.h]} />
      </mesh>
      <mesh position={[ROOM.x0, ROOM.h / 2, 1]} rotation-y={Math.PI / 2} material={mat.wall()}>
        <planeGeometry args={[12, ROOM.h]} />
      </mesh>
      <mesh position={[ROOM.x1, ROOM.h / 2, 1]} rotation-y={-Math.PI / 2} material={mat.wall()}>
        <planeGeometry args={[12, ROOM.h]} />
      </mesh>
      <mesh geometry={frontWall} position={[0, 0, DOOR.wallZ0 - 0.02]} rotation-y={Math.PI} material={mat.wall()} />
      <mesh position={[0, ROOM.h, 1]} rotation-x={Math.PI / 2} material={mat.ceiling()}>
        <planeGeometry args={[20, 12]} />
      </mesh>
      <InstancedBoxes items={beams} material={mat.beams()} />
      <InstancedBoxes items={trim} material={mat.walnutV()} />
      <LibraryWindow x={ROOM.x0 + 0.02} side={1} />
      <LibraryWindow x={ROOM.x1 - 0.02} side={-1} />
    </group>
  )
}

/** The arched window's light falling on the floor, mullions and all. */
function windowPatchTex() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.filter = 'blur(7px)'
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.moveTo(40, 70)
  ctx.lineTo(170, 70)
  ctx.arc(170, 128, 58, -Math.PI / 2, Math.PI / 2)
  ctx.lineTo(40, 186)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#000'
  ctx.fillRect(40, 124, 190, 8)
  for (const x of [82, 124, 166]) ctx.fillRect(x, 70, 6, 116)
  const t = new THREE.CanvasTexture(c)
  return t
}

function LibraryWindow({ x, side }: { x: number; side: 1 | -1 }) {
  const glassMat = useMemo(windowGlassMaterial, [])
  const hw = 0.95
  const y0 = 1.5
  const spring = 4.6
  const glass = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-hw, y0)
    s.lineTo(hw, y0)
    s.lineTo(hw, spring)
    s.absarc(0, spring, hw, 0, Math.PI, false)
    s.lineTo(-hw, y0)
    return normaliseUVs(new THREE.ShapeGeometry(s, 24))
  }, [])
  const bars = useMemo<BoxItem[]>(() => {
    const out: BoxItem[] = [{ p: [0, (y0 + spring + hw) / 2, 0.03], s: [0.06, spring + hw - y0, 0.05] }]
    for (let y = y0 + 0.75; y < spring + 0.6; y += 0.78) out.push({ p: [0, y, 0.03], s: [hw * 2, 0.05, 0.05] })
    out.push({ p: [-hw - 0.06, (y0 + spring) / 2, 0.05], s: [0.12, spring - y0, 0.14] })
    out.push({ p: [hw + 0.06, (y0 + spring) / 2, 0.05], s: [0.12, spring - y0, 0.14] })
    out.push({ p: [0, y0 - 0.06, 0.12], s: [hw * 2 + 0.4, 0.12, 0.3] })
    return out
  }, [])
  // green velvet curtains, gathered in soft folds, with a pelmet
  const drape = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.85, 5.95, 28, 1)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + 0.425) / 0.85
      p.setZ(i, Math.sin(u * Math.PI * 6) * 0.05)
    }
    g.computeVertexNormals()
    return g
  }, [])
  const archLights = useMemo<GlowPoint[]>(() => {
    const out: GlowPoint[] = []
    const r = hw + 0.2
    for (let y = y0 + 0.1; y < spring; y += 0.16) {
      out.push({ p: [-r, y, 0.16], size: 0.07 })
      out.push({ p: [r, y, 0.16], size: 0.07 })
    }
    for (let a = 0; a <= Math.PI + 1e-3; a += Math.PI / 14) out.push({ p: [Math.cos(a) * r, spring + Math.sin(a) * r, 0.16], size: 0.07 })
    return out
  }, [])
  const patch = useMemo(
    () => new THREE.MeshBasicMaterial({ map: windowPatchTex(), color: '#ffdca6', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }),
    [],
  )
  useFrame(({ clock }) => {
    const n = getNight()
    glassMat.uniforms.uTime.value = clock.elapsedTime
    glassMat.uniforms.uNight.value = n
    patch.opacity = 0.32 * (1 - n)
  })
  return (
    <group>
      <group position={[x, 0, 0.6]} rotation-y={(side * Math.PI) / 2}>
        <mesh geometry={glass} material={glassMat} />
        <InstancedBoxes items={bars} material={mat.walnutV()} />
        <mesh position={[0, spring, 0.05]} material={mat.walnutV()}>
          <torusGeometry args={[hw + 0.06, 0.07, 8, 32, Math.PI]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={drape} position={[s * (hw + 0.55), 2.98, 0.2]} material={mat.velvet()} />
        ))}
        <mesh position={[0, 6.05, 0.24]} material={mat.velvet()}>
          <boxGeometry args={[hw * 2 + 2.1, 0.45, 0.16]} />
        </mesh>
        <mesh position={[0, 5.83, 0.33]} material={mat.gold()}>
          <boxGeometry args={[hw * 2 + 2.1, 0.035, 0.02]} />
        </mesh>
        <GlowPoints points={archLights} color="#fff0a8" intensity={2.4} twinkle={0.7} level={getNight} />
      </group>
      {/* sunlight through the window, lying on the floorboards */}
      <mesh rotation-x={-Math.PI / 2} position={[x + side * 2.3, 0.012, 0.6]} scale={[side, 1, 1]} material={patch}>
        <planeGeometry args={[3.4, 2.4]} />
      </mesh>
    </group>
  )
}
