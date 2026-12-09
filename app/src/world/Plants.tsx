import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CASE, ROOM } from './layout'
import { mat } from './materials'
import { bladeTex, leafTex, rng } from './textures'

/** Pops of green: big ferns in terracotta pots, and trailing ivy spilling off the bookcase tops. */

interface Leaf {
  m: THREE.Matrix4
  c: THREE.Color
}

const UP = new THREE.Vector3(0, 1, 0)

function leafMatrix(mid: THREE.Vector3, dir: THREE.Vector3, width: number, length: number) {
  const y = dir.clone().normalize()
  let x = new THREE.Vector3().crossVectors(y, UP)
  if (x.lengthSq() < 1e-4) x = new THREE.Vector3(1, 0, 0)
  x.normalize()
  const z = new THREE.Vector3().crossVectors(x, y).normalize()
  return new THREE.Matrix4().makeBasis(x.multiplyScalar(width), y.multiplyScalar(length), z).setPosition(mid)
}

function fernLeaves(at: THREE.Vector3, scale: number, seed: number): Leaf[] {
  const r = rng(seed)
  const out: Leaf[] = []
  const n = 18
  for (let k = 0; k < n; k++) {
    const th = (k / n) * Math.PI * 2 + (r() - 0.5) * 0.35
    const L = (0.3 + r() * 0.14) * scale
    const elev = [1.3, 0.75, 0.2].map((e) => e + (r() - 0.5) * 0.2)
    const p = at.clone()
    elev.forEach((e, seg) => {
      const dir = new THREE.Vector3(Math.cos(e) * Math.cos(th), Math.sin(e), Math.cos(e) * Math.sin(th))
      const mid = p.clone().addScaledVector(dir, L / 2)
      out.push({ m: leafMatrix(mid, dir, (0.17 - seg * 0.035) * scale, L), c: new THREE.Color().setHSL(0.27 + r() * 0.06, 0.42 + r() * 0.15, 0.2 + seg * 0.05 + r() * 0.05) })
      p.addScaledVector(dir, L * 0.9)
    })
  }
  return out
}

function trailingLeaves(at: THREE.Vector3, drop: number, seed: number): Leaf[] {
  const r = rng(seed)
  const out: Leaf[] = []
  const e = new THREE.Euler()
  const q = new THREE.Quaternion()
  const s = new THREE.Vector3()
  const add = (p: THREE.Vector3, size: number) => {
    e.set((r() - 0.5) * 0.8, (r() - 0.5) * 0.8, Math.PI + (r() - 0.5) * 1.6)
    q.setFromEuler(e)
    out.push({ m: new THREE.Matrix4().compose(p, q, s.setScalar(size)), c: new THREE.Color().setHSL(0.27 + r() * 0.07, 0.38 + r() * 0.2, 0.18 + r() * 0.14) })
  }
  // a mound in the pot
  for (let k = 0; k < 26; k++) add(at.clone().add(new THREE.Vector3((r() - 0.5) * 0.26, 0.05 + r() * 0.12, (r() - 0.5) * 0.22)), 0.1)
  // strands that reach forward over the edge, then fall
  for (let j = 0; j < 6; j++) {
    const p = at.clone().add(new THREE.Vector3((r() - 0.5) * 0.3, 0.05, 0.08))
    const len = drop * (0.5 + r() * 0.7)
    const lean = (r() - 0.5) * 0.4
    for (let d = 0; d < len; d += 0.065) {
      if (d < 0.25) p.z += 0.05
      else p.y -= 0.065
      p.x += Math.sin(d * 9 + j) * 0.012 + lean * 0.03
      add(p.clone().add(new THREE.Vector3((j % 2 ? 1 : -1) * 0.03, 0, 0.02)), 0.085 + r() * 0.03)
    }
  }
  return out
}

function Leaves({ leaves, texture }: { leaves: Leaf[]; texture: THREE.Texture }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const material = useMemo(() => new THREE.MeshStandardMaterial({ map: texture, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 }), [texture])
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), [])
  useLayoutEffect(() => {
    leaves.forEach((l, i) => {
      ref.current.setMatrixAt(i, l.m)
      ref.current.setColorAt(i, l.c)
    })
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [leaves])
  return <instancedMesh ref={ref} args={[geo, material, leaves.length]} raycast={() => null} />
}

function Pot({ position, r, h }: { position: [number, number, number]; r: number; h: number }) {
  const geo = useMemo(
    () =>
      new THREE.LatheGeometry(
        [[0, 0], [r * 0.72, 0], [r * 0.78, 0.02], [r, h * 0.84], [r * 1.1, h * 0.86], [r * 1.12, h], [r * 0.96, h], [r * 0.94, h * 0.92], [0, h * 0.92]].map(
          ([x, y]) => new THREE.Vector2(x, y),
        ),
        24,
      ),
    [r, h],
  )
  return <mesh position={position} geometry={geo} material={mat.terracotta()} />
}

function Fern({ x, z, scale = 1, seed = 1 }: { x: number; z: number; scale?: number; seed?: number }) {
  const r = 0.26 * scale
  const h = 0.42 * scale
  const leaves = useMemo(() => fernLeaves(new THREE.Vector3(x, h * 0.9, z), scale, seed), [x, z, scale, seed, h])
  return (
    <group>
      <Pot position={[x, 0, z]} r={r} h={h} />
      <Leaves leaves={leaves} texture={bladeTex()} />
    </group>
  )
}

function Trailing({ x, drop, seed }: { x: number; drop: number; seed: number }) {
  const y = CASE.top + 0.3
  const z = CASE.front - 0.24
  const leaves = useMemo(() => trailingLeaves(new THREE.Vector3(x, y + 0.16, z), drop, seed), [x, y, z, drop, seed])
  return (
    <group>
      <Pot position={[x, y, z]} r={0.13} h={0.2} />
      <Leaves leaves={leaves} texture={leafTex()} />
    </group>
  )
}

export function Plants() {
  return (
    <group>
      <Fern x={ROOM.x0 + 0.75} z={-3.75} scale={1.25} seed={3} />
      <Fern x={ROOM.x0 + 0.9} z={3.7} scale={1.05} seed={5} />
      <Fern x={ROOM.x1 - 0.9} z={3.7} scale={1.05} seed={8} />
      <Trailing x={-8.7} drop={1.2} seed={11} />
      <Trailing x={-3.3} drop={0.9} seed={12} />
      <Trailing x={3.3} drop={1.0} seed={13} />
      <Trailing x={8.7} drop={1.3} seed={14} />
    </group>
  )
}
