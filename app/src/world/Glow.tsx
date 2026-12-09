import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { glowPointsMaterial } from './shaders'

export interface GlowPoint {
  p: [number, number, number]
  size: number
  phase?: number
}

/** A batch of glowing points in one draw call. `level` scales brightness each frame (e.g. by night). */
export function GlowPoints({
  points,
  color,
  intensity,
  twinkle = 0,
  level,
}: {
  points: GlowPoint[]
  color: string
  intensity: number
  twinkle?: number
  level?: () => number
}) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(points.length * 3)
    const size = new Float32Array(points.length)
    const phase = new Float32Array(points.length)
    points.forEach((pt, i) => {
      pos.set(pt.p, i * 3)
      size[i] = pt.size
      phase[i] = pt.phase ?? Math.random()
    })
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    g.computeBoundingSphere()
    return g
  }, [points])
  const material = useMemo(() => glowPointsMaterial(color, intensity, twinkle), [color, intensity, twinkle])
  useFrame(({ clock, size, camera, gl }) => {
    const fov = (camera as THREE.PerspectiveCamera).fov ?? 50
    material.uniforms.uTime.value = clock.elapsedTime
    material.uniforms.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((fov * Math.PI) / 360))
    const k = level ? level() : 1
    material.uniforms.uIntensity.value = intensity * k
  })
  return <points geometry={geometry} material={material} raycast={() => null} />
}
