import { CHAIRS, TABLE, LAMP, CATALOGUE } from './layout'
import { now } from '../data/clock'

export type Anim = 'idle' | 'walk' | 'sit' | 'read' | 'lookUp' | 'wave' | 'browse'
export interface Pose { x: number; y: number; z: number; rotY: number; anim: Anim }
export interface Spot { x: number; z: number; rotY: number; anim: Anim }

/**
 * A character's movement is described by an intent: a walking path, when it started and the pose
 * to settle into at the end. Both the local and the remote character are evaluated from intents,
 * so only intents need to be sent over the network — not positions every frame.
 */
export interface Intent { path: [number, number][]; startedAt: number; speed: number; end: Pose }

type Who = keyof typeof CHAIRS
const SPEED = 2.4
const SETTLE = 0.45

export function seatPose(who: Who): Pose {
  const c = CHAIRS[who]
  return { x: c.x + Math.sin(c.rotY) * 0.04, y: 0.17, z: c.z + Math.cos(c.rotY) * 0.04, rotY: c.rotY, anim: 'sit' }
}

export function seatApproach(who: Who): [number, number] {
  const c = CHAIRS[who]
  return [c.x + Math.sin(c.rotY) * 0.85, c.z + Math.cos(c.rotY) * 0.85]
}

export function seatedIntent(who: Who): Intent {
  return { path: [seatApproach(who)], startedAt: now() - 10_000, speed: SPEED, end: seatPose(who) }
}

export function planIntent(from: Pose | null, target: Spot | 'sit', who: Who, now: number): Intent {
  const prefix: [number, number][] = []
  let start: [number, number] = from ? [from.x, from.z] : seatApproach(who)
  prefix.push(start)
  if (from && from.anim === 'sit') {
    // stand up: step out in front of the chair first
    start = seatApproach(who)
    prefix.push(start)
  }
  const goal: [number, number] = target === 'sit' ? seatApproach(who) : [target.x, target.z]
  const route = findPath(start, goal)
  const path = dedupe([...prefix, ...route.slice(1)])
  const end: Pose =
    target === 'sit'
      ? seatPose(who)
      : { x: target.x, y: 0, z: target.z, rotY: target.rotY, anim: target.anim }
  return { path, startedAt: now, speed: SPEED, end }
}

export function evalIntent(it: Intent, now: number): Pose & { moving: boolean } {
  const pts = it.path
  let d = Math.max(0, (now - it.startedAt) / 1000) * it.speed
  let dir = it.end.rotY
  let walked = false
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i]
    const [x1, z1] = pts[i + 1]
    const dx = x1 - x0
    const dz = z1 - z0
    const len = Math.hypot(dx, dz)
    if (len < 1e-4) continue
    dir = Math.atan2(dx, dz)
    walked = true
    if (d <= len) {
      const t = d / len
      return { x: x0 + dx * t, y: 0, z: z0 + dz * t, rotY: dir, anim: 'walk', moving: true }
    }
    d -= len
  }
  const [lx, lz] = pts[pts.length - 1]
  const s = walked ? Math.min(1, d / (it.speed * SETTLE)) : 1
  const e = s * s * (3 - 2 * s)
  const E = it.end
  return {
    x: lx + (E.x - lx) * e,
    y: E.y * e,
    z: lz + (E.z - lz) * e,
    rotY: lerpAngle(dir, E.rotY, e),
    anim: s < 0.35 ? 'idle' : E.anim,
    moving: false,
  }
}

export function lerpAngle(a: number, b: number, t: number) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI
  if (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}

// ---------------------------------------------------------------------------
// Path finding: a tiny visibility graph around the furniture.

const OBSTACLES: [number, number, number][] = [
  [CHAIRS.khushi.x, CHAIRS.khushi.z, 0.7],
  [CHAIRS.karan.x, CHAIRS.karan.z, 0.7],
  [TABLE.x, TABLE.z, 0.55],
  [LAMP.x, LAMP.z, 0.35],
  [CATALOGUE.x, CATALOGUE.z, 0.55],
]

const NODES: [number, number][] = [
  [0, 5.6], [0, 1.2], [-4.6, 0.6], [4.6, 0.6], [-8.2, 0.6], [8.0, 0.6],
  [-8.6, -3.9], [-6.2, -3.9], [-4.2, -3.9], [-2.6, -3.9], [0, -3.85],
  [2.6, -3.9], [4.2, -3.9], [6.2, -3.9], [8.6, -3.9],
]

function segPointDist(a: [number, number], b: [number, number], p: [number, number]) {
  const vx = b[0] - a[0]
  const vz = b[1] - a[1]
  const L = vx * vx + vz * vz
  let t = L > 0 ? ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / L : 0
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(a[0] + vx * t - p[0], a[1] + vz * t - p[1])
}

function clear(a: [number, number], b: [number, number]) {
  for (const [x, z, r] of OBSTACLES) if (segPointDist(a, b, [x, z]) < r) return false
  return true
}

export function findPath(a: [number, number], b: [number, number]): [number, number][] {
  if (clear(a, b)) return [a, b]
  const pts = [a, b, ...NODES]
  const n = pts.length
  const dist = new Array(n).fill(Infinity)
  const prev = new Array(n).fill(-1)
  const done = new Array(n).fill(false)
  dist[0] = 0
  for (let k = 0; k < n; k++) {
    let u = -1
    for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i
    if (u < 0 || dist[u] === Infinity) break
    done[u] = true
    if (u === 1) break
    for (let v = 0; v < n; v++) {
      if (done[v]) continue
      const d = Math.hypot(pts[u][0] - pts[v][0], pts[u][1] - pts[v][1])
      if (d > 9.5 || !clear(pts[u], pts[v])) continue
      if (dist[u] + d < dist[v]) {
        dist[v] = dist[u] + d
        prev[v] = u
      }
    }
  }
  if (dist[1] === Infinity) return [a, b]
  const out: [number, number][] = []
  for (let u = 1; u !== -1; u = prev[u]) out.unshift(pts[u])
  return out
}

function dedupe(p: [number, number][]) {
  return p.filter((q, i) => i === 0 || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 0.02)
}
