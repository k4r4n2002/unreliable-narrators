import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { mat } from './materials'
import { InstancedBoxes, type BoxItem } from './Instanced'
import { CandleSet, type CandleSpec } from './Candles'
import { GlowPoints } from './Glow'
import { getNight, lerp } from './daynight'

/**
 * Khushi: "can the chandelier be more regal looking".
 * A two-tier gilded chandelier: a turned central column, ten scrolled arms below and six above,
 * each with a candle, crystal swags between the arms and crystal drops beneath, hung from a
 * chain and a ceiling rose.
 */

const Z = -0.4
/** how far the whole chandelier is raised, so it clears the trophy shelf's label in the room view */
const LIFT = 0.3
const LOWER = 10
const UPPER = 6

type V3 = [number, number, number]
const polar = (r: number, y: number, a: number): THREE.Vector3 => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)

export function Chandelier() {
  const built = useMemo(() => {
    const column = new THREE.LatheGeometry(
      [
        [0, 5.04], [0.035, 5.07], [0.065, 5.18], [0.045, 5.28], [0.11, 5.4], [0.18, 5.53], [0.2, 5.62],
        [0.14, 5.72], [0.065, 5.79], [0.085, 5.9], [0.115, 5.98], [0.065, 6.08], [0.095, 6.2],
        [0.125, 6.3], [0.075, 6.4], [0.05, 6.5], [0, 6.52],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      40,
    )

    const tubes: THREE.BufferGeometry[] = []
    const bobeches: BoxItem[] = []
    const candles: CandleSpec[] = []
    const ends: THREE.Vector3[] = []
    const arm = (prof: [number, number][], a: number, radius: number) => {
      const curve = new THREE.CatmullRomCurve3(prof.map(([r, y]) => polar(r, y, a)))
      tubes.push(new THREE.TubeGeometry(curve, 28, radius, 7, false))
      // a little scroll curling under the arm
      const [r1, y1] = prof[2]
      tubes.push(new THREE.TorusGeometry(0.045, radius * 0.8, 6, 14).rotateY(-a).translate(...polar(r1, y1 - 0.05, a).toArray()))
      const [re, ye] = prof[prof.length - 1]
      const end = polar(re, ye, a)
      ends.push(end)
      bobeches.push({ p: [end.x, end.y + 0.005, end.z], s: [0.06, 0.02, 0.06] })
      return end
    }
    const lowerEnds: THREE.Vector3[] = []
    for (let i = 0; i < LOWER; i++) {
      const a = (i / LOWER) * Math.PI * 2
      const e = arm([[0.15, 5.6], [0.38, 5.46], [0.64, 5.5], [0.82, 5.64], [0.88, 5.8]], a, 0.02)
      lowerEnds.push(e)
      candles.push({ p: [e.x, e.y + 0.015, e.z], h: 0.12, r: 0.019 })
    }
    for (let i = 0; i < UPPER; i++) {
      const a = (i / UPPER) * Math.PI * 2 + Math.PI / UPPER
      const e = arm([[0.09, 6.0], [0.24, 5.93], [0.4, 5.98], [0.5, 6.1], [0.53, 6.2]], a, 0.015)
      candles.push({ p: [e.x, e.y + 0.015, e.z], h: 0.1, r: 0.016 })
    }
    // crown of little gilded leaves on top
    const crown: BoxItem[] = []
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      const p = polar(0.13, 6.58, a)
      crown.push({ p: [p.x, p.y, p.z], s: [0.03, 0.12, 0.03], r: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35] })
    }
    // crystals: swags between the lower arms, drops beneath each candle, a ring round the column
    const crystals: { p: THREE.Vector3; s: number; long: boolean }[] = []
    for (let i = 0; i < LOWER; i++) {
      const a = lowerEnds[i]
      const b = lowerEnds[(i + 1) % LOWER]
      for (let k = 1; k < 7; k++) {
        const t = k / 7
        const p = a.clone().lerp(b, t)
        p.y -= 0.17 * 4 * t * (1 - t) + 0.03
        p.setX(p.x * 0.98).setZ(p.z * 0.98)
        crystals.push({ p, s: 0.018, long: false })
      }
      for (let k = 0; k < 3; k++) crystals.push({ p: new THREE.Vector3(a.x, a.y - 0.05 - k * 0.045, a.z), s: 0.014, long: false })
      crystals.push({ p: new THREE.Vector3(a.x, a.y - 0.2, a.z), s: 0.024, long: true })
    }
    for (let i = 0; i < 16; i++) crystals.push({ p: polar(0.215, 5.5, (i / 16) * Math.PI * 2), s: 0.02, long: false })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      crystals.push({ p: polar(0.12, 5.12, a), s: 0.016, long: true })
    }
    crystals.push({ p: new THREE.Vector3(0, 4.96, 0), s: 0.04, long: true })

    const links: BoxItem[] = []
    for (let y = 6.6, k = 0; y < 7.96 - LIFT; y += 0.055, k++) links.push({ p: [0, y, 0], s: [1, 1, 1], r: [0, k % 2 ? Math.PI / 2 : 0, 0] })

    return { column, arms: mergeGeometries(tubes), bobeches, candles, crown, crystals, links }
  }, [])

  const crystalMesh = useRef<THREE.InstancedMesh>(null!)
  const crystalMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.3, metalness: 0, emissive: '#fff1d6', emissiveIntensity: 0.35, flatShading: true }),
    [],
  )
  const octa = useMemo(() => new THREE.OctahedronGeometry(1, 0), [])
  const linkGeo = useMemo(() => new THREE.TorusGeometry(0.028, 0.008, 6, 12), [])
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(1, 0.7, 1, 16), [])
  const coneGeo = useMemo(() => new THREE.ConeGeometry(1, 1, 6), [])
  const sparkle = useMemo(() => built.crystals.map((c, i) => ({ p: [c.p.x, c.p.y, c.p.z] as V3, size: 0.06, phase: i * 0.61 })), [built])

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    built.crystals.forEach((c, i) => {
      m.compose(c.p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i * 0.7, 0)), new THREE.Vector3(c.s, c.s * (c.long ? 2.4 : 1.5), c.s))
      crystalMesh.current.setMatrixAt(i, m)
    })
    crystalMesh.current.instanceMatrix.needsUpdate = true
    crystalMesh.current.computeBoundingSphere()
  }, [built])

  const light = useRef<THREE.PointLight>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    // by day the windows do the work; at night the chandelier carries the room
    light.current.intensity = lerp(28, 72, getNight()) + Math.sin(t * 3.1) * 3 + Math.sin(t * 7.7) * 2
  })

  return (
    <group position={[0, LIFT, Z]}>
      {/* ceiling rose */}
      <mesh position={[0, 7.975 - LIFT, 0]} material={mat.ceiling()}>
        <cylinderGeometry args={[0.45, 0.5, 0.05, 32]} />
      </mesh>
      <mesh position={[0, 7.95 - LIFT, 0]} rotation-x={Math.PI / 2} material={mat.gold()}>
        <torusGeometry args={[0.34, 0.02, 6, 40]} />
      </mesh>
      <InstancedBoxes items={built.links} material={mat.gold()} geometry={linkGeo} />
      <mesh geometry={built.column} material={mat.gold()} />
      <mesh geometry={built.arms} material={mat.gold()} />
      <InstancedBoxes items={built.bobeches} material={mat.gold()} geometry={cylGeo} />
      <InstancedBoxes items={built.crown} material={mat.gold()} geometry={coneGeo} />
      <mesh position={[0, 6.5, 0]} rotation-x={Math.PI / 2} material={mat.gold()}>
        <torusGeometry args={[0.15, 0.018, 6, 24]} />
      </mesh>
      <instancedMesh ref={crystalMesh} args={[octa, crystalMat, built.crystals.length]} raycast={() => null} />
      <CandleSet items={built.candles} halo={0.8} />
      {/* kept 40 cm below the gilt: a light touching shiny metal overflows the HDR buffer */}
      <pointLight ref={light} position={[0, 4.62, 0]} color="#ffc684" intensity={75} distance={10} decay={2} />
      <GlowPoints points={sparkle} color="#fff6e2" intensity={1.3} twinkle={0.9} />
    </group>
  )
}
