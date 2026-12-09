import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { READERS, type Reader } from '../state/store'

/**
 * Khushi: "lanterns for the characters to hold if they are browsing books".
 * Each character registers where its lantern is and how lit it is; two lights live here
 * permanently (dark when nobody holds a lantern) so the scene never has to recompile its lighting.
 */
export const lanternAnchors = new Map<Reader, THREE.Object3D>()
export const lanternLevel = new Map<Reader, number>()

export function LanternLights() {
  const lights = useRef<Partial<Record<Reader, THREE.PointLight>>>({})
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    for (const who of READERS) {
      const l = lights.current[who]
      if (!l) continue
      const a = lanternAnchors.get(who)
      const lvl = lanternLevel.get(who) ?? 0
      if (a && lvl > 0.01) {
        a.getWorldPosition(l.position)
        l.position.y += 0.02
        l.intensity = 3.2 * lvl * (1 + 0.07 * Math.sin(t * 9 + (who === 'karan' ? 2 : 0)))
      } else {
        l.intensity = 0
      }
    }
  })
  return (
    <>
      {READERS.map((w) => (
        <pointLight
          key={w}
          ref={(l) => {
            if (l) lights.current[w] = l
          }}
          color="#ffb665"
          intensity={0}
          distance={3.5}
          decay={2}
        />
      ))}
    </>
  )
}
