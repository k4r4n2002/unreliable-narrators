import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { World } from './world/World'
import { Hud } from './ui/Hud'
import { Overlays } from './ui/Overlays'
import { startPresence } from './net/presence'
import { fontsReady } from './world/fonts'
import { useStore, input } from './state/store'
import { applyDevParams } from './dev'

/** Dev only: ?no3d skips the 3D room (for fast tests of data, sign-in and presence). */
const no3d = import.meta.env.DEV && new URLSearchParams(location.search).has('no3d')

export default function App() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    fontsReady.then(() => {
      applyDevParams()
      setReady(true)
    })
  }, [])
  useEffect(() => startPresence(), [])
  return (
    <div className="app">
      {ready ? (
        <>
          {!no3d && <Stage />}
          <Hud />
          <Overlays />
        </>
      ) : (
        <div className="loading">
          <span>Unreliable Narrators</span>
        </div>
      )}
    </div>
  )
}

/** The 3D canvas, plus swipe/drag to pan along shelves that don't fit on screen. */
function Stage() {
  const drag = useRef<{ x: number; pan: number; moved: boolean } | null>(null)
  const clampPan = (p: number) => THREE.MathUtils.clamp(p, -input.panRange, input.panRange)
  return (
    <div
      className="stage"
      onPointerDown={(e) => {
        input.suppressClick = false
        drag.current = { x: e.clientX, pan: useStore.getState().pan, moved: false }
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        const dx = e.clientX - d.x
        if (Math.abs(dx) > 8) d.moved = true
        if (d.moved && input.panRange > 0) useStore.getState().setPan(clampPan(d.pan - dx * input.metersPerPixel))
      }}
      onPointerUp={() => {
        if (drag.current?.moved) input.suppressClick = true
        drag.current = null
      }}
      onPointerCancel={() => (drag.current = null)}
      onWheel={(e) => {
        if (input.panRange <= 0 || useStore.getState().overlay) return
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
        useStore.getState().setPan(clampPan(useStore.getState().pan + delta * input.metersPerPixel * 0.6))
      }}
    >
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: 50, near: 0.1, far: 200, position: [0, 3.5, 24] }}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
      >
        <World />
      </Canvas>
    </div>
  )
}
