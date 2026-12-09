import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useStore, input, type Reader } from '../state/store'
import { STATIONS, type StationId } from './stations'
import { plaqueTex } from './textures'

/** What happens when a library object is tapped. */
export function activate(id: StationId, onOpen?: () => void) {
  const s = useStore.getState()
  if (s.phase !== 'library' || s.overlay) return
  if (!s.me) {
    if (id === 'chair-khushi' || id === 'chair-karan') {
      s.open({ kind: 'pin', who: id.slice(6) as Reader })
    } else {
      s.say('Take a seat first. Choose your chair.')
    }
    return
  }
  if (s.focus !== id) {
    s.focusStation(id)
    return
  }
  if (onOpen) return onOpen()
  if (id === 'lamp') return s.open({ kind: 'activity' })
  if (id === 'session') return s.open({ kind: 'session' })
  if (id.startsWith('chair-') && id !== `chair-${s.me}`) return
  if (!STATIONS[id].built || id.startsWith('chair-')) s.open({ kind: 'note', station: id })
}

export function stationEvents(id: StationId, onOpen?: () => void) {
  return {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      if (input.suppressClick) return
      activate(id, onOpen)
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      useStore.getState().setHovered(id)
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      if (useStore.getState().hovered === id) useStore.getState().setHovered(null)
      document.body.style.cursor = ''
    },
  }
}

const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })

/** An invisible box that makes a region of the room tappable. */
export function HitBox({
  id,
  position,
  size,
  rotation,
  onOpen,
}: {
  id: StationId
  position: [number, number, number]
  size: [number, number, number]
  rotation?: [number, number, number]
  onOpen?: () => void
}) {
  return (
    <mesh position={position} rotation={rotation} material={hitMat} {...stationEvents(id, onOpen)}>
      <boxGeometry args={size} />
    </mesh>
  )
}

/** Engraved brass label. Glows when its station is hovered or in focus. */
export function Plaque({
  id,
  text,
  position,
  width = 0.62,
  rotation,
}: {
  id?: StationId
  text: string
  position: [number, number, number]
  width?: number
  rotation?: [number, number, number]
}) {
  const material = useMemo(() => {
    const t = plaqueTex(text)
    return new THREE.MeshStandardMaterial({
      map: t,
      emissiveMap: t,
      emissive: '#ffd08a',
      emissiveIntensity: 0.12,
      metalness: 0.45,
      roughness: 0.4,
    })
  }, [text])
  useFrame(() => {
    if (!id) return
    const s = useStore.getState()
    const want = s.hovered === id ? 0.9 : s.focus === id ? 0.45 : 0.12
    material.emissiveIntensity += (want - material.emissiveIntensity) * 0.12
  })
  return (
    <mesh position={position} rotation={rotation} material={material}>
      <planeGeometry args={[width, width * 0.195]} />
    </mesh>
  )
}
