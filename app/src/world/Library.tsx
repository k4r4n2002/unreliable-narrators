import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { Room } from './Room'
import { Bookcases } from './Shelves'
import { Hearth } from './Hearth'
import { Furniture } from './Furniture'
import { Chandelier } from './Chandelier'
import { RoomCandles } from './Candles'
import { FairyLights } from './FairyLights'
import { Plants } from './Plants'
import { getNight, lerp } from './daynight'
import { exteriorLight } from './Exterior'

export function Library() {
  return (
    <group>
      <LibraryLights />
      <Room />
      <Bookcases />
      <Hearth />
      <Furniture />
      <Chandelier />
      <RoomCandles />
      <FairyLights />
      <Plants />
      {/* dust drifting in the light */}
      <Sparkles position={[0, 3.2, -1]} scale={[17, 6, 9]} count={110} size={1.6} speed={0.12} color="#ffe6bd" opacity={0.35} noise={0.6} />
    </group>
  )
}

function Spot({ from, to, intensity = 110 }: { from: [number, number, number]; to: [number, number, number]; intensity?: number }) {
  const target = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(...to)
    return o
  }, [to[0], to[1], to[2]])
  return (
    <>
      <primitive object={target} />
      <spotLight position={from} target={target} angle={0.45} penumbra={0.95} intensity={intensity} distance={16} decay={2} color="#ffd8a6" />
    </>
  )
}

/**
 * Daylight fills the room (sun through the windows, soft light from the front). At night the same
 * room is a little darker and the warm lights take over: fire, chandelier, candles, fairy lights.
 */
function LibraryLights() {
  const hemi = useRef<THREE.HemisphereLight>(null!)
  const sun = useRef<THREE.DirectionalLight>(null!)
  const fill = useRef<THREE.DirectionalLight>(null!)
  useFrame(() => {
    const n = getNight()
    // while you're still outside, the room is only seen through the gap in the door
    const inside = 1 - exteriorLight() * 0.8
    hemi.current.intensity = lerp(1.6, 0.7, n) * inside
    sun.current.intensity = lerp(2.0, 0, n) * inside
    fill.current.intensity = lerp(1.1, 0.42, n) * inside
  })
  return (
    <>
      <hemisphereLight ref={hemi} args={['#fff0da', '#7c5a3a', 1.6]} />
      <directionalLight ref={sun} position={[-14, 10, 2]} color="#ffe6c2" intensity={2} />
      <directionalLight ref={fill} position={[2, 8, 14]} color="#ffedd6" intensity={1.1} />
      <Spot from={[-4.8, 7.4, 1.4]} to={[-5.2, 2.2, -5]} />
      <Spot from={[6.0, 7.4, 1.4]} to={[6.0, 2.0, -5]} />
    </>
  )
}
