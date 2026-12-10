import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useStore, input } from '../state/store'
import { STATIONS, type StationDef } from './stations'

/**
 * Focustown-style camera: composed, fixed shots that glide from one to the next. On narrow screens
 * a shot that doesn't fit becomes a strip you can swipe along (the spec's "shelves scroll
 * horizontally on mobile").
 */

interface Shot {
  pos: THREE.Vector3
  target: THREE.Vector3
  panRange: number
  visibleWidth: number
}

const UP = new THREE.Vector3(0, 1, 0)
const BOUNDS = { x0: -9.4, x1: 9.4, y0: 0.8, y1: 7.4, z1: 6.6 }

function frame(
  center: [number, number, number],
  size: [number, number],
  view: [number, number, number],
  fov: number,
  aspect: number,
  pan: number,
  opts: { room: boolean; maxStretch?: number; margin?: number },
): Shot {
  const t = Math.tan((fov * Math.PI) / 360)
  const dir = new THREE.Vector3(...view).normalize()
  const margin = opts.margin ?? 1.15
  const dH = (size[1] * 0.5 * margin) / t
  const dW = (size[0] * 0.5 * margin) / (t * aspect)
  let d = Math.max(dH, dW)
  if (opts.maxStretch) d = Math.min(d, dH * opts.maxStretch)
  if (opts.room) {
    // keep the camera inside the library
    const c = new THREE.Vector3(...center)
    const lim = (v: number, lo: number, hi: number, dv: number) => (dv > 1e-6 ? (hi - v) / dv : dv < -1e-6 ? (lo - v) / dv : Infinity)
    d = Math.min(
      d,
      lim(c.x, BOUNDS.x0, BOUNDS.x1, dir.x),
      lim(c.y, BOUNDS.y0, BOUNDS.y1, dir.y),
      lim(c.z, -100, BOUNDS.z1, dir.z),
    )
    d = Math.max(d, 1.2)
  }
  const visibleWidth = 2 * d * t * aspect
  const panRange = Math.max(0, (size[0] * 1.04 - visibleWidth) / 2)
  const right = new THREE.Vector3().crossVectors(dir.clone().negate(), UP).normalize()
  const p = THREE.MathUtils.clamp(pan, -panRange, panRange)
  const target = new THREE.Vector3(...center).addScaledVector(right, p)
  return { pos: target.clone().addScaledVector(dir, d), target, panRange, visibleWidth }
}

export function exteriorShot(fov: number, aspect: number) {
  return frame([0, 5.4, 8], [aspect < 0.8 ? 8.4 : 10.4, 12.4], [0, -0.12, 1], fov, aspect, 0, { room: false, margin: 1.06 })
}

export function overviewShot(fov: number, aspect: number, pan: number) {
  return frame([0, 2.75, -4.6], [19.6, 5.6], [0, 0.17, 1], fov, aspect, pan, { room: true, margin: 1.05 })
}

export function stationShot(st: StationDef, fov: number, aspect: number, pan: number) {
  return frame(st.center, st.size, st.view ?? [0, 0.12, 1], fov, aspect, pan, { room: true, maxStretch: 2.2 })
}

const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

export function CameraDirector() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const st = useRef({
    init: false,
    key: '',
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
    from: null as null | { pos: THREE.Vector3; target: THREE.Vector3; t0: number; dur: number },
    entry: null as null | { p: THREE.CatmullRomCurve3; t: THREE.CatmullRomCurve3 },
    sway: new THREE.Vector2(),
  })

  useFrame((state, dt) => {
    const s = useStore.getState()
    const S = st.current
    if (import.meta.env.DEV) (window as any).__un = { camera, store: useStore, scene: state.scene, gl: state.gl }
    const aspect = size.width / Math.max(1, size.height)
    // a wider lens on tall phone screens, so both armchairs fit in the room shot
    const wantFov = aspect < 0.8 ? 72 : 50
    if (camera.fov !== wantFov) {
      camera.fov = wantFov
      camera.updateProjectionMatrix()
    }
    const fov = camera.fov
    const now = performance.now()

    if (s.phase === 'entering') {
      if (!S.entry) {
        const end = overviewShot(fov, aspect, 0)
        const p0 = S.pos.clone()
        const t0 = S.target.clone()
        S.entry = {
          p: new THREE.CatmullRomCurve3(
            [p0, new THREE.Vector3(0, 3.3, 14), new THREE.Vector3(0, 3.0, 9.4), new THREE.Vector3(0, 2.8, 5.4), end.pos],
            false,
            'centripetal',
          ),
          t: new THREE.CatmullRomCurve3(
            [t0, new THREE.Vector3(0, 3.9, 4), new THREE.Vector3(0, 3.0, -2), new THREE.Vector3(0, 2.6, -4.6), end.target],
            false,
            'centripetal',
          ),
        }
      }
      const u = THREE.MathUtils.clamp((now - s.enterStartedAt - 500) / 6200, 0, 1)
      const e = ease(u)
      S.entry.p.getPoint(e, S.pos)
      S.entry.t.getPoint(e, S.target)
      camera.position.copy(S.pos)
      camera.lookAt(S.target)
      if (u >= 1) {
        S.entry = null
        S.key = 'library:overview'
        s.finishEntering()
      }
      return
    }

    const shot =
      s.phase === 'exterior'
        ? exteriorShot(fov, aspect)
        : s.focus
          ? stationShot(STATIONS[s.focus], fov, aspect, s.pan)
          : overviewShot(fov, aspect, s.pan)
    input.panRange = shot.panRange
    input.metersPerPixel = shot.visibleWidth / Math.max(1, size.width)

    const key = `${s.phase}:${s.focus ?? 'overview'}`
    if (!S.init) {
      S.pos.copy(shot.pos)
      S.target.copy(shot.target)
      S.init = true
      S.key = key
    } else if (key !== S.key) {
      S.from = { pos: S.pos.clone(), target: S.target.clone(), t0: now, dur: s.phase === 'exterior' ? 2000 : 1150 }
      S.key = key
    }

    if (S.from) {
      const u = THREE.MathUtils.clamp((now - S.from.t0) / S.from.dur, 0, 1)
      const e = ease(u)
      S.pos.lerpVectors(S.from.pos, shot.pos, e)
      S.target.lerpVectors(S.from.target, shot.target, e)
      if (u >= 1) S.from = null
    } else {
      const k = 1 - Math.exp(-dt * 7)
      S.pos.lerp(shot.pos, k)
      S.target.lerp(shot.target, k)
    }

    // a gentle parallax with the mouse on desktop, like leaning in your chair
    const sx = coarse || s.overlay ? 0 : state.pointer.x * 0.22
    const sy = coarse || s.overlay ? 0 : state.pointer.y * 0.1
    S.sway.x += (sx - S.sway.x) * (1 - Math.exp(-dt * 3))
    S.sway.y += (sy - S.sway.y) * (1 - Math.exp(-dt * 3))
    camera.position.set(S.pos.x + S.sway.x, S.pos.y + S.sway.y, S.pos.z)
    camera.lookAt(S.target)
  })
  return null
}
