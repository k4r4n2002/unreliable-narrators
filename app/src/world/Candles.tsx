import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { BAY, CASE, CATALOGUE, MANTEL_Y, TABLE, rowY } from './layout'
import { mat } from './materials'
import { InstancedBoxes, type BoxItem } from './Instanced'
import { GlowPoints } from './Glow'

/** Khushi: "candles here and there with flickering light". */

export interface CandleSpec {
  p: [number, number, number] // base of the candle
  h: number
  r: number
}

const CYL = new THREE.CylinderGeometry(1, 1, 1, 14)
const FLAME = new THREE.SphereGeometry(1, 10, 8)

/** Many candles in three draw calls: wax, flickering flames, and soft halos. */
export function CandleSet({ items, halo = 1 }: { items: CandleSpec[]; halo?: number }) {
  const wax = useMemo<BoxItem[]>(() => items.map((c) => ({ p: [c.p[0], c.p[1] + c.h / 2, c.p[2]], s: [c.r, c.h, c.r] })), [items])
  const glow = useMemo(
    () => items.map((c, i) => ({ p: [c.p[0], c.p[1] + c.h + c.r * 1.2, c.p[2]] as [number, number, number], size: (0.12 + c.r * 3.5) * halo, phase: i * 0.37 })),
    [items, halo],
  )
  const flames = useRef<THREE.InstancedMesh>(null!)
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    items.forEach((c, i) => {
      const f = 1 + 0.16 * Math.sin(t * 11 + i * 1.7) + 0.09 * Math.sin(t * 23.3 + i * 0.6)
      const fr = Math.max(0.012, c.r * 0.45)
      const sy = fr * 2.4 * f
      e.set(0, 0, Math.sin(t * 3.1 + i) * 0.08)
      q.setFromEuler(e)
      v.set(c.p[0], c.p[1] + c.h + sy * 0.85, c.p[2])
      s.set(fr, sy, fr)
      m.compose(v, q, s)
      flames.current.setMatrixAt(i, m)
    })
    flames.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <InstancedBoxes items={wax} material={mat.candle()} geometry={CYL} />
      {/* flames move every frame, so skip culling rather than recomputing bounds */}
      <instancedMesh ref={flames} args={[FLAME, mat.flame(), items.length]} raycast={() => null} frustumCulled={false} />
      <GlowPoints points={glow} color="#ffb257" intensity={1.1} twinkle={0.25} />
    </group>
  )
}

const front = CASE.front - 0.2

/** Candles dotted around the room. */
export const ROOM_CANDLES: CandleSpec[] = [
  // tea table between the chairs
  { p: [TABLE.x - 0.05, 0.62, TABLE.z - 0.15], h: 0.13, r: 0.03 },
  { p: [TABLE.x + 0.11, 0.62, TABLE.z - 0.17], h: 0.08, r: 0.028 },
  // pillar candles either side of the hearth
  { p: [-1.95, 0, -4.32], h: 0.38, r: 0.065 },
  { p: [-2.1, 0, -4.18], h: 0.26, r: 0.06 },
  { p: [-1.84, 0, -4.13], h: 0.16, r: 0.055 },
  { p: [1.95, 0, -4.3], h: 0.32, r: 0.065 },
  { p: [2.1, 0, -4.16], h: 0.21, r: 0.06 },
  // the mantel candlesticks
  { p: [-1.4, MANTEL_Y + 0.29, -4.36], h: 0.2, r: 0.025 },
  { p: [1.4, MANTEL_Y + 0.29, -4.36], h: 0.2, r: 0.025 },
  // window sills
  { p: [-9.8, 1.5, 0.05], h: 0.16, r: 0.04 },
  { p: [-9.8, 1.5, 1.15], h: 0.22, r: 0.045 },
  { p: [9.8, 1.5, 0.1], h: 0.2, r: 0.045 },
  { p: [9.8, 1.5, 1.1], h: 0.14, r: 0.04 },
  // shelves with a little room
  { p: [-7.78, rowY(2), front], h: 0.2, r: 0.04 },
  { p: [BAY.R1[0] + 0.7, rowY(3), front], h: 0.16, r: 0.038 },
  { p: [5.3, rowY(3), front], h: 0.12, r: 0.035 },
  { p: [BAY.R2[1] - 0.7, rowY(3), front], h: 0.2, r: 0.04 },
  { p: [6.45, rowY(1), front], h: 0.18, r: 0.04 },
  { p: [9.35, rowY(1), front], h: 0.12, r: 0.035 },
  // on top of the card catalogue
  { p: [CATALOGUE.x - 0.02, 1.22, CATALOGUE.z + 0.22], h: 0.18, r: 0.04 },
  { p: [CATALOGUE.x - 0.02, 1.22, CATALOGUE.z - 0.2], h: 0.11, r: 0.035 },
]

export function RoomCandles() {
  return <CandleSet items={ROOM_CANDLES} />
}
