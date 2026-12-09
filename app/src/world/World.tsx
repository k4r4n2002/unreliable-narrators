import { EffectComposer, Bloom, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { CameraDirector } from './CameraDirector'
import { Exterior } from './Exterior'
import { Library } from './Library'
import { Characters } from './Character'
import { TagProjector } from './tags'
import { LanternLights } from './lanterns'
import { DayNightDriver } from './daynight'

const mobile = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
const noFx = import.meta.env.DEV && new URLSearchParams(location.search).has('nofx')

export function World() {
  return (
    <>
      <color attach="background" args={['#07080f']} />
      <fogExp2 attach="fog" args={['#0b0d18', 0.012]} />
      <DayNightDriver />
      <CameraDirector />
      <Exterior />
      <Library />
      <Characters />
      <LanternLights />
      <TagProjector />
      {!noFx && (
        <EffectComposer multisampling={mobile ? 0 : 4}>
          {/* only true light sources glow: flames, bulbs, lit glass. Bright walls don't. */}
          <Bloom mipmapBlur intensity={0.8} luminanceThreshold={1.0} luminanceSmoothing={0.3} radius={0.72} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.32} darkness={0.42} />
        </EffectComposer>
      )}
    </>
  )
}
