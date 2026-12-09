import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useStore } from '../state/store'

/**
 * Day and night. Khushi's note: "night view shouldn't change colours — just add a light dark tone
 * to the same room, and then the lights." So night only dims the general light and switches on the
 * twinkling pale-yellow lights; every colour in the room stays the same.
 */

let nightness = useStore.getState().night ? 1 : 0

/** 0 = day, 1 = night, eased over about a second when toggled. */
export const getNight = () => nightness

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

const SKY_DAY = new THREE.Color('#b9cfe4')
const SKY_NIGHT = new THREE.Color('#07080f')
const FOG_DAY = new THREE.Color('#c9d6e2')
const FOG_NIGHT = new THREE.Color('#0b0d18')

export function DayNightDriver() {
  const scene = useThree((s) => s.scene)
  useFrame((_, dt) => {
    const target = useStore.getState().night ? 1 : 0
    nightness += (target - nightness) * (1 - Math.exp(-dt * 2.2))
    if (Math.abs(target - nightness) < 0.001) nightness = target
    if (scene.background instanceof THREE.Color) scene.background.lerpColors(SKY_DAY, SKY_NIGHT, nightness)
    if (scene.fog) scene.fog.color.lerpColors(FOG_DAY, FOG_NIGHT, nightness)
  })
  return null
}
