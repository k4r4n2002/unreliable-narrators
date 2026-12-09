import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { BOX } from './materials'

export interface BoxItem {
  p: [number, number, number]
  s: [number, number, number]
  r?: [number, number, number]
  c?: string
}

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()
const _c = new THREE.Color()

/** Many boxes in one draw call: shelves, books, studs. */
export function InstancedBoxes({
  items,
  material,
  geometry = BOX,
  castShadow = false,
}: {
  items: BoxItem[]
  material: THREE.Material
  geometry?: THREE.BufferGeometry
  castShadow?: boolean
}) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const m = ref.current
    items.forEach((it, i) => {
      const r = it.r ?? [0, 0, 0]
      _e.set(r[0], r[1], r[2])
      _q.setFromEuler(_e)
      _p.set(it.p[0], it.p[1], it.p[2])
      _s.set(it.s[0], it.s[1], it.s[2])
      _m.compose(_p, _q, _s)
      m.setMatrixAt(i, _m)
      if (it.c) m.setColorAt(i, _c.set(it.c))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [items])
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, Math.max(1, items.length)]}
      castShadow={castShadow}
      raycast={() => null}
    />
  )
}
