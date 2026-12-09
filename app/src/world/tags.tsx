import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useStore, NAMES, type Reader } from '../state/store'

/**
 * Name tags float above each character, like Focustown's "YOU" bubble. They are plain DOM elements
 * positioned every frame from the character's head position (cheaper and sturdier than portals).
 */
export const tagAnchors = new Map<Reader, THREE.Object3D>()
const tagEls = new Map<Reader, HTMLElement>()

export function TagProjector() {
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    for (const [who, el] of tagEls) {
      const a = tagAnchors.get(who)
      if (!a) {
        el.style.opacity = '0'
        continue
      }
      a.getWorldPosition(v).project(camera)
      const x = (v.x * 0.5 + 0.5) * size.width
      const y = (-v.y * 0.5 + 0.5) * size.height
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`
      el.style.opacity = v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 ? '0' : '1'
    }
  })
  return null
}

export function Nametags() {
  const me = useStore((s) => s.me)
  const others = useStore((s) => s.others)
  const overlay = useStore((s) => s.overlay)
  const list = [me, ...(Object.keys(others) as Reader[]).filter((w) => w !== me)].filter(Boolean) as Reader[]
  if (overlay) return null
  return (
    <div className="tags" aria-hidden>
      {list.map((w) => (
        <div
          key={w}
          className={`nametag${w === me ? ' me' : ''}`}
          ref={(el) => {
            if (el) tagEls.set(w, el)
            else tagEls.delete(w)
          }}
        >
          {NAMES[w]}
        </div>
      ))}
    </div>
  )
}
