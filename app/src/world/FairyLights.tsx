import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { BAY, CASE, MANTEL_Y, ROOM } from './layout'
import { GlowPoints, type GlowPoint } from './Glow'
import { getNight } from './daynight'

/**
 * Khushi: "for night time view, starry lights in pale yellow twinkling".
 * Strings of tiny bulbs draped along the bookcases, the mantel, and across the ceiling.
 * They fade in at night and rest during the day.
 */

type V3 = [number, number, number]

/** Points along a run of scallops (draped loops) from a to b. */
function drape(a: V3, b: V3, loops: number, depth: number, spacing: number): V3[] {
  const out: V3[] = []
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const n = Math.max(2, Math.round(len / spacing))
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const local = (t * loops) % 1
    const sag = depth * 4 * local * (1 - local)
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag, a[2] + (b[2] - a[2]) * t])
  }
  return out
}

export function FairyLights() {
  const strings = useMemo(() => {
    const zc = CASE.front + 0.14
    const top = CASE.top + 0.18
    const s: V3[][] = [
      drape([BAY.L1[0] + 0.05, top, zc], [BAY.L2[1] - 0.05, top, zc], 4, 0.26, 0.13),
      drape([BAY.R1[0] + 0.05, top, zc], [BAY.R2[1] - 0.05, top, zc], 4, 0.26, 0.13),
      drape([-1.74, MANTEL_Y - 0.08, -4.13], [1.74, MANTEL_Y - 0.08, -4.13], 3, 0.1, 0.1),
    ]
    // a starry canopy across the ceiling, from the chandelier out to the corners and along the beams
    const hub: V3 = [0, 7.0, -0.4]
    for (const corner of [
      [ROOM.x0 + 0.3, 7.7, ROOM.zBack + 0.3],
      [ROOM.x1 - 0.3, 7.7, ROOM.zBack + 0.3],
      [ROOM.x0 + 0.3, 7.7, ROOM.zFront - 0.6],
      [ROOM.x1 - 0.3, 7.7, ROOM.zFront - 0.6],
    ] as V3[]) {
      s.push(drape(hub, corner, 1, 0.9, 0.22))
    }
    for (const z of [-3.6, 2.4]) s.push(drape([ROOM.x0 + 0.4, 7.55, z], [ROOM.x1 - 0.4, 7.55, z], 5, 0.42, 0.2))
    return s
  }, [])

  const points = useMemo<GlowPoint[]>(
    () => strings.flatMap((pts) => pts.map((p, i) => ({ p, size: 0.075, phase: Math.sin(i * 12.9898 + p[0] * 78.233) * 0.5 + 0.5 }))),
    [strings],
  )

  const wires = useMemo(() => {
    const material = new THREE.LineBasicMaterial({ color: '#3a2c1c', transparent: true, opacity: 0 })
    const lines = strings.map((pts) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))), material))
    return { material, lines }
  }, [strings])

  useFrame(() => {
    const n = getNight()
    wires.material.opacity = 0.55 * n
    for (const l of wires.lines) l.visible = n > 0.02
  })

  return (
    <group>
      {wires.lines.map((l, i) => (
        <primitive key={i} object={l} />
      ))}
      <GlowPoints points={points} color="#fff0a8" intensity={2.6} twinkle={0.7} level={getNight} />
    </group>
  )
}
