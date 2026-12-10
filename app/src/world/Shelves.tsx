import { useMemo } from 'react'
import * as THREE from 'three'
import { BAY, CASE, rowY } from './layout'
import { mat } from './materials'
import { rng, coverTex, corkTex, cardTex } from './textures'
import { InstancedBoxes, type BoxItem } from './Instanced'
import { HitBox, Plaque, stationEvents } from './interact'
import { useStore, NAMES, type Reader } from '../state/store'
import { useDb, paths, monthKey, monthLabel, LEATHERS, type CurrentRead, type SessionState } from '../data/club'

type BayName = keyof typeof BAY

/** Which shelf rows are merged into one tall niche for a station (the board between them is removed). */
const SKIP_BOARD: Partial<Record<BayName, number[]>> = { L1: [3], L2: [4], R2: [2] }

/** Rows that get ordinary books. Everything else belongs to a station. */
const FILL: [BayName, number][] = [
  ['L1', 0], ['L1', 1], ['L1', 4], ['L1', 5], ['L1', 6], ['L1', 7], ['L1', 8],
  ['L2', 0], ['L2', 1], ['L2', 5], ['L2', 6], ['L2', 7], ['L2', 8],
  ['R1', 0], ['R1', 1], ['R1', 2], ['R1', 4], ['R1', 5], ['R1', 6], ['R1', 7], ['R1', 8],
  ['R2', 0], ['R2', 4], ['R2', 5], ['R2', 6], ['R2', 7], ['R2', 8],
]

const PALETTE = [
  '#5b1f1f', '#7a2b22', '#3c2a4d', '#1f3b35', '#2d4a3e', '#203a5c', '#5a4a1e', '#6d5a2a',
  '#8a6a3a', '#3a2418', '#4e3021', '#7b5b3a', '#2a2f3a', '#6b3d4d', '#a08a63', '#c7b08a',
  '#384b2f', '#7a6b52', '#1c2b3f', '#5e2c3e', '#8c3b2a', '#9a8358', '#2f2a24', '#46566b',
]

function shade(r: () => number) {
  const c = new THREE.Color(PALETTE[Math.floor(r() * PALETTE.length)])
  c.offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.08, (r() - 0.5) * 0.06)
  return `#${c.getHexString()}`
}

/** Fill a stretch of shelf with books that look handpicked: varied, leaning, the odd stack. */
export function fillShelf(x0: number, x1: number, y: number, r: () => number, books: BoxItem[], bands: BoxItem[]) {
  let x = x0
  const front = CASE.front - 0.03
  while (x < x1 - 0.06) {
    const roll = r()
    if (roll < 0.045 && x1 - x > 0.5) {
      // a stack lying flat
      const n = 2 + Math.floor(r() * 4)
      const L = 0.26 + r() * 0.12
      const D = 0.2 + r() * 0.06
      let sy = y
      for (let k = 0; k < n; k++) {
        const t = 0.03 + r() * 0.035
        books.push({ p: [x + L / 2, sy + t / 2, front - D / 2], s: [L - r() * 0.04, t, D], r: [0, (r() - 0.5) * 0.12, 0], c: shade(r) })
        sy += t
      }
      x += L + 0.04
      continue
    }
    if (roll < 0.085 && x1 - x > 0.45) {
      // a book leaning back onto its neighbours, leaving a gap
      const w = 0.04 + r() * 0.03
      const h = 0.3 + r() * 0.12
      const d = 0.2 + r() * 0.06
      const a = 0.2 + r() * 0.22
      const xr = x + w * Math.cos(a) + h * Math.sin(a)
      const cx = xr - (w / 2) * Math.cos(a) - (h / 2) * Math.sin(a)
      const cy = y - (w / 2) * Math.sin(a) + (h / 2) * Math.cos(a) + w * Math.sin(a)
      books.push({ p: [cx, cy, front - d / 2], s: [w, h, d], r: [0, 0, a], c: shade(r) })
      x = xr + 0.004
      continue
    }
    const wide = r() < 0.15
    const w = (0.03 + r() * 0.045) * (wide ? 1.6 : 1)
    const h = 0.27 + r() * 0.19
    const d = 0.19 + r() * 0.08
    const z = front - r() * 0.025 - d / 2
    books.push({ p: [x + w / 2, y + h / 2, z], s: [w, h, d], r: [0, 0, (r() - 0.5) * 0.03], c: shade(r) })
    if (r() < 0.42) {
      const zf = z + d / 2 + 0.002
      bands.push({ p: [x + w / 2, y + h - 0.035 - r() * 0.02, zf], s: [w * 1.01, 0.012, 0.004] })
      bands.push({ p: [x + w / 2, y + 0.045, zf], s: [w * 1.01, 0.012, 0.004] })
    }
    x += w + 0.002 + (r() < 0.08 ? r() * 0.012 : 0)
  }
}

export function Bookcases() {
  const frame = useMemo(() => {
    const out: BoxItem[] = []
    const blocks: [BayName, BayName][] = [
      ['L1', 'L2'],
      ['R1', 'R2'],
    ]
    const zc = CASE.front - CASE.depth / 2
    for (const [a, b] of blocks) {
      const x0 = BAY[a][0]
      const xm = BAY[a][1]
      const x1 = BAY[b][1]
      const w = x1 - x0
      const cx = (x0 + x1) / 2
      for (const x of [x0, x1]) out.push({ p: [x, CASE.top / 2, zc], s: [0.09, CASE.top, CASE.depth] })
      if (a === 'R1') {
        // the archive row runs through the middle divider: it's the longest shelf
        const lo = rowY(3)
        const hi = rowY(4)
        out.push({ p: [xm, lo / 2, zc], s: [0.08, lo, CASE.depth] })
        out.push({ p: [xm, (hi + CASE.top) / 2, zc], s: [0.08, CASE.top - hi, CASE.depth] })
      } else {
        out.push({ p: [xm, CASE.top / 2, zc], s: [0.08, CASE.top, CASE.depth] })
      }
      for (const bay of [a, b]) {
        const [bx0, bx1] = BAY[bay]
        for (let k = 1; k <= CASE.rows; k++) {
          if (SKIP_BOARD[bay]?.includes(k)) continue
          const y = rowY(k)
          out.push({ p: [(bx0 + bx1) / 2, y - 0.018, zc], s: [bx1 - bx0, 0.036, CASE.depth] })
          out.push({ p: [(bx0 + bx1) / 2, y - 0.03, CASE.front + 0.008], s: [bx1 - bx0, 0.06, 0.02] })
        }
      }
      out.push({ p: [cx, CASE.plinth / 2, zc + 0.01], s: [w + 0.06, CASE.plinth, CASE.depth + 0.02] })
      out.push({ p: [cx, CASE.top + 0.1, zc + 0.02], s: [w + 0.12, 0.2, CASE.depth + 0.06] })
      out.push({ p: [cx, CASE.top + 0.25, zc + 0.04], s: [w + 0.24, 0.1, CASE.depth + 0.12] })
    }
    return out
  }, [])

  const { books, bands } = useMemo(() => {
    const r = rng(2026)
    const books: BoxItem[] = []
    const bands: BoxItem[] = []
    for (const [bay, row] of FILL) {
      const [x0, x1] = BAY[bay]
      fillShelf(x0 + 0.06, x1 - 0.06, rowY(row), r, books, bands)
    }
    // a few books at the ends of the Session shelf, so the journal sits among friends
    fillShelf(BAY.L2[0] + 0.06, BAY.L2[0] + 0.75, rowY(2), r, books, bands)
    fillShelf(BAY.L2[1] - 0.7, BAY.L2[1] - 0.06, rowY(2), r, books, bands)
    return { books, bands }
  }, [])

  return (
    <group>
      <InstancedBoxes items={frame} material={mat.walnut()} />
      {[
        [(BAY.L1[0] + BAY.L2[1]) / 2, BAY.L2[1] - BAY.L1[0]],
        [(BAY.R1[0] + BAY.R2[1]) / 2, BAY.R2[1] - BAY.R1[0]],
      ].map(([cx, w], i) => (
        <mesh key={i} position={[cx, CASE.top / 2, CASE.front - CASE.depth + 0.01]} material={mat.caseBack()}>
          <planeGeometry args={[w, CASE.top]} />
        </mesh>
      ))}
      <InstancedBoxes items={books} material={mat.book()} />
      <InstancedBoxes items={bands} material={mat.gold()} />
      <CurrentlyReading />
      <SessionShelf />
      <DnfShelf />
      <ArchiveShelf />
      <RippleBoard />
    </group>
  )
}

// ---------------------------------------------------------------------------

function PictureLight({ x, y, width }: { x: number; y: number; width: number }) {
  return (
    <group position={[x, y, CASE.front + 0.06]}>
      <mesh material={mat.brass()} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.03, 0.03, width, 10]} />
      </mesh>
      <mesh position={[0, -0.035, 0.01]}>
        <boxGeometry args={[width * 0.94, 0.012, 0.02]} />
        <meshBasicMaterial color={new THREE.Color(3.2, 2.2, 1.2)} />
      </mesh>
    </group>
  )
}

function FaceOutBook({ owner, x }: { owner: Reader; x: number }) {
  const month = monthKey()
  const read = useDb<CurrentRead>(paths.read(month, owner))
  const color = read?.color ?? (owner === 'khushi' ? LEATHERS[0] : LEATHERS[1])
  const materials = useMemo(() => {
    const cover = new THREE.MeshStandardMaterial({
      map: coverTex({ title: read?.title, author: read?.author, color, owner: NAMES[owner], month: monthLabel(month).split(' ')[0] }),
      roughness: 0.6,
    })
    const pages = new THREE.MeshStandardMaterial({ color: '#e9dcbc', roughness: 0.9 })
    const spine = new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
    return [pages, spine, pages, pages, cover, spine]
  }, [read?.title, read?.author, color, owner, month])
  const y = rowY(3)
  const open = () => useStore.getState().open({ kind: 'currentRead', owner })
  return (
    <group position={[x, y, CASE.front - 0.16]}>
      {/* little wooden stand */}
      <mesh position={[0, 0.02, 0.06]} material={mat.walnutV()}>
        <boxGeometry args={[0.36, 0.04, 0.12]} />
      </mesh>
      <group rotation-x={-0.16}>
        <mesh position={[0, 0.37, 0]} material={materials} {...stationEvents('currentlyReading', open)}>
          <boxGeometry args={[0.5, 0.72, 0.07]} />
        </mesh>
        {/* bookmark ribbon peeking out of the top */}
        <mesh position={[0.12, 0.77, -0.005]} rotation-z={-0.12}>
          <planeGeometry args={[0.035, 0.16]} />
          <meshStandardMaterial color={owner === 'khushi' ? '#b8323a' : '#2f6b4f'} side={THREE.DoubleSide} roughness={0.5} />
        </mesh>
      </group>
    </group>
  )
}

function CurrentlyReading() {
  const [x0, x1] = BAY.L2
  const cx = (x0 + x1) / 2
  return (
    <group>
      {/* sits behind the two books so tapping a book reaches the book */}
      <HitBox id="currentlyReading" position={[cx, (rowY(3) + rowY(5)) / 2, CASE.front - 0.39]} size={[x1 - x0 - 0.1, rowY(5) - rowY(3), 0.08]} />
      <FaceOutBook owner="khushi" x={cx - 0.62} />
      <FaceOutBook owner="karan" x={cx + 0.62} />
      <PictureLight x={cx} y={rowY(5) - 0.08} width={1.6} />
      <Plaque id="currentlyReading" text="Currently Reading" position={[cx, rowY(3) - 0.05, CASE.front + 0.025]} width={1.05} />
    </group>
  )
}

function SessionShelf() {
  const month = monthKey()
  const session = useDb<SessionState>(paths.session(month))
  const [x0, x1] = BAY.L2
  const cx = (x0 + x1) / 2
  const y = rowY(2)
  const label = useMemo(() => {
    const t = cardTex([monthLabel(month)], 'journal')
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })
  }, [month])
  return (
    <group>
      <HitBox id="session" position={[cx, y + 0.27, CASE.front - 0.2]} size={[x1 - x0 - 1.5, 0.52, 0.4]} />
      {/* worn leather journal lying flat, with a strap */}
      <group position={[cx - 0.35, y + 0.045, CASE.front - 0.2]} rotation-y={0.12}>
        <mesh material={mat.mahogany()}>
          <boxGeometry args={[0.52, 0.08, 0.36]} />
        </mesh>
        <mesh position={[0, 0.041, 0]} rotation-x={-Math.PI / 2} material={label}>
          <planeGeometry args={[0.26, 0.16]} />
        </mesh>
        <mesh position={[0.18, 0, 0]} material={mat.walnut()}>
          <boxGeometry args={[0.03, 0.085, 0.37]} />
        </mesh>
      </group>
      {/* the session candle: lit once the session has been opened */}
      <group position={[cx + 0.5, y, CASE.front - 0.18]}>
        <mesh position={[0, 0.03, 0]} material={mat.brass()}>
          <cylinderGeometry args={[0.08, 0.1, 0.06, 16]} />
        </mesh>
        <mesh position={[0, 0.15, 0]} material={mat.candle()}>
          <cylinderGeometry args={[0.035, 0.035, 0.18, 12]} />
        </mesh>
        <mesh visible={!!session?.open} position={[0, 0.28, 0]} scale={[0.025, 0.06, 0.025]} material={mat.flame()}>
          <sphereGeometry args={[1, 8, 8]} />
        </mesh>
        {/* always present (intensity 0 when unlit) so lighting doesn't recompile when it changes */}
        <pointLight position={[0, 0.35, 0.15]} color="#ffb35a" intensity={session?.open ? 1.6 : 0} distance={2} decay={2} />
      </group>
      <Plaque id="session" text="The Session" position={[cx, y - 0.05, CASE.front + 0.025]} width={0.95} />
    </group>
  )
}

function DnfShelf() {
  const [x0, x1] = BAY.L1
  const cx = (x0 + x1) / 2
  const y = rowY(2)
  const books = useMemo(() => {
    const r = rng(404)
    const out: BoxItem[] = []
    const z = CASE.front - 0.16
    // stacks of books lying face-down
    for (const sx of [x0 + 0.5, cx - 0.2, x1 - 0.7]) {
      let sy = y
      const n = 2 + Math.floor(r() * 2)
      for (let k = 0; k < n; k++) {
        const t = 0.035 + r() * 0.03
        out.push({ p: [sx, sy + t / 2, z], s: [0.32 + r() * 0.06, t, 0.24], r: [0, (r() - 0.5) * 0.4, 0], c: shade(r) })
        sy += t
      }
    }
    // a couple slumped sideways
    out.push({ p: [cx + 0.45, y + 0.17, z], s: [0.05, 0.36, 0.24], r: [0, 0, 1.0], c: shade(r) })
    out.push({ p: [cx + 0.75, y + 0.15, z], s: [0.045, 0.33, 0.23], r: [0, 0.1, -0.7], c: shade(r) })
    out.push({ p: [x0 + 1.1, y + 0.03, z + 0.02], s: [0.36, 0.05, 0.26], r: [0, 0.5, 0.06], c: shade(r) })
    return out
  }, [x0, x1, cx, y])
  const card = useMemo(() => new THREE.MeshStandardMaterial({ map: cardTex(['amnesty', 'K · 0/1    K · 0/1'], 'dnf'), roughness: 0.9 }), [])
  return (
    <group>
      <HitBox id="dnf" position={[cx, y + 0.55, CASE.front - 0.2]} size={[x1 - x0 - 0.1, 1.08, 0.4]} />
      <InstancedBoxes items={books} material={mat.book()} />
      <mesh position={[x1 - 0.35, y + 0.13, CASE.front - 0.08]} rotation-x={-0.25} material={card}>
        <planeGeometry args={[0.46, 0.29]} />
      </mesh>
      <PictureLight x={cx} y={rowY(4) - 0.08} width={1.4} />
      <Plaque id="dnf" text="The DNF Wall" position={[cx, y - 0.05, CASE.front + 0.025]} width={0.95} />
    </group>
  )
}

function ArchiveShelf() {
  const x0 = BAY.R1[0]
  const x1 = BAY.R2[1]
  const cx = (x0 + x1) / 2
  const y = rowY(3)
  const card = useMemo(
    () => new THREE.MeshStandardMaterial({ map: cardTex(['waiting for', 'our first book'], 'archive'), roughness: 0.9 }),
    [],
  )
  return (
    <group>
      <HitBox id="archive" position={[cx, y + 0.27, CASE.front - 0.2]} size={[x1 - x0 - 0.1, 0.52, 0.4]} />
      {[x0 + 0.25, x1 - 0.25].map((bx, i) => (
        <group key={i} position={[bx, y, CASE.front - 0.18]}>
          <mesh position={[0, 0.17, 0]} material={mat.brass()}>
            <boxGeometry args={[0.03, 0.34, 0.2]} />
          </mesh>
          <mesh position={[i === 0 ? 0.08 : -0.08, 0.01, 0]} material={mat.brass()}>
            <boxGeometry args={[0.18, 0.02, 0.2]} />
          </mesh>
        </group>
      ))}
      <mesh position={[cx, y + 0.13, CASE.front - 0.12]} rotation-x={-0.2} material={card}>
        <planeGeometry args={[0.62, 0.39]} />
      </mesh>
      <PictureLight x={cx} y={rowY(4) - 0.07} width={3.2} />
      <Plaque id="archive" text="The Archive" position={[cx, y - 0.05, CASE.front + 0.025]} width={1.0} />
    </group>
  )
}

function RippleBoard() {
  const [x0, x1] = BAY.R2
  const cx = (x0 + x1) / 2
  const y = rowY(1)
  const cork = useMemo(() => new THREE.MeshStandardMaterial({ map: corkTex(), roughness: 0.95 }), [])
  return (
    <group>
      <HitBox id="ripple" position={[cx, y + 0.55, CASE.front - 0.2]} size={[x1 - x0 - 0.1, 1.08, 0.4]} />
      <group position={[cx, y + 0.48, CASE.front - 0.2]} rotation-x={-0.12}>
        <mesh material={cork}>
          <boxGeometry args={[1.25, 0.82, 0.03]} />
        </mesh>
        {[
          [0, 0.43, 1.33, 0.06],
          [0, -0.43, 1.33, 0.06],
          [-0.65, 0, 0.06, 0.86],
          [0.65, 0, 0.06, 0.86],
        ].map(([fx, fy, w, h], i) => (
          <mesh key={i} position={[fx, fy, 0.01]} material={mat.walnut()}>
            <boxGeometry args={[w, h, 0.05]} />
          </mesh>
        ))}
        {/* the blank pin in the corner that adds a new ripple */}
        <mesh position={[0.5, 0.3, 0.03]} material={mat.brass()}>
          <sphereGeometry args={[0.022, 12, 8]} />
        </mesh>
      </group>
      {[cx - 0.78, cx + 0.78].map((bx, i) => (
        <mesh key={i} position={[bx, y + 0.2, CASE.front - 0.2]} material={mat.brass()}>
          <boxGeometry args={[0.05, 0.4, 0.2]} />
        </mesh>
      ))}
      <Plaque id="ripple" text="The Ripple List" position={[cx, y - 0.05, CASE.front + 0.025]} width={1.0} />
    </group>
  )
}
